import { prisma } from '../../config/prisma';

export const notificationRepository = {
  findByUser(userId: string, limit = 30) {
    return prisma.notification.findMany({
      where: { userId },
      orderBy: { createdAt: 'desc' },
      take: limit,
    });
  },

  countUnread(userId: string) {
    return prisma.notification.count({
      where: { userId, read: false },
    });
  },

  findByIdForUser(notificationId: string, userId: string) {
    return prisma.notification.findFirst({
      where: { id: notificationId, userId },
    });
  },

  create(data: {
    userId: string;
    boardId?: string | null;
    taskId?: string | null;
    type: string;
    title: string;
    message: string;
  }) {
    return prisma.notification.create({
      data: {
        userId: data.userId,
        boardId: data.boardId ?? null,
        taskId: data.taskId ?? null,
        type: data.type,
        title: data.title,
        message: data.message,
      },
    });
  },

  markAsRead(notificationId: string) {
    return prisma.notification.update({
      where: { id: notificationId },
      data: { read: true },
    });
  },

  markAllAsRead(userId: string) {
    return prisma.notification.updateMany({
      where: { userId, read: false },
      data: { read: true },
    });
  },
};
