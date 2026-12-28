import { z } from 'zod';

export const taskPriorityEnum = z.enum(['LOW', 'MEDIUM', 'HIGH', 'URGENT']);

export const taskBoardParamsSchema = z.object({
  boardId: z.string().cuid(),
});

export const taskParamsSchema = z.object({
  boardId: z.string().cuid(),
  taskId: z.string().cuid(),
});

export const dependencyParamsSchema = z.object({
  boardId: z.string().cuid(),
  taskId: z.string().cuid(),
  blockerTaskId: z.string().cuid(),
});

export const taskFilterQuerySchema = z.object({
  priority: taskPriorityEnum.optional(),
  assigneeId: z.string().cuid().optional(),
  dueFrom: z.string().datetime({ offset: true }).or(z.string().regex(/^\d{4}-\d{2}-\d{2}$/)).optional(),
  dueTo: z.string().datetime({ offset: true }).or(z.string().regex(/^\d{4}-\d{2}-\d{2}$/)).optional(),
  overdue: z.enum(['true', 'false']).optional(),
  search: z.string().trim().max(120).optional(),
});

export const createTaskSchema = z.object({
  columnId: z.string().cuid(),
  title: z.string().trim().min(1, 'El título es obligatorio').max(140),
  description: z.string().trim().max(2000).nullable().optional(),
  priority: taskPriorityEnum.default('MEDIUM'),
  dueDate: z.string().datetime({ offset: true }).or(z.string().regex(/^\d{4}-\d{2}-\d{2}$/)).nullable().optional(),
  assigneeId: z.string().cuid().nullable().optional(),
});

export const updateTaskSchema = z.object({
  title: z.string().trim().min(1).max(140).optional(),
  description: z.string().trim().max(2000).nullable().optional(),
  priority: taskPriorityEnum.optional(),
  dueDate: z.string().datetime({ offset: true }).or(z.string().regex(/^\d{4}-\d{2}-\d{2}$/)).nullable().optional(),
  assigneeId: z.string().cuid().nullable().optional(),
  columnId: z.string().cuid().optional(),
});

export const moveTaskSchema = z.object({
  targetColumnId: z.string().cuid(),
  targetPosition: z.number().int().min(0),
});

export const addDependencySchema = z.object({
  blockerTaskId: z.string().cuid(),
});

export type TaskFilterQuery = z.infer<typeof taskFilterQuerySchema>;
export type CreateTaskInput = z.infer<typeof createTaskSchema>;
export type UpdateTaskInput = z.infer<typeof updateTaskSchema>;
export type MoveTaskInput = z.infer<typeof moveTaskSchema>;
