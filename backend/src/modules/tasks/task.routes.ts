import { Router } from 'express';
import { authMiddleware } from '../../middlewares/auth.middleware';
import { validate } from '../../middlewares/validate.middleware';
import { taskController } from './task.controller';
import {
  addDependencySchema,
  addTaskLabelSchema,
  commentParamsSchema,
  createCommentSchema,
  createSubtaskSchema,
  createTaskSchema,
  dependencyParamsSchema,
  moveTaskSchema,
  subtaskParamsSchema,
  taskBoardParamsSchema,
  taskFilterQuerySchema,
  taskLabelParamsSchema,
  taskParamsSchema,
  updateSubtaskSchema,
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
taskRouter.post(
  '/archive-completed',
  validate({ params: taskBoardParamsSchema }),
  taskController.archiveCompleted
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
taskRouter.post(
  '/:taskId/subtasks',
  validate({ params: taskParamsSchema, body: createSubtaskSchema }),
  taskController.createSubtask
);
taskRouter.patch(
  '/:taskId/subtasks/:subtaskId',
  validate({ params: subtaskParamsSchema, body: updateSubtaskSchema }),
  taskController.updateSubtask
);
taskRouter.delete(
  '/:taskId/subtasks/:subtaskId',
  validate({ params: subtaskParamsSchema }),
  taskController.deleteSubtask
);
taskRouter.post(
  '/:taskId/labels',
  validate({ params: taskParamsSchema, body: addTaskLabelSchema }),
  taskController.addLabel
);
taskRouter.delete(
  '/:taskId/labels/:labelId',
  validate({ params: taskLabelParamsSchema }),
  taskController.removeLabel
);
taskRouter.get(
  '/:taskId/activity',
  validate({ params: taskParamsSchema }),
  taskController.getActivity
);
taskRouter.post(
  '/:taskId/comments',
  validate({ params: taskParamsSchema, body: createCommentSchema }),
  taskController.createComment
);
taskRouter.delete(
  '/:taskId/comments/:commentId',
  validate({ params: commentParamsSchema }),
  taskController.deleteComment
);
