import type { BoardRole } from '@prisma/client';
import { prisma } from '../../config/prisma';
import { SAFE_USER_SELECT } from '../auth/auth.dto';

const DEFAULT_COLUMNS = [
  { title: 'Backlog', position: 0, wipLimit: null },
  { title: 'En progreso', position: 1, wipLimit: 3 },
  { title: 'En revisión', position: 2, wipLimit: 2 },
  { title: 'Completado', position: 3, wipLimit: null },
];

export const boardRepository = {
  async getUserRole(boardId: string, userId: string): Promise<BoardRole | null> {
    const board = await prisma.board.findUnique({
      where: { id: boardId },
      select: {
        ownerId: true,
        members: {
          where: { userId },
          select: { role: true },
        },
      },
    });
    if (!board) return null;
    if (board.ownerId === userId) return 'OWNER';
    return board.members[0]?.role ?? null;
  },

  findAllForUser(userId: string) {
    return prisma.board.findMany({
      where: {
        OR: [{ ownerId: userId }, { members: { some: { userId } } }],
      },
      orderBy: { updatedAt: 'desc' },
      select: {
        id: true,
        title: true,
        description: true,
        ownerId: true,
        createdAt: true,
        updatedAt: true,
        members: {
          select: { userId: true, role: true },
        },
        _count: {
          select: { tasks: true, columns: true, members: true },
        },
      },
    });
  },

  findByIdWithDetails(boardId: string, userId: string) {
    return prisma.board.findFirst({
      where: {
        id: boardId,
        OR: [{ ownerId: userId }, { members: { some: { userId } } }],
      },
      select: {
        id: true,
        title: true,
        description: true,
        ownerId: true,
        createdAt: true,
        updatedAt: true,
        owner: { select: SAFE_USER_SELECT },
        members: {
          orderBy: { createdAt: 'asc' },
          select: {
            id: true,
            userId: true,
            role: true,
            createdAt: true,
            user: { select: SAFE_USER_SELECT },
          },
        },
        columns: {
          orderBy: { position: 'asc' },
          select: {
            id: true,
            boardId: true,
            title: true,
            position: true,
            wipLimit: true,
            createdAt: true,
            updatedAt: true,
          },
        },
        tasks: {
          orderBy: [{ columnId: 'asc' }, { position: 'asc' }],
          select: {
            id: true,
            boardId: true,
            columnId: true,
            title: true,
            description: true,
            priority: true,
            dueDate: true,
            position: true,
            assigneeId: true,
            columnEnteredAt: true,
            totalFocusSeconds: true,
            createdAt: true,
            updatedAt: true,
            assignee: { select: SAFE_USER_SELECT },
            blockedBy: {
              select: {
                blockerTaskId: true,
                blockerTask: {
                  select: { id: true, title: true, columnId: true },
                },
              },
            },
            blocking: {
              select: {
                taskId: true,
                task: { select: { id: true, title: true } },
              },
            },
            focusSessions: {
              where: { endedAt: null },
              select: {
                id: true,
                userId: true,
                startedAt: true,
                targetMinutes: true,
                user: { select: SAFE_USER_SELECT },
              },
            },
          },
        },
      },
    });
  },

  createWithDefaults(data: { title: string; description?: string | null; ownerId: string }) {
    return prisma.board.create({
      data: {
        title: data.title,
        description: data.description ?? null,
        ownerId: data.ownerId,
        members: {
          create: { userId: data.ownerId, role: 'OWNER' },
        },
        columns: {
          create: DEFAULT_COLUMNS,
        },
      },
      select: {
        id: true,
        title: true,
        description: true,
        ownerId: true,
        createdAt: true,
        updatedAt: true,
        columns: { orderBy: { position: 'asc' } },
      },
    });
  },

  update(boardId: string, data: { title?: string; description?: string | null }) {
    return prisma.board.update({
      where: { id: boardId },
      data,
      select: {
        id: true,
        title: true,
        description: true,
        ownerId: true,
        createdAt: true,
        updatedAt: true,
      },
    });
  },

  delete(boardId: string) {
    return prisma.board.delete({ where: { id: boardId } });
  },

  findMember(boardId: string, userId: string) {
    return prisma.boardMember.findUnique({
      where: { boardId_userId: { boardId, userId } },
      select: { id: true, role: true },
    });
  },

  addMember(boardId: string, userId: string, role: BoardRole) {
    return prisma.boardMember.create({
      data: { boardId, userId, role },
      select: {
        id: true,
        userId: true,
        role: true,
        createdAt: true,
        user: { select: SAFE_USER_SELECT },
      },
    });
  },

  removeMember(boardId: string, userId: string) {
    return prisma.boardMember.delete({
      where: { boardId_userId: { boardId, userId } },
    });
  },

  async isBoardParticipant(boardId: string, userId: string): Promise<boolean> {
    const role = await this.getUserRole(boardId, userId);
    return role !== null;
  },
};
