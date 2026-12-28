import { Router } from 'express';
import { authMiddleware } from '../../middlewares/auth.middleware';
import { validate } from '../../middlewares/validate.middleware';
import { columnController } from './column.controller';
import {
  columnBoardParamsSchema,
  columnParamsSchema,
  createColumnSchema,
  updateColumnSchema,
} from './column.schema';

export const columnRouter = Router({ mergeParams: true });

columnRouter.use(authMiddleware);

columnRouter.post(
  '/',
  validate({ params: columnBoardParamsSchema, body: createColumnSchema }),
  columnController.create
);
columnRouter.patch(
  '/:columnId',
  validate({ params: columnParamsSchema, body: updateColumnSchema }),
  columnController.update
);
columnRouter.delete(
  '/:columnId',
  validate({ params: columnParamsSchema }),
  columnController.remove
);
