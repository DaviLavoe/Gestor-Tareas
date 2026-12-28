import { emitBoardEvent } from '../../realtime/board.events';
import { Errors } from '../../utils/AppError';
import { boardRepository } from '../boards/board.repository';
import { assertBoardAccess, assertBoardEditor } from '../boards/board.service';
import { columnRepository } from '../columns/column.repository';
import { taskRepository } from './task.repository';
import type { CreateTaskInput, MoveTaskInput, TaskFilterQuery, UpdateTaskInput } from './task.schema';

function parseDateValue(value?: string | null): Date | null | undefined {
  if (value === undefined) return undefined;
  if (value === null) return null;
  if (/^\d{4}-\d{2}-\d{2}$/.test(value)) {
    return new Date(`${value}T12:00:00.000Z`);
  }
  return new Date(value);
}

function wouldCreateCycle(
  edges: Array<{ taskId: string; blockerTaskId: string }>,
  taskId: string,
  blockerTaskId: string
): boolean {
  const adjacency = new Map<string, string[]>();
  for (const edge of edges) {
    const list = adjacency.get(edge.taskId) ?? [];
    list.push(edge.blockerTaskId);
    adjacency.set(edge.taskId, list);
  }
  const stack = [blockerTaskId];
  const visited = new Set<string>();
  while (stack.length > 0) {
    const current = stack.pop()!;
    if (current === taskId) return true;
    if (visited.has(current)) continue;
    visited.add(current);
    for (const next of adjacency.get(current) ?? []) {
      stack.push(next);
    }
  }
  return false;
}

export const taskService = {
  async listTasks(boardId: string, userId: string, query: TaskFilterQuery) {
    await assertBoardAccess(boardId, userId);
    return taskRepository.findManyByBoard(boardId, {
      priority: query.priority,
      assigneeId: query.assigneeId,
      dueFrom: parseDateValue(query.dueFrom) ?? undefined,
      dueTo: parseDateValue(query.dueTo) ?? undefined,
      overdue: query.overdue === 'true',
      search: query.search,
    });
  },

  async createTask(boardId: string, userId: string, input: CreateTaskInput) {
    await assertBoardEditor(boardId, userId);
    const column = await columnRepository.findByIdInBoard(input.columnId, boardId);
    if (!column) {
      throw Errors.notFound('La columna indicada no pertenece a este tablero');
    }
    if (input.assigneeId) {
      const ok = await boardRepository.isBoardParticipant(boardId, input.assigneeId);
      if (!ok) {
        throw Errors.badRequest('El responsable debe pertenecer a este tablero');
      }
    }
    const position = await taskRepository.countInColumn(input.columnId);
    const task = await taskRepository.create({
      boardId,
      columnId: input.columnId,
      title: input.title,
      description: input.description ?? null,
      priority: input.priority,
      dueDate: parseDateValue(input.dueDate) ?? null,
      position,
      assigneeId: input.assigneeId ?? null,
      createdById: userId,
    });
    emitBoardEvent(boardId, 'task:created', task);
    return task;
  },

  async updateTask(boardId: string, taskId: string, userId: string, input: UpdateTaskInput) {
    await assertBoardEditor(boardId, userId);
    const existing = await taskRepository.findByIdInBoard(taskId, boardId);
    if (!existing) {
      throw Errors.notFound('Tarea no encontrada en este tablero');
    }
    if (input.assigneeId) {
      const ok = await boardRepository.isBoardParticipant(boardId, input.assigneeId);
      if (!ok) {
        throw Errors.badRequest('El responsable debe pertenecer a este tablero');
      }
    }
    if (input.columnId && input.columnId !== existing.columnId) {
      const column = await columnRepository.findByIdInBoard(input.columnId, boardId);
      if (!column) {
        throw Errors.notFound('La columna indicada no pertenece a este tablero');
      }
    }
    const updated = await taskRepository.update(taskId, {
      ...(input.title !== undefined ? { title: input.title } : {}),
      ...(input.description !== undefined ? { description: input.description } : {}),
      ...(input.priority !== undefined ? { priority: input.priority } : {}),
      ...(input.dueDate !== undefined ? { dueDate: parseDateValue(input.dueDate) } : {}),
      ...(input.assigneeId !== undefined ? { assigneeId: input.assigneeId } : {}),
      ...(input.columnId !== undefined && input.columnId !== existing.columnId
        ? { columnId: input.columnId, columnEnteredAt: new Date() }
        : {}),
    });
    emitBoardEvent(boardId, 'task:updated', updated);
    return updated;
  },

  async moveTask(boardId: string, taskId: string, userId: string, input: MoveTaskInput) {
    await assertBoardEditor(boardId, userId);
    const existing = await taskRepository.findByIdInBoard(taskId, boardId);
    if (!existing) {
      throw Errors.notFound('Tarea no encontrada en este tablero');
    }
    const targetColumn = await columnRepository.findByIdInBoard(input.targetColumnId, boardId);
    if (!targetColumn) {
      throw Errors.notFound('La columna destino no pertenece a este tablero');
    }
    const moved = await taskRepository.moveTaskTransaction({
      taskId,
      boardId,
      fromColumnId: existing.columnId,
      toColumnId: input.targetColumnId,
      targetPosition: input.targetPosition,
      movedById: userId,
    });
    emitBoardEvent(boardId, 'task:moved', {
      task: moved,
      fromColumnId: existing.columnId,
      toColumnId: input.targetColumnId,
      targetPosition: input.targetPosition,
    });
    return moved;
  },

  async deleteTask(boardId: string, taskId: string, userId: string) {
    await assertBoardEditor(boardId, userId);
    const existing = await taskRepository.findByIdInBoard(taskId, boardId);
    if (!existing) {
      throw Errors.notFound('Tarea no encontrada en este tablero');
    }
    await taskRepository.delete(taskId);
    emitBoardEvent(boardId, 'task:deleted', { taskId, columnId: existing.columnId });
    return { deleted: true, taskId };
  },

  async addDependency(boardId: string, taskId: string, blockerTaskId: string, userId: string) {
    await assertBoardEditor(boardId, userId);
    if (taskId === blockerTaskId) {
      throw Errors.badRequest('Una tarea no puede bloquearse a sí misma');
    }
    const [task, blocker] = await Promise.all([
      taskRepository.findByIdInBoard(taskId, boardId),
      taskRepository.findByIdInBoard(blockerTaskId, boardId),
    ]);
    if (!task || !blocker) {
      throw Errors.notFound('Ambas tareas deben pertenecer al mismo tablero');
    }
    const edges = await taskRepository.findDependenciesForBoard(boardId);
    if (wouldCreateCycle(edges, taskId, blockerTaskId)) {
      throw Errors.badRequest('Esta dependencia crearía un bloqueo circular');
    }
    await taskRepository.createDependency(taskId, blockerTaskId);
    const updated = await taskRepository.findByIdInBoard(taskId, boardId);
    emitBoardEvent(boardId, 'task:updated', updated);
    return updated;
  },

  async removeDependency(boardId: string, taskId: string, blockerTaskId: string, userId: string) {
    await assertBoardEditor(boardId, userId);
    const task = await taskRepository.findByIdInBoard(taskId, boardId);
    if (!task) {
      throw Errors.notFound('Tarea no encontrada en este tablero');
    }
    await taskRepository.deleteDependency(taskId, blockerTaskId);
    const updated = await taskRepository.findByIdInBoard(taskId, boardId);
    emitBoardEvent(boardId, 'task:updated', updated);
    return updated;
  },
};
