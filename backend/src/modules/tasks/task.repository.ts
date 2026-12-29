import type { Prisma, TaskPriority } from '@prisma/client';
import { prisma } from '../../config/prisma';
import { SAFE_USER_SELECT } from '../auth/auth.dto';
import { TASK_DETAIL_SELECT } from './task.dto';

export interface TaskFilterParams {
  priority?: TaskPriority;
  assigneeId?: string;
  labelId?: string;
  includeArchived?: boolean;
  dueFrom?: Date;
  dueTo?: Date;
  overdue?: boolean;
  search?: string;
}

export const taskRepository = {
  findManyByBoard(boardId: string, filters: TaskFilterParams) {
    const where: Prisma.TaskWhereInput = { boardId };

    if (!filters.includeArchived) where.isArchived = false;
    if (filters.priority) where.priority = filters.priority;
    if (filters.assigneeId) where.assigneeId = filters.assigneeId;
    if (filters.labelId) where.labels = { some: { labelId: filters.labelId } };
    if (filters.search) {
      where.OR = [
        { title: { contains: filters.search, mode: 'insensitive' } },
        { description: { contains: filters.search, mode: 'insensitive' } },
      ];
    }
    if (filters.overdue) {
      where.dueDate = { lt: new Date() };
    } else if (filters.dueFrom || filters.dueTo) {
      where.dueDate = {
        ...(filters.dueFrom ? { gte: filters.dueFrom } : {}),
        ...(filters.dueTo ? { lte: filters.dueTo } : {}),
      };
    }

    return prisma.task.findMany({
      where,
      orderBy: [{ columnId: 'asc' }, { position: 'asc' }],
      select: TASK_DETAIL_SELECT,
    });
  },

  findByIdInBoard(taskId: string, boardId: string) {
    return prisma.task.findFirst({
      where: { id: taskId, boardId },
      select: TASK_DETAIL_SELECT,
    });
  },

  countInColumn(columnId: string) {
    return prisma.task.count({ where: { columnId, isArchived: false } });
  },

  create(data: {
    boardId: string;
    columnId: string;
    title: string;
    description?: string | null;
    priority: TaskPriority;
    dueDate?: Date | null;
    position: number;
    assigneeId?: string | null;
    createdById: string;
  }) {
    return prisma.task.create({
      data: {
        boardId: data.boardId,
        columnId: data.columnId,
        title: data.title,
        description: data.description ?? null,
        priority: data.priority,
        dueDate: data.dueDate ?? null,
        position: data.position,
        assigneeId: data.assigneeId ?? null,
        transitions: {
          create: {
            fromColumnId: null,
            toColumnId: data.columnId,
            movedById: data.createdById,
          },
        },
      },
      select: TASK_DETAIL_SELECT,
    });
  },

  update(taskId: string, data: Prisma.TaskUncheckedUpdateInput) {
    return prisma.task.update({
      where: { id: taskId },
      data,
      select: TASK_DETAIL_SELECT,
    });
  },

  archiveTasksInColumns(boardId: string, columnIds: string[]) {
    return prisma.task.updateMany({
      where: {
        boardId,
        columnId: { in: columnIds },
        isArchived: false,
      },
      data: {
        isArchived: true,
        archivedAt: new Date(),
      },
    });
  },

  delete(taskId: string) {
    return prisma.task.delete({ where: { id: taskId } });
  },

  async moveTaskTransaction(params: {
    taskId: string;
    boardId: string;
    fromColumnId: string;
    toColumnId: string;
    targetPosition: number;
    movedById: string;
  }) {
    return prisma.$transaction(async (tx) => {
      const sameColumn = params.fromColumnId === params.toColumnId;
      const targetTasks = await tx.task.findMany({
        where: { boardId: params.boardId, columnId: params.toColumnId },
        orderBy: { position: 'asc' },
        select: { id: true },
      });

      const orderedIds = targetTasks.map((t) => t.id).filter((id) => id !== params.taskId);
      const boundedPos = Math.max(0, Math.min(params.targetPosition, orderedIds.length));
      orderedIds.splice(boundedPos, 0, params.taskId);

      if (!sameColumn) {
        const sourceTasks = await tx.task.findMany({
          where: {
            boardId: params.boardId,
            columnId: params.fromColumnId,
            id: { not: params.taskId },
          },
          orderBy: { position: 'asc' },
          select: { id: true },
        });
        await Promise.all(
          sourceTasks.map((t, idx) =>
            tx.task.update({ where: { id: t.id }, data: { position: idx } })
          )
        );
        await tx.taskTransition.create({
          data: {
            taskId: params.taskId,
            fromColumnId: params.fromColumnId,
            toColumnId: params.toColumnId,
            movedById: params.movedById,
          },
        });
      }

      await Promise.all(
        orderedIds.map((id, idx) => {
          const isMoved = id === params.taskId;
          return tx.task.update({
            where: { id },
            data: {
              position: idx,
              ...(isMoved && !sameColumn
                ? { columnId: params.toColumnId, columnEnteredAt: new Date() }
                : {}),
            },
          });
        })
      );

      return tx.task.findUnique({
        where: { id: params.taskId },
        select: TASK_DETAIL_SELECT,
      });
    });
  },

  recordTransition(data: {
    taskId: string;
    fromColumnId: string | null;
    toColumnId: string;
    movedById: string;
  }) {
    return prisma.taskTransition.create({ data });
  },

  findDependenciesForBoard(boardId: string) {
    return prisma.taskDependency.findMany({
      where: { task: { boardId } },
      select: { taskId: true, blockerTaskId: true },
    });
  },

  findTasksBlockedBy(blockerTaskId: string) {
    return prisma.taskDependency.findMany({
      where: { blockerTaskId },
      select: {
        task: {
          select: { id: true, title: true, assigneeId: true, isArchived: true },
        },
      },
    });
  },

  createDependency(taskId: string, blockerTaskId: string) {
    return prisma.taskDependency.create({
      data: { taskId, blockerTaskId },
    });
  },

  deleteDependency(taskId: string, blockerTaskId: string) {
    return prisma.taskDependency.delete({
      where: { taskId_blockerTaskId: { taskId, blockerTaskId } },
    });
  },

  countSubtasks(taskId: string) {
    return prisma.subtask.count({ where: { taskId } });
  },

  findSubtaskInTask(subtaskId: string, taskId: string) {
    return prisma.subtask.findFirst({ where: { id: subtaskId, taskId } });
  },

  createSubtask(data: { taskId: string; title: string; position: number }) {
    return prisma.subtask.create({ data });
  },

  updateSubtask(subtaskId: string, data: { title?: string; completed?: boolean }) {
    return prisma.subtask.update({ where: { id: subtaskId }, data });
  },

  deleteSubtask(subtaskId: string) {
    return prisma.subtask.delete({ where: { id: subtaskId } });
  },

  addTaskLabel(taskId: string, labelId: string) {
    return prisma.taskLabel.upsert({
      where: { taskId_labelId: { taskId, labelId } },
      create: { taskId, labelId },
      update: {},
    });
  },

  removeTaskLabel(taskId: string, labelId: string) {
    return prisma.taskLabel.deleteMany({
      where: { taskId, labelId },
    });
  },

  findActivity(taskId: string) {
    return Promise.all([
      prisma.taskComment.findMany({
        where: { taskId },
        orderBy: { createdAt: 'asc' },
        select: {
          id: true,
          taskId: true,
          authorId: true,
          content: true,
          createdAt: true,
          updatedAt: true,
          author: { select: SAFE_USER_SELECT },
        },
      }),
      prisma.taskTransition.findMany({
        where: { taskId },
        orderBy: { createdAt: 'desc' },
        select: {
          id: true,
          createdAt: true,
          fromColumn: { select: { id: true, title: true } },
          toColumn: { select: { id: true, title: true } },
          movedBy: { select: SAFE_USER_SELECT },
        },
      }),
    ]);
  },

  findCommentInTask(commentId: string, taskId: string) {
    return prisma.taskComment.findFirst({
      where: { id: commentId, taskId },
    });
  },

  createComment(data: { taskId: string; authorId: string; content: string }) {
    return prisma.taskComment.create({
      data,
      select: {
        id: true,
        taskId: true,
        authorId: true,
        content: true,
        createdAt: true,
        updatedAt: true,
        author: { select: SAFE_USER_SELECT },
      },
    });
  },

  deleteComment(commentId: string) {
    return prisma.taskComment.delete({ where: { id: commentId } });
  },
};
