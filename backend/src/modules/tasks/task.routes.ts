import { Router } from 'express';
import { authMiddleware } from '../../middlewares/auth.middleware';
import { validate } from '../../middlewares/validate.middleware';
import { taskController } from './task.controller';
import {
  addDependencySchema,
  createTaskSchema,
  dependencyParamsSchema,
  moveTaskSchema,
  taskBoardParamsSchema,
  taskFilterQuerySchema,
  taskParamsSchema,
  updateTaskSchema,
} from './task.schema';

export const taskRouter = Router({ mergeParams: true });

taskRouter.use(authMiddleware);

taskRouter.get(
  '/',
  validate({ params: taskBoardParamsSchema, query: taskFilterQuerySchema }),
  taskController.list
);
taskRouter.post(
  '/',
  validate({ params: taskBoardParamsSchema, body: createTaskSchema }),
  taskController.create
);
taskRouter.patch(
  '/:taskId',
  validate({ params: taskParamsSchema, body: updateTaskSchema }),
  taskController.update
);
taskRouter.patch(
  '/:taskId/move',
  validate({ params: taskParamsSchema, body: moveTaskSchema }),
  taskController.move
);
taskRouter.delete(
  '/:taskId',
  validate({ params: taskParamsSchema }),
  taskController.remove
);
taskRouter.post(
  '/:taskId/dependencies',
  validate({ params: taskParamsSchema, body: addDependencySchema }),
  taskController.addDependency
);
taskRouter.delete(
  '/:taskId/dependencies/:blockerTaskId',
  validate({ params: dependencyParamsSchema }),
  taskController.removeDependency
);
