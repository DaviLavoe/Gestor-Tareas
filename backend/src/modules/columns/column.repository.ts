import { prisma } from '../../config/prisma';

export const columnRepository = {
  findByBoard(boardId: string) {
    return prisma.column.findMany({
      where: { boardId },
      orderBy: { position: 'asc' },
    });
  },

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

  reorderTransaction(boardId: string, columnIds: string[]) {
    return prisma.$transaction(async (tx) => {
      await Promise.all(
        columnIds.map((id, idx) =>
          tx.column.update({
            where: { id },
            data: { position: idx },
          })
        )
      );
      return tx.column.findMany({
        where: { boardId },
        orderBy: { position: 'asc' },
      });
    });
  },

  delete(columnId: string) {
    return prisma.column.delete({ where: { id: columnId } });
  },
};
