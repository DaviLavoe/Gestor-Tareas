import type { NextFunction, Request, Response } from 'express';
import { requireAuthUser } from '../../middlewares/auth.middleware';
import { getParam } from '../../middlewares/validate.middleware';
import { sendSuccess } from '../../utils/apiResponse';
import { taskService } from './task.service';
import type { TaskFilterQuery } from './task.schema';

export const taskController = {
  async list(req: Request, res: Response, next: NextFunction) {
    try {
      const user = requireAuthUser(req);
      const tasks = await taskService.listTasks(
        getParam(req, 'boardId'),
        user.id,
        req.query as unknown as TaskFilterQuery
      );
      sendSuccess(res, tasks);
    } catch (error) {
      next(error);
    }
  },

  async create(req: Request, res: Response, next: NextFunction) {
    try {
      const user = requireAuthUser(req);
      const task = await taskService.createTask(getParam(req, 'boardId'), user.id, req.body);
      sendSuccess(res, task, 201);
    } catch (error) {
      next(error);
    }
  },

  async archiveCompleted(req: Request, res: Response, next: NextFunction) {
    try {
      const user = requireAuthUser(req);
      const result = await taskService.archiveCompleted(getParam(req, 'boardId'), user.id);
      sendSuccess(res, result);
    } catch (error) {
      next(error);
    }
  },

  async update(req: Request, res: Response, next: NextFunction) {
    try {
      const user = requireAuthUser(req);
      const task = await taskService.updateTask(
        getParam(req, 'boardId'),
        getParam(req, 'taskId'),
        user.id,
        req.body
      );
      sendSuccess(res, task);
    } catch (error) {
      next(error);
    }
  },

  async move(req: Request, res: Response, next: NextFunction) {
    try {
      const user = requireAuthUser(req);
      const task = await taskService.moveTask(
        getParam(req, 'boardId'),
        getParam(req, 'taskId'),
        user.id,
        req.body
      );
      sendSuccess(res, task);
    } catch (error) {
      next(error);
    }
  },

  async remove(req: Request, res: Response, next: NextFunction) {
    try {
      const user = requireAuthUser(req);
      const result = await taskService.deleteTask(
        getParam(req, 'boardId'),
        getParam(req, 'taskId'),
        user.id
      );
      sendSuccess(res, result);
    } catch (error) {
      next(error);
    }
  },

  async addDependency(req: Request, res: Response, next: NextFunction) {
    try {
      const user = requireAuthUser(req);
      const task = await taskService.addDependency(
        getParam(req, 'boardId'),
        getParam(req, 'taskId'),
        req.body.blockerTaskId,
        user.id
      );
      sendSuccess(res, task, 201);
    } catch (error) {
      next(error);
    }
  },

  async removeDependency(req: Request, res: Response, next: NextFunction) {
    try {
      const user = requireAuthUser(req);
      const task = await taskService.removeDependency(
        getParam(req, 'boardId'),
        getParam(req, 'taskId'),
        getParam(req, 'blockerTaskId'),
        user.id
      );
      sendSuccess(res, task);
    } catch (error) {
      next(error);
    }
  },

  async createSubtask(req: Request, res: Response, next: NextFunction) {
    try {
      const user = requireAuthUser(req);
      const task = await taskService.createSubtask(
        getParam(req, 'boardId'),
        getParam(req, 'taskId'),
        user.id,
        req.body
      );
      sendSuccess(res, task, 201);
    } catch (error) {
      next(error);
    }
  },

  async updateSubtask(req: Request, res: Response, next: NextFunction) {
    try {
      const user = requireAuthUser(req);
      const task = await taskService.updateSubtask(
        getParam(req, 'boardId'),
        getParam(req, 'taskId'),
        getParam(req, 'subtaskId'),
        user.id,
        req.body
      );
      sendSuccess(res, task);
    } catch (error) {
      next(error);
    }
  },

  async deleteSubtask(req: Request, res: Response, next: NextFunction) {
    try {
      const user = requireAuthUser(req);
      const task = await taskService.deleteSubtask(
        getParam(req, 'boardId'),
        getParam(req, 'taskId'),
        getParam(req, 'subtaskId'),
        user.id
      );
      sendSuccess(res, task);
    } catch (error) {
      next(error);
    }
  },

  async addLabel(req: Request, res: Response, next: NextFunction) {
    try {
      const user = requireAuthUser(req);
      const task = await taskService.addLabel(
        getParam(req, 'boardId'),
        getParam(req, 'taskId'),
        req.body.labelId,
        user.id
      );
      sendSuccess(res, task, 201);
    } catch (error) {
      next(error);
    }
  },

  async removeLabel(req: Request, res: Response, next: NextFunction) {
    try {
      const user = requireAuthUser(req);
      const task = await taskService.removeLabel(
        getParam(req, 'boardId'),
        getParam(req, 'taskId'),
        getParam(req, 'labelId'),
        user.id
      );
      sendSuccess(res, task);
    } catch (error) {
      next(error);
    }
  },

  async getActivity(req: Request, res: Response, next: NextFunction) {
    try {
      const user = requireAuthUser(req);
      const data = await taskService.getActivity(
        getParam(req, 'boardId'),
        getParam(req, 'taskId'),
        user.id
      );
      sendSuccess(res, data);
    } catch (error) {
      next(error);
    }
  },

  async createComment(req: Request, res: Response, next: NextFunction) {
    try {
      const user = requireAuthUser(req);
      const comment = await taskService.createComment(
        getParam(req, 'boardId'),
        getParam(req, 'taskId'),
        user.id,
        req.body
      );
      sendSuccess(res, comment, 201);
    } catch (error) {
      next(error);
    }
  },

  async deleteComment(req: Request, res: Response, next: NextFunction) {
    try {
      const user = requireAuthUser(req);
      const result = await taskService.deleteComment(
        getParam(req, 'boardId'),
        getParam(req, 'taskId'),
        getParam(req, 'commentId'),
        user.id
      );
      sendSuccess(res, result);
    } catch (error) {
      next(error);
    }
  },
};
