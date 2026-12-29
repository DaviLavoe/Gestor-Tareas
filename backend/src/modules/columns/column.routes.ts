import { Router } from 'express';
import { authMiddleware } from '../../middlewares/auth.middleware';
import { validate } from '../../middlewares/validate.middleware';
import { columnController } from './column.controller';
import {
  columnBoardParamsSchema,
  columnParamsSchema,
  createColumnSchema,
  reorderColumnsSchema,
  updateColumnSchema,
} from './column.schema';

export const columnRouter = Router({ mergeParams: true });

columnRouter.use(authMiddleware);

columnRouter.post(
  '/',
  validate({ params: columnBoardParamsSchema, body: createColumnSchema }),
  columnController.create
);
// Register /reorder BEFORE /:columnId so Express does not treat "reorder" as a columnId
columnRouter.patch(
  '/reorder',
  validate({ params: columnBoardParamsSchema, body: reorderColumnsSchema }),
  columnController.reorder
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
