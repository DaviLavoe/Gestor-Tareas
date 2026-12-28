import { z } from 'zod';

export const focusBoardParamsSchema = z.object({
  boardId: z.string().cuid(),
});

export const focusTaskParamsSchema = z.object({
  boardId: z.string().cuid(),
  taskId: z.string().cuid(),
});

export const startFocusSchema = z.object({
  targetMinutes: z.number().int().min(5).max(120).default(25),
});

export type StartFocusInput = z.infer<typeof startFocusSchema>;
