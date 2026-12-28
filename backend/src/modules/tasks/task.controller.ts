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
      const result = await taskService.deleteTask(getParam(req, 'boardId'), getParam(req, 'taskId'), user.id);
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
};
