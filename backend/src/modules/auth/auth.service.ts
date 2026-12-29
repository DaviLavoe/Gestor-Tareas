import crypto from 'crypto';
import { OAuth2Client } from 'google-auth-library';
import { env } from '../../config/env';
import { Errors } from '../../utils/AppError';
import { signAccessToken } from '../../utils/jwt';
import { sendVerificationCodeEmail } from '../../utils/mailer';
import { comparePassword, hashPassword } from '../../utils/password';
import { authRepository } from './auth.repository';
import { toPublicUser, type AuthResponseDTO, type PublicUserDTO } from './auth.dto';
import type {
  GoogleLoginInput,
  LoginInput,
  RegisterInput,
  ResetPasswordInput,
  UpdatePasswordWithCodeInput,
} from './auth.schema';

const AVATAR_PALETTE = [
  '#0F766E',
  '#1D4ED8',
  '#B45309',
  '#7C3AED',
  '#BE123C',
  '#0369A1',
  '#4D7C0F',
];

const RESET_CODE_EXPIRY_MINUTES = 15;
const RESET_CODE_COOLDOWN_MS = 30_000;
const RESET_CODE_MAX_ATTEMPTS = 5;

function pickAvatarColor(seed: string): string {
  let hash = 0;
  for (let i = 0; i < seed.length; i++) {
    hash = (hash * 31 + seed.charCodeAt(i)) >>> 0;
  }
  return AVATAR_PALETTE[hash % AVATAR_PALETTE.length];
}

function generateSixDigitCode(): string {
  return String(crypto.randomInt(100000, 1000000));
}

function hashVerificationCode(userId: string, code: string): string {
  return crypto.createHmac('sha256', env.JWT_SECRET).update(`${userId}:${code}`).digest('hex');
}

function verifyCodeHash(userId: string, code: string, expectedHash: string): boolean {
  const actual = Buffer.from(hashVerificationCode(userId, code), 'hex');
  const expected = Buffer.from(expectedHash, 'hex');
  if (actual.length !== expected.length) return false;
  return crypto.timingSafeEqual(actual, expected);
}

async function issueVerificationCode(
  user: { id: string; name: string; email: string },
  purpose: 'recovery' | 'update'
) {
  const recent = await authRepository.findRecentUnusedResetCodeSince(
    user.id,
    new Date(Date.now() - RESET_CODE_COOLDOWN_MS)
  );
  if (recent) {
    throw Errors.badRequest('Espera unos segundos antes de solicitar un nuevo código');
  }

  const code = generateSixDigitCode();
  const codeHash = hashVerificationCode(user.id, code);
  const expiresAt = new Date(Date.now() + RESET_CODE_EXPIRY_MINUTES * 60_000);

  await authRepository.createResetCode(user.id, codeHash, expiresAt);
  const mail = await sendVerificationCodeEmail({
    to: user.email,
    name: user.name,
    code,
    purpose,
  });

  return {
    sent: true,
    email: user.email,
    expiresInMinutes: RESET_CODE_EXPIRY_MINUTES,
    ...(!mail.delivered ? { devCode: mail.devCode } : {}),
  };
}

async function verifyCodeAndSetPassword(userId: string, code: string, newPassword: string) {
  const active = await authRepository.findLatestActiveResetCode(userId);
  if (!active) {
    throw Errors.badRequest('El código expiró o no es válido. Solicita uno nuevo.');
  }

  if (!verifyCodeHash(userId, code, active.codeHash)) {
    const nextAttempts = active.attempts + 1;
    await authRepository.incrementResetCodeAttempts(
      active.id,
      nextAttempts >= RESET_CODE_MAX_ATTEMPTS
    );
    throw Errors.badRequest(
      nextAttempts >= RESET_CODE_MAX_ATTEMPTS
        ? 'Demasiados intentos fallidos. Solicita un nuevo código.'
        : 'El código de verificación es incorrecto'
    );
  }

  const passwordHash = await hashPassword(newPassword);
  await authRepository.consumeResetCodeAndUpdatePassword(userId, active.id, passwordHash);
  return { updated: true };
}

export const authService = {
  getProviders() {
    const clientId = env.GOOGLE_CLIENT_ID || null;
    return {
      googleEnabled: Boolean(clientId),
      googleClientId: clientId,
    };
  },

  async register(input: RegisterInput): Promise<AuthResponseDTO> {
    const existing = await authRepository.findByEmailSafe(input.email);
    if (existing) {
      throw Errors.conflict('Ya existe una cuenta registrada con este correo');
    }

    const passwordHash = await hashPassword(input.password);
    const user = await authRepository.createUser({
      name: input.name,
      email: input.email,
      passwordHash,
      avatarColor: pickAvatarColor(input.email),
    });

    const token = signAccessToken({ sub: user.id, email: user.email, name: user.name });
    return { token, user: toPublicUser(user) };
  },

  async login(input: LoginInput): Promise<AuthResponseDTO> {
    const found = await authRepository.findByEmailWithPassword(input.email);
    if (!found) {
      throw Errors.unauthorized('Credenciales incorrectas');
    }

    if (!found.passwordHash) {
      throw Errors.unauthorized(
        'Esta cuenta usa inicio de sesión con Google. Haz clic en "Continuar con Google".'
      );
    }

    const valid = await comparePassword(input.password, found.passwordHash);
    if (!valid) {
      throw Errors.unauthorized('Credenciales incorrectas');
    }

    const user = toPublicUser(found);
    const token = signAccessToken({ sub: user.id, email: user.email, name: user.name });
    return { token, user };
  },

  async loginWithGoogle(input: GoogleLoginInput): Promise<AuthResponseDTO> {
    if (!env.GOOGLE_CLIENT_ID) {
      throw Errors.badRequest(
        'Google Sign-In aún no tiene GOOGLE_CLIENT_ID configurado en el servidor'
      );
    }

    const client = new OAuth2Client(env.GOOGLE_CLIENT_ID);
    let payload;
    try {
      const ticket = await client.verifyIdToken({
        idToken: input.credential,
        audience: env.GOOGLE_CLIENT_ID,
      });
      payload = ticket.getPayload();
    } catch {
      throw Errors.unauthorized('No se pudo verificar la credencial de Google');
    }

    if (!payload?.sub || !payload.email || !payload.email_verified) {
      throw Errors.unauthorized('La cuenta de Google no tiene un correo verificado válido');
    }

    const email = payload.email.trim().toLowerCase();
    const existing = await authRepository.findByGoogleIdOrEmail(payload.sub, email);

    let user;
    if (existing) {
      const needsLink = !existing.googleId;
      const needsAvatar = Boolean(payload.picture && !existing.avatarUrl);
      if (needsLink || needsAvatar) {
        user = await authRepository.linkGoogleAccount(existing.id, {
          googleId: existing.googleId ?? payload.sub,
          ...(payload.picture ? { avatarUrl: existing.avatarUrl ?? payload.picture } : {}),
        });
      } else {
        user = existing;
      }
    } else {
      user = await authRepository.createUser({
        name: payload.name?.trim() || email.split('@')[0],
        email,
        passwordHash: null,
        googleId: payload.sub,
        avatarUrl: payload.picture ?? null,
        avatarColor: pickAvatarColor(email),
      });
    }

    const publicUser = toPublicUser(user);
    const token = signAccessToken({
      sub: publicUser.id,
      email: publicUser.email,
      name: publicUser.name,
    });
    return { token, user: publicUser };
  },

  async forgotPassword(email: string) {
    const user = await authRepository.findByEmailSafe(email);
    if (!user) {
      throw Errors.notFound('No existe una cuenta registrada con este correo');
    }
    return issueVerificationCode(user, 'recovery');
  },

  async resetPassword(input: ResetPasswordInput) {
    const user = await authRepository.findByEmailSafe(input.email);
    if (!user) {
      throw Errors.notFound('No existe una cuenta registrada con este correo');
    }
    return verifyCodeAndSetPassword(user.id, input.code, input.newPassword);
  },

  async requestPasswordUpdateCode(userId: string) {
    const user = await authRepository.findByIdSafe(userId);
    if (!user) {
      throw Errors.notFound('Usuario no encontrado');
    }
    return issueVerificationCode(user, 'update');
  },

  async updatePasswordWithCode(userId: string, input: UpdatePasswordWithCodeInput) {
    return verifyCodeAndSetPassword(userId, input.code, input.newPassword);
  },

  async getProfile(userId: string): Promise<PublicUserDTO> {
    const user = await authRepository.findByIdSafe(userId);
    if (!user) {
      throw Errors.notFound('Usuario no encontrado');
    }
    return toPublicUser(user);
  },
};
