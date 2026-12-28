import { prisma } from '../../config/prisma';

export const columnRepository = {
  findByIdInBoard(columnId: string, boardId: string) {
    return prisma.column.findFirst({
      where: { id: columnId, boardId },
    });
  },

  countByBoard(boardId: string) {
    return prisma.column.count({ where: { boardId } });
  },

  create(data: { boardId: string; title: string; position: number; wipLimit?: number | null }) {
    return prisma.column.create({
      data: {
        boardId: data.boardId,
        title: data.title,
        position: data.position,
        wipLimit: data.wipLimit ?? null,
      },
    });
  },

  update(columnId: string, data: { title?: string; position?: number; wipLimit?: number | null }) {
    return prisma.column.update({
      where: { id: columnId },
      data,
    });
  },

  delete(columnId: string) {
    return prisma.column.delete({ where: { id: columnId } });
  },
};
