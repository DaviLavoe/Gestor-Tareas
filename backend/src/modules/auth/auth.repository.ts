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

  createUser(data: { name: string; email: string; passwordHash: string; avatarColor: string }) {
    return prisma.user.create({
      data,
      select: SAFE_USER_SELECT,
    });
  },
};
