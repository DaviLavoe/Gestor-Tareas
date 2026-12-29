import { z } from 'zod';

export const notificationParamsSchema = z.object({
  notificationId: z.string().cuid('Identificador de notificación inválido'),
});
