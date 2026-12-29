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

  findLatestActiveResetCode(userId: string) {
    return prisma.passwordResetCode.findFirst({
      where: {
        userId,
        usedAt: null,
        expiresAt: { gt: new Date() },
      },
      orderBy: { createdAt: 'desc' },
      select: {
        id: true,
        codeHash: true,
        attempts: true,
        expiresAt: true,
      },
    });
  },

  findRecentUnusedResetCodeSince(userId: string, since: Date) {
    return prisma.passwordResetCode.findFirst({
      where: {
        userId,
        usedAt: null,
        createdAt: { gt: since },
      },
      select: { id: true },
    });
  },

  createResetCode(userId: string, codeHash: string, expiresAt: Date) {
    return prisma.$transaction(async (tx) => {
      await tx.passwordResetCode.updateMany({
        where: { userId, usedAt: null },
        data: { usedAt: new Date() },
      });
      return tx.passwordResetCode.create({
        data: { userId, codeHash, expiresAt },
        select: { id: true, expiresAt: true },
      });
    });
  },

  incrementResetCodeAttempts(codeId: string, invalidate: boolean) {
    return prisma.passwordResetCode.update({
      where: { id: codeId },
      data: {
        attempts: { increment: 1 },
        ...(invalidate ? { usedAt: new Date() } : {}),
      },
      select: { id: true },
    });
  },

  consumeResetCodeAndUpdatePassword(userId: string, codeId: string, passwordHash: string) {
    return prisma.$transaction(async (tx) => {
      await tx.user.update({
        where: { id: userId },
        data: { passwordHash },
        select: { id: true },
      });
      await tx.passwordResetCode.update({
        where: { id: codeId },
        data: { usedAt: new Date() },
        select: { id: true },
      });
    });
  },
};
