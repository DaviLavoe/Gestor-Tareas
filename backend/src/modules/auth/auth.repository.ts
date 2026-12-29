import { prisma } from '../../config/prisma';
import { SAFE_USER_SELECT } from './auth.dto';

export const authRepository = {
  findByEmailWithPassword(email: string) {
    return prisma.user.findUnique({
      where: { email },
      select: {
        ...SAFE_USER_SELECT,
        passwordHash: true,
      },
    });
  },

  findByGoogleIdOrEmail(googleId: string, email: string) {
    return prisma.user.findFirst({
      where: {
        OR: [{ googleId }, { email }],
      },
      select: {
        ...SAFE_USER_SELECT,
        googleId: true,
      },
    });
  },

  findByEmailSafe(email: string) {
    return prisma.user.findUnique({
      where: { email },
      select: SAFE_USER_SELECT,
    });
  },

  findByIdSafe(id: string) {
    return prisma.user.findUnique({
      where: { id },
      select: SAFE_USER_SELECT,
    });
  },

  createUser(data: {
    name: string;
    email: string;
    passwordHash?: string | null;
    googleId?: string | null;
    avatarUrl?: string | null;
    avatarColor: string;
  }) {
    return prisma.user.create({
      data: {
        name: data.name,
        email: data.email,
        passwordHash: data.passwordHash ?? null,
        googleId: data.googleId ?? null,
        avatarUrl: data.avatarUrl ?? null,
        avatarColor: data.avatarColor,
      },
      select: SAFE_USER_SELECT,
    });
  },

  linkGoogleAccount(userId: string, data: { googleId: string; avatarUrl?: string | null }) {
    return prisma.user.update({
      where: { id: userId },
      data,
      select: SAFE_USER_SELECT,
    });
  },
};
