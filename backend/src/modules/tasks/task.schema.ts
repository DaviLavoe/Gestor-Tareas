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

export const subtaskParamsSchema = z.object({
  boardId: z.string().cuid(),
  taskId: z.string().cuid(),
  subtaskId: z.string().cuid(),
});

export const taskLabelParamsSchema = z.object({
  boardId: z.string().cuid(),
  taskId: z.string().cuid(),
  labelId: z.string().cuid(),
});

export const commentParamsSchema = z.object({
  boardId: z.string().cuid(),
  taskId: z.string().cuid(),
  commentId: z.string().cuid(),
});

export const taskFilterQuerySchema = z.object({
  priority: taskPriorityEnum.optional(),
  assigneeId: z.string().cuid().optional(),
  labelId: z.string().cuid().optional(),
  includeArchived: z.enum(['true', 'false']).optional(),
  dueFrom: z
    .string()
    .datetime({ offset: true })
    .or(z.string().regex(/^\d{4}-\d{2}-\d{2}$/))
    .optional(),
  dueTo: z
    .string()
    .datetime({ offset: true })
    .or(z.string().regex(/^\d{4}-\d{2}-\d{2}$/))
    .optional(),
  overdue: z.enum(['true', 'false']).optional(),
  search: z.string().trim().max(120).optional(),
});

export const createTaskSchema = z.object({
  columnId: z.string().cuid(),
  title: z.string().trim().min(1, 'El título es obligatorio').max(140),
  description: z.string().trim().max(2000).nullable().optional(),
  priority: taskPriorityEnum.default('MEDIUM'),
  dueDate: z
    .string()
    .datetime({ offset: true })
    .or(z.string().regex(/^\d{4}-\d{2}-\d{2}$/))
    .nullable()
    .optional(),
  assigneeId: z.string().cuid().nullable().optional(),
});

export const updateTaskSchema = z.object({
  title: z.string().trim().min(1).max(140).optional(),
  description: z.string().trim().max(2000).nullable().optional(),
  priority: taskPriorityEnum.optional(),
  dueDate: z
    .string()
    .datetime({ offset: true })
    .or(z.string().regex(/^\d{4}-\d{2}-\d{2}$/))
    .nullable()
    .optional(),
  assigneeId: z.string().cuid().nullable().optional(),
  columnId: z.string().cuid().optional(),
  isArchived: z.boolean().optional(),
});

export const moveTaskSchema = z.object({
  targetColumnId: z.string().cuid(),
  targetPosition: z.number().int().min(0),
});

export const addDependencySchema = z.object({
  blockerTaskId: z.string().cuid(),
});

export const createSubtaskSchema = z.object({
  title: z.string().trim().min(1, 'Escribe un título para el paso').max(160),
});

export const updateSubtaskSchema = z.object({
  title: z.string().trim().min(1).max(160).optional(),
  completed: z.boolean().optional(),
});

export const addTaskLabelSchema = z.object({
  labelId: z.string().cuid(),
});

export const createCommentSchema = z.object({
  content: z.string().trim().min(1, 'Escribe un comentario').max(1000),
});

export type TaskFilterQuery = z.infer<typeof taskFilterQuerySchema>;
export type CreateTaskInput = z.infer<typeof createTaskSchema>;
export type UpdateTaskInput = z.infer<typeof updateTaskSchema>;
export type MoveTaskInput = z.infer<typeof moveTaskSchema>;
export type CreateSubtaskInput = z.infer<typeof createSubtaskSchema>;
export type UpdateSubtaskInput = z.infer<typeof updateSubtaskSchema>;
export type CreateCommentInput = z.infer<typeof createCommentSchema>;
