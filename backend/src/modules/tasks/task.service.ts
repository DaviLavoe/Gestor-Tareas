import { emitBoardEvent } from '../../realtime/board.events';
import { Errors } from '../../utils/AppError';
import { boardRepository } from '../boards/board.repository';
import { assertBoardAccess, assertBoardEditor } from '../boards/board.service';
import { columnRepository } from '../columns/column.repository';
import { notificationService } from '../notifications/notification.service';
import { taskRepository } from './task.repository';
import type {
  CreateCommentInput,
  CreateSubtaskInput,
  CreateTaskInput,
  MoveTaskInput,
  TaskFilterQuery,
  UpdateSubtaskInput,
  UpdateTaskInput,
} from './task.schema';

const DONE_COLUMN_REGEX = /completado|done|finalizado|hecho|lanzado/i;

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

async function notifyUnblockedTasks(
  boardId: string,
  blockerTaskId: string,
  blockerTitle: string,
  actorId: string
) {
  const dependents = await taskRepository.findTasksBlockedBy(blockerTaskId);
  await Promise.all(
    dependents.map(async (dep) => {
      if (dep.task.isArchived || !dep.task.assigneeId) return;
      await notificationService.notify({
        recipientId: dep.task.assigneeId,
        actorId,
        boardId,
        taskId: dep.task.id,
        type: 'DEPENDENCY_RESOLVED',
        title: 'Bloqueador resuelto',
        message: `"${blockerTitle}" pasó a completado. Ya puedes avanzar con "${dep.task.title}".`,
      });
    })
  );
}

export const taskService = {
  async listTasks(boardId: string, userId: string, query: TaskFilterQuery) {
    await assertBoardAccess(boardId, userId);
    return taskRepository.findManyByBoard(boardId, {
      priority: query.priority,
      assigneeId: query.assigneeId,
      labelId: query.labelId,
      includeArchived: query.includeArchived === 'true',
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

    if (task.assigneeId && task.assigneeId !== userId) {
      await notificationService.notify({
        recipientId: task.assigneeId,
        actorId: userId,
        boardId,
        taskId: task.id,
        type: 'TASK_ASSIGNED',
        title: 'Nueva tarea asignada',
        message: `Te asignaron la tarea "${task.title}".`,
      });
    }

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
    let movedToColumn: { id: string; title: string } | null = null;
    if (input.columnId && input.columnId !== existing.columnId) {
      const column = await columnRepository.findByIdInBoard(input.columnId, boardId);
      if (!column) {
        throw Errors.notFound('La columna indicada no pertenece a este tablero');
      }
      movedToColumn = column;
    }

    const updated = await taskRepository.update(taskId, {
      ...(input.title !== undefined ? { title: input.title } : {}),
      ...(input.description !== undefined ? { description: input.description } : {}),
      ...(input.priority !== undefined ? { priority: input.priority } : {}),
      ...(input.dueDate !== undefined ? { dueDate: parseDateValue(input.dueDate) } : {}),
      ...(input.assigneeId !== undefined ? { assigneeId: input.assigneeId } : {}),
      ...(input.isArchived !== undefined
        ? {
            isArchived: input.isArchived,
            archivedAt: input.isArchived ? new Date() : null,
          }
        : {}),
      ...(movedToColumn ? { columnId: movedToColumn.id, columnEnteredAt: new Date() } : {}),
    });

    if (movedToColumn) {
      await taskRepository.recordTransition({
        taskId,
        fromColumnId: existing.columnId,
        toColumnId: movedToColumn.id,
        movedById: userId,
      });
      if (DONE_COLUMN_REGEX.test(movedToColumn.title)) {
        await notifyUnblockedTasks(boardId, taskId, updated.title, userId);
      }
    }

    if (
      input.assigneeId &&
      input.assigneeId !== existing.assigneeId &&
      input.assigneeId !== userId
    ) {
      await notificationService.notify({
        recipientId: input.assigneeId,
        actorId: userId,
        boardId,
        taskId: updated.id,
        type: 'TASK_ASSIGNED',
        title: 'Tarea asignada',
        message: `Te asignaron la tarea "${updated.title}".`,
      });
    }

    emitBoardEvent(boardId, 'task:updated', updated);
    return updated;
  },

  async archiveCompleted(boardId: string, userId: string) {
    await assertBoardEditor(boardId, userId);
    const board = await boardRepository.findByIdWithDetails(boardId, userId);
    if (!board) {
      throw Errors.notFound('Tablero no encontrado');
    }
    const doneIds = board.columns
      .filter((c) => DONE_COLUMN_REGEX.test(c.title))
      .map((c) => c.id);

    if (doneIds.length === 0) {
      return { archivedCount: 0 };
    }

    const result = await taskRepository.archiveTasksInColumns(boardId, doneIds);
    emitBoardEvent(boardId, 'board:tasks:archived', { archivedCount: result.count });
    return { archivedCount: result.count };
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

    if (
      existing.columnId !== input.targetColumnId &&
      DONE_COLUMN_REGEX.test(targetColumn.title) &&
      moved
    ) {
      await notifyUnblockedTasks(boardId, taskId, moved.title, userId);
    }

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

  async createSubtask(boardId: string, taskId: string, userId: string, input: CreateSubtaskInput) {
    await assertBoardEditor(boardId, userId);
    const task = await taskRepository.findByIdInBoard(taskId, boardId);
    if (!task) {
      throw Errors.notFound('Tarea no encontrada en este tablero');
    }
    const position = await taskRepository.countSubtasks(taskId);
    await taskRepository.createSubtask({ taskId, title: input.title, position });
    const updated = await taskRepository.findByIdInBoard(taskId, boardId);
    emitBoardEvent(boardId, 'task:updated', updated);
    return updated;
  },

  async updateSubtask(
    boardId: string,
    taskId: string,
    subtaskId: string,
    userId: string,
    input: UpdateSubtaskInput
  ) {
    await assertBoardEditor(boardId, userId);
    const task = await taskRepository.findByIdInBoard(taskId, boardId);
    if (!task) {
      throw Errors.notFound('Tarea no encontrada en este tablero');
    }
    const subtask = await taskRepository.findSubtaskInTask(subtaskId, taskId);
    if (!subtask) {
      throw Errors.notFound('Subtarea no encontrada');
    }
    await taskRepository.updateSubtask(subtaskId, input);
    const updated = await taskRepository.findByIdInBoard(taskId, boardId);
    emitBoardEvent(boardId, 'task:updated', updated);
    return updated;
  },

  async deleteSubtask(boardId: string, taskId: string, subtaskId: string, userId: string) {
    await assertBoardEditor(boardId, userId);
    const task = await taskRepository.findByIdInBoard(taskId, boardId);
    if (!task) {
      throw Errors.notFound('Tarea no encontrada en este tablero');
    }
    const subtask = await taskRepository.findSubtaskInTask(subtaskId, taskId);
    if (!subtask) {
      throw Errors.notFound('Subtarea no encontrada');
    }
    await taskRepository.deleteSubtask(subtaskId);
    const updated = await taskRepository.findByIdInBoard(taskId, boardId);
    emitBoardEvent(boardId, 'task:updated', updated);
    return updated;
  },

  async addLabel(boardId: string, taskId: string, labelId: string, userId: string) {
    await assertBoardEditor(boardId, userId);
    const [task, label] = await Promise.all([
      taskRepository.findByIdInBoard(taskId, boardId),
      boardRepository.findLabelByIdInBoard(labelId, boardId),
    ]);
    if (!task || !label) {
      throw Errors.notFound('Tarea o etiqueta no encontrada en este tablero');
    }
    await taskRepository.addTaskLabel(taskId, labelId);
    const updated = await taskRepository.findByIdInBoard(taskId, boardId);
    emitBoardEvent(boardId, 'task:updated', updated);
    return updated;
  },

  async removeLabel(boardId: string, taskId: string, labelId: string, userId: string) {
    await assertBoardEditor(boardId, userId);
    const task = await taskRepository.findByIdInBoard(taskId, boardId);
    if (!task) {
      throw Errors.notFound('Tarea no encontrada en este tablero');
    }
    await taskRepository.removeTaskLabel(taskId, labelId);
    const updated = await taskRepository.findByIdInBoard(taskId, boardId);
    emitBoardEvent(boardId, 'task:updated', updated);
    return updated;
  },

  async getActivity(boardId: string, taskId: string, userId: string) {
    await assertBoardAccess(boardId, userId);
    const task = await taskRepository.findByIdInBoard(taskId, boardId);
    if (!task) {
      throw Errors.notFound('Tarea no encontrada en este tablero');
    }
    const [comments, transitions] = await taskRepository.findActivity(taskId);
    return { comments, transitions };
  },

  async createComment(boardId: string, taskId: string, userId: string, input: CreateCommentInput) {
    await assertBoardEditor(boardId, userId);
    const task = await taskRepository.findByIdInBoard(taskId, boardId);
    if (!task) {
      throw Errors.notFound('Tarea no encontrada en este tablero');
    }
    const comment = await taskRepository.createComment({
      taskId,
      authorId: userId,
      content: input.content,
    });
    const updatedTask = await taskRepository.findByIdInBoard(taskId, boardId);
    emitBoardEvent(boardId, 'comment:created', { taskId, comment });
    if (updatedTask) {
      emitBoardEvent(boardId, 'task:updated', updatedTask);
    }

    // Notify @mentioned board members and task assignee
    const participants = await boardRepository.findBoardParticipants(boardId);
    const contentLower = input.content.toLowerCase();
    const recipients = new Set<string>();
    for (const p of participants) {
      const firstName = p.user.name.split(/\s+/)[0]?.toLowerCase() ?? '';
      if (
        contentLower.includes(`@${p.user.name.toLowerCase()}`) ||
        (firstName.length >= 2 && contentLower.includes(`@${firstName}`)) ||
        contentLower.includes(`@${p.user.email.toLowerCase()}`)
      ) {
        recipients.add(p.userId);
      }
    }
    if (task.assigneeId) {
      recipients.add(task.assigneeId);
    }

    await Promise.all(
      Array.from(recipients).map((recipientId) =>
        notificationService.notify({
          recipientId,
          actorId: userId,
          boardId,
          taskId,
          type: 'COMMENT_MENTION',
          title: `Nuevo comentario en "${task.title}"`,
          message: `${comment.author.name}: ${input.content.slice(0, 120)}`,
        })
      )
    );

    return comment;
  },

  async deleteComment(boardId: string, taskId: string, commentId: string, userId: string) {
    const role = await assertBoardAccess(boardId, userId);
    const task = await taskRepository.findByIdInBoard(taskId, boardId);
    if (!task) {
      throw Errors.notFound('Tarea no encontrada en este tablero');
    }
    const comment = await taskRepository.findCommentInTask(commentId, taskId);
    if (!comment) {
      throw Errors.notFound('Comentario no encontrado');
    }
    if (comment.authorId !== userId && role !== 'OWNER') {
      throw Errors.forbidden('Solo el autor o el propietario pueden eliminar este comentario');
    }
    await taskRepository.deleteComment(commentId);
    const updatedTask = await taskRepository.findByIdInBoard(taskId, boardId);
    emitBoardEvent(boardId, 'comment:deleted', { taskId, commentId });
    if (updatedTask) {
      emitBoardEvent(boardId, 'task:updated', updatedTask);
    }
    return { deleted: true, commentId };
  },
};
