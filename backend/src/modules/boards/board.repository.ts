import type { BoardRole } from '@prisma/client';
import { prisma } from '../../config/prisma';
import { SAFE_USER_SELECT } from '../auth/auth.dto';
import { TASK_DETAIL_SELECT } from '../tasks/task.dto';
import type { BoardTemplate } from './board.schema';

const TEMPLATE_COLUMNS: Record<
  BoardTemplate,
  Array<{ title: string; position: number; wipLimit: number | null }>
> = {
  KANBAN: [
    { title: 'Backlog', position: 0, wipLimit: null },
    { title: 'En progreso', position: 1, wipLimit: 3 },
    { title: 'En revisión', position: 2, wipLimit: 2 },
    { title: 'Completado', position: 3, wipLimit: null },
  ],
  SCRUM: [
    { title: 'Sprint Backlog', position: 0, wipLimit: null },
    { title: 'En desarrollo', position: 1, wipLimit: 4 },
    { title: 'Code Review', position: 2, wipLimit: 2 },
    { title: 'QA', position: 3, wipLimit: 2 },
    { title: 'Completado', position: 4, wipLimit: null },
  ],
  STUDY: [
    { title: 'Por estudiar', position: 0, wipLimit: null },
    { title: 'Enfocándome hoy', position: 1, wipLimit: 2 },
    { title: 'Repaso', position: 2, wipLimit: 3 },
    { title: 'Completado', position: 3, wipLimit: null },
  ],
  ROADMAP: [
    { title: 'Ideas', position: 0, wipLimit: null },
    { title: 'Próximo', position: 1, wipLimit: 4 },
    { title: 'En construcción', position: 2, wipLimit: 3 },
    { title: 'Completado', position: 3, wipLimit: null },
  ],
};

const DEFAULT_LABELS = [
  { name: 'Frontend', color: '#0F766E' },
  { name: 'Backend', color: '#1D4ED8' },
  { name: 'Bug', color: '#DC2626' },
  { name: 'Diseño', color: '#7C3AED' },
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

  findBasicById(boardId: string) {
    return prisma.board.findUnique({
      where: { id: boardId },
      select: { id: true, title: true, ownerId: true },
    });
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
        labels: {
          orderBy: { name: 'asc' },
          select: {
            id: true,
            boardId: true,
            name: true,
            color: true,
          },
        },
        tasks: {
          orderBy: [{ columnId: 'asc' }, { position: 'asc' }],
          select: TASK_DETAIL_SELECT,
        },
      },
    });
  },

  createWithDefaults(data: {
    title: string;
    description?: string | null;
    ownerId: string;
    template?: BoardTemplate;
  }) {
    const columns = TEMPLATE_COLUMNS[data.template ?? 'KANBAN'] ?? TEMPLATE_COLUMNS.KANBAN;
    return prisma.board.create({
      data: {
        title: data.title,
        description: data.description ?? null,
        ownerId: data.ownerId,
        members: {
          create: { userId: data.ownerId, role: 'OWNER' },
        },
        columns: {
          create: columns,
        },
        labels: {
          create: DEFAULT_LABELS,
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
        labels: {
          orderBy: { name: 'asc' },
          select: { id: true, boardId: true, name: true, color: true },
        },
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

  findBoardParticipants(boardId: string) {
    return prisma.boardMember.findMany({
      where: { boardId },
      select: {
        userId: true,
        user: { select: SAFE_USER_SELECT },
      },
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

  updateMemberRole(boardId: string, userId: string, role: BoardRole) {
    return prisma.boardMember.update({
      where: { boardId_userId: { boardId, userId } },
      data: { role },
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

  findLabelByIdInBoard(labelId: string, boardId: string) {
    return prisma.boardLabel.findFirst({
      where: { id: labelId, boardId },
      select: { id: true, boardId: true, name: true, color: true },
    });
  },

  findLabelByName(boardId: string, name: string) {
    return prisma.boardLabel.findFirst({
      where: { boardId, name: { equals: name, mode: 'insensitive' } },
      select: { id: true },
    });
  },

  createLabel(boardId: string, data: { name: string; color: string }) {
    return prisma.boardLabel.create({
      data: { boardId, name: data.name, color: data.color },
      select: { id: true, boardId: true, name: true, color: true },
    });
  },

  deleteLabel(labelId: string) {
    return prisma.boardLabel.delete({ where: { id: labelId } });
  },

  async isBoardParticipant(boardId: string, userId: string): Promise<boolean> {
    const role = await this.getUserRole(boardId, userId);
    return role !== null;
  },
};
