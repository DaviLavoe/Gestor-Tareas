import { Errors } from '../../utils/AppError';
import { signAccessToken } from '../../utils/jwt';
import { comparePassword, hashPassword } from '../../utils/password';
import { authRepository } from './auth.repository';
import { toPublicUser, type AuthResponseDTO, type PublicUserDTO } from './auth.dto';
import type { LoginInput, RegisterInput } from './auth.schema';

const AVATAR_PALETTE = [
  '#0F766E',
  '#1D4ED8',
  '#B45309',
  '#7C3AED',
  '#BE123C',
  '#0369A1',
  '#4D7C0F',
];

function pickAvatarColor(seed: string): string {
  let hash = 0;
  for (let i = 0; i < seed.length; i++) {
    hash = (hash * 31 + seed.charCodeAt(i)) >>> 0;
  }
  return AVATAR_PALETTE[hash % AVATAR_PALETTE.length];
}

export const authService = {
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

    const valid = await comparePassword(input.password, found.passwordHash);
    if (!valid) {
      throw Errors.unauthorized('Credenciales incorrectas');
    }

    const user = toPublicUser(found);
    const token = signAccessToken({ sub: user.id, email: user.email, name: user.name });
    return { token, user };
  },

  async getProfile(userId: string): Promise<PublicUserDTO> {
    const user = await authRepository.findByIdSafe(userId);
    if (!user) {
      throw Errors.notFound('Usuario no encontrado');
    }
    return toPublicUser(user);
  },
};
