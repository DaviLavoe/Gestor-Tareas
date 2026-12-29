import { z } from 'zod';

export const boardTemplateEnum = z.enum(['KANBAN', 'SCRUM', 'STUDY', 'ROADMAP']);

export const boardIdParamsSchema = z.object({
  boardId: z.string().cuid('Identificador de tablero inválido'),
});

export const memberParamsSchema = z.object({
  boardId: z.string().cuid('Identificador de tablero inválido'),
  memberUserId: z.string().cuid('Identificador de usuario inválido'),
});

export const labelParamsSchema = z.object({
  boardId: z.string().cuid('Identificador de tablero inválido'),
  labelId: z.string().cuid('Identificador de etiqueta inválido'),
});

export const createBoardSchema = z.object({
  title: z.string().trim().min(2, 'El título debe tener al menos 2 caracteres').max(80),
  description: z.string().trim().max(300).optional().nullable(),
  template: boardTemplateEnum.optional().default('KANBAN'),
});

export const updateBoardSchema = z.object({
  title: z.string().trim().min(2).max(80).optional(),
  description: z.string().trim().max(300).optional().nullable(),
});

export const inviteMemberSchema = z.object({
  email: z.string().trim().toLowerCase().email('Correo electrónico inválido'),
  role: z.enum(['EDITOR', 'VIEWER']).default('EDITOR'),
});

export const updateMemberRoleSchema = z.object({
  role: z.enum(['EDITOR', 'VIEWER']),
});

export const createBoardLabelSchema = z.object({
  name: z.string().trim().min(1, 'El nombre es obligatorio').max(32),
  color: z
    .string()
    .trim()
    .regex(/^#[0-9A-Fa-f]{6}$/, 'Color hexadecimal inválido')
    .default('#0F766E'),
});

export type BoardTemplate = z.infer<typeof boardTemplateEnum>;
export type CreateBoardInput = z.infer<typeof createBoardSchema>;
export type UpdateBoardInput = z.infer<typeof updateBoardSchema>;
export type InviteMemberInput = z.infer<typeof inviteMemberSchema>;
export type UpdateMemberRoleInput = z.infer<typeof updateMemberRoleSchema>;
export type CreateBoardLabelInput = z.infer<typeof createBoardLabelSchema>;
