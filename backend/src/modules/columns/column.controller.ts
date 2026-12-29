import type { NextFunction, Request, Response } from 'express';
import { requireAuthUser } from '../../middlewares/auth.middleware';
import { getParam } from '../../middlewares/validate.middleware';
import { sendSuccess } from '../../utils/apiResponse';
import { columnService } from './column.service';

export const columnController = {
  async create(req: Request, res: Response, next: NextFunction) {
    try {
      const user = requireAuthUser(req);
      const column = await columnService.createColumn(getParam(req, 'boardId'), user.id, req.body);
      sendSuccess(res, column, 201);
    } catch (error) {
      next(error);
    }
  },

  async reorder(req: Request, res: Response, next: NextFunction) {
    try {
      const user = requireAuthUser(req);
      const columns = await columnService.reorderColumns(
        getParam(req, 'boardId'),
        user.id,
        req.body.columnIds
      );
      sendSuccess(res, columns);
    } catch (error) {
      next(error);
    }
  },

  async update(req: Request, res: Response, next: NextFunction) {
    try {
      const user = requireAuthUser(req);
      const column = await columnService.updateColumn(
        getParam(req, 'boardId'),
        getParam(req, 'columnId'),
        user.id,
        req.body
      );
      sendSuccess(res, column);
    } catch (error) {
      next(error);
    }
  },

  async remove(req: Request, res: Response, next: NextFunction) {
    try {
      const user = requireAuthUser(req);
      const result = await columnService.deleteColumn(
        getParam(req, 'boardId'),
        getParam(req, 'columnId'),
        user.id
      );
      sendSuccess(res, result);
    } catch (error) {
      next(error);
    }
  },
};
