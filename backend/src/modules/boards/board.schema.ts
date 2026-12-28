import { z } from 'zod';

export const boardIdParamsSchema = z.object({
  boardId: z.string().cuid('Identificador de tablero inválido'),
});

export const memberParamsSchema = z.object({
  boardId: z.string().cuid('Identificador de tablero inválido'),
  memberUserId: z.string().cuid('Identificador de usuario inválido'),
});

export const createBoardSchema = z.object({
  title: z.string().trim().min(2, 'El título debe tener al menos 2 caracteres').max(80),
  description: z.string().trim().max(300).optional().nullable(),
});

export const updateBoardSchema = z.object({
  title: z.string().trim().min(2).max(80).optional(),
  description: z.string().trim().max(300).optional().nullable(),
});

export const inviteMemberSchema = z.object({
  email: z.string().trim().toLowerCase().email('Correo electrónico inválido'),
  role: z.enum(['EDITOR', 'VIEWER']).default('EDITOR'),
});

export type CreateBoardInput = z.infer<typeof createBoardSchema>;
export type UpdateBoardInput = z.infer<typeof updateBoardSchema>;
export type InviteMemberInput = z.infer<typeof inviteMemberSchema>;
