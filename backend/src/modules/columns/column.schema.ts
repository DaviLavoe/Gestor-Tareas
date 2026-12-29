import { z } from 'zod';

export const columnBoardParamsSchema = z.object({
  boardId: z.string().cuid(),
});

export const columnParamsSchema = z.object({
  boardId: z.string().cuid(),
  columnId: z.string().cuid(),
});

export const createColumnSchema = z.object({
  title: z.string().trim().min(1, 'El título es obligatorio').max(50),
  wipLimit: z.number().int().min(1).max(50).nullable().optional(),
});

export const updateColumnSchema = z.object({
  title: z.string().trim().min(1).max(50).optional(),
  position: z.number().int().min(0).optional(),
  wipLimit: z.number().int().min(1).max(50).nullable().optional(),
});

export const reorderColumnsSchema = z.object({
  columnIds: z.array(z.string().cuid()).min(1, 'Debes indicar al menos una columna'),
});

export type CreateColumnInput = z.infer<typeof createColumnSchema>;
export type UpdateColumnInput = z.infer<typeof updateColumnSchema>;
export type ReorderColumnsInput = z.infer<typeof reorderColumnsSchema>;
