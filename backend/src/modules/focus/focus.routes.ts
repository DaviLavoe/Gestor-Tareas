import { Router } from 'express';
import { authMiddleware } from '../../middlewares/auth.middleware';
import { validate } from '../../middlewares/validate.middleware';
import { focusController } from './focus.controller';
import {
  focusBoardParamsSchema,
  focusTaskParamsSchema,
  startFocusSchema,
} from './focus.schema';

export const focusRouter = Router({ mergeParams: true });

focusRouter.use(authMiddleware);

focusRouter.get('/radar', validate({ params: focusBoardParamsSchema }), focusController.radar);
focusRouter.post(
  '/tasks/:taskId/focus/start',
  validate({ params: focusTaskParamsSchema, body: startFocusSchema }),
  focusController.start
);
focusRouter.post(
  '/tasks/:taskId/focus/stop',
  validate({ params: focusTaskParamsSchema }),
  focusController.stop
);
