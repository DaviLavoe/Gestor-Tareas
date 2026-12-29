import { Router } from 'express';
import { authMiddleware } from '../../middlewares/auth.middleware';
import { validate } from '../../middlewares/validate.middleware';
import { notificationController } from './notification.controller';
import { notificationParamsSchema } from './notification.schema';

export const notificationRouter = Router();

notificationRouter.use(authMiddleware);

notificationRouter.get('/', notificationController.list);
notificationRouter.post('/read-all', notificationController.markAllRead);
notificationRouter.patch(
  '/:notificationId/read',
  validate({ params: notificationParamsSchema }),
  notificationController.markRead
);
