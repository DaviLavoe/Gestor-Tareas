import { emitBoardEvent } from '../../realtime/board.events';
import { Errors } from '../../utils/AppError';
import { assertBoardEditor } from '../boards/board.service';
import { columnRepository } from './column.repository';
import type { CreateColumnInput, UpdateColumnInput } from './column.schema';

export const columnService = {
  async createColumn(boardId: string, userId: string, input: CreateColumnInput) {
    await assertBoardEditor(boardId, userId);
    const count = await columnRepository.countByBoard(boardId);
    const column = await columnRepository.create({
      boardId,
      title: input.title,
      position: count,
      wipLimit: input.wipLimit ?? null,
    });
    emitBoardEvent(boardId, 'column:created', column);
    return column;
  },

  async updateColumn(boardId: string, columnId: string, userId: string, input: UpdateColumnInput) {
    await assertBoardEditor(boardId, userId);
    const existing = await columnRepository.findByIdInBoard(columnId, boardId);
    if (!existing) {
      throw Errors.notFound('Columna no encontrada en este tablero');
    }
    const updated = await columnRepository.update(columnId, input);
    emitBoardEvent(boardId, 'column:updated', updated);
    return updated;
  },

  async deleteColumn(boardId: string, columnId: string, userId: string) {
    await assertBoardEditor(boardId, userId);
    const existing = await columnRepository.findByIdInBoard(columnId, boardId);
    if (!existing) {
      throw Errors.notFound('Columna no encontrada en este tablero');
    }
    await columnRepository.delete(columnId);
    emitBoardEvent(boardId, 'column:deleted', { columnId });
    return { deleted: true, columnId };
  },
};
