import { prisma } from '../../config/prisma';
import { SAFE_USER_SELECT } from '../auth/auth.dto';

export const focusRepository = {
  findActiveByUser(userId: string) {
    return prisma.focusSession.findMany({
      where: { userId, endedAt: null },
      select: {
        id: true,
        taskId: true,
        userId: true,
        startedAt: true,
        targetMinutes: true,
        task: { select: { id: true, boardId: true } },
      },
    });
  },

  findActiveByTaskAndUser(taskId: string, userId: string) {
    return prisma.focusSession.findFirst({
      where: { taskId, userId, endedAt: null },
    });
  },

  createSession(data: { taskId: string; userId: string; targetMinutes: number }) {
    return prisma.focusSession.create({
      data,
      select: {
        id: true,
        taskId: true,
        userId: true,
        startedAt: true,
        endedAt: true,
        durationSeconds: true,
        targetMinutes: true,
        user: { select: SAFE_USER_SELECT },
      },
    });
  },

  async stopSessionAndAccumulate(sessionId: string, taskId: string, startedAt: Date) {
    const endedAt = new Date();
    const durationSeconds = Math.max(1, Math.round((endedAt.getTime() - startedAt.getTime()) / 1000));

    return prisma.$transaction(async (tx) => {
      const session = await tx.focusSession.update({
        where: { id: sessionId },
        data: { endedAt, durationSeconds },
        select: {
          id: true,
          taskId: true,
          userId: true,
          startedAt: true,
          endedAt: true,
          durationSeconds: true,
          targetMinutes: true,
          user: { select: SAFE_USER_SELECT },
        },
      });
      const task = await tx.task.update({
        where: { id: taskId },
        data: { totalFocusSeconds: { increment: durationSeconds } },
        select: { id: true, totalFocusSeconds: true },
      });
      return { session, totalFocusSeconds: task.totalFocusSeconds };
    });
  },

  getBoardRadarData(boardId: string) {
    return Promise.all([
      prisma.column.findMany({
        where: { boardId },
        orderBy: { position: 'asc' },
        select: {
          id: true,
          title: true,
          wipLimit: true,
          position: true,
        },
      }),
      prisma.task.findMany({
        where: { boardId },
        select: {
          id: true,
          title: true,
          columnId: true,
          priority: true,
          dueDate: true,
          isArchived: true,
          columnEnteredAt: true,
          totalFocusSeconds: true,
          assignee: { select: SAFE_USER_SELECT },
          blockedBy: {
            select: {
              blockerTask: { select: { id: true, title: true } },
            },
          },
          focusSessions: {
            where: { endedAt: null },
            select: {
              id: true,
              startedAt: true,
              targetMinutes: true,
              user: { select: SAFE_USER_SELECT },
            },
          },
        },
      }),
      prisma.taskTransition.findMany({
        where: { task: { boardId } },
        orderBy: { createdAt: 'desc' },
        take: 15,
        select: {
          id: true,
          createdAt: true,
          task: { select: { id: true, title: true } },
          fromColumn: { select: { id: true, title: true } },
          toColumn: { select: { id: true, title: true } },
          movedBy: { select: SAFE_USER_SELECT },
        },
      }),
      prisma.focusSession.findMany({
        where: {
          endedAt: { not: null },
          task: { boardId },
        },
        select: {
          durationSeconds: true,
          userId: true,
          user: { select: SAFE_USER_SELECT },
        },
      }),
    ]);
  },
};
