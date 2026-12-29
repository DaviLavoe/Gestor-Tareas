import type { NextFunction, Request, Response } from 'express';
import { requireAuthUser } from '../../middlewares/auth.middleware';
import { getParam } from '../../middlewares/validate.middleware';
import { sendSuccess } from '../../utils/apiResponse';
import { notificationService } from './notification.service';

export const notificationController = {
  async list(req: Request, res: Response, next: NextFunction) {
    try {
      const user = requireAuthUser(req);
      const data = await notificationService.list(user.id);
      sendSuccess(res, data);
    } catch (error) {
      next(error);
    }
  },

  async markRead(req: Request, res: Response, next: NextFunction) {
    try {
      const user = requireAuthUser(req);
      const item = await notificationService.markRead(getParam(req, 'notificationId'), user.id);
      sendSuccess(res, item);
    } catch (error) {
      next(error);
    }
  },

  async markAllRead(req: Request, res: Response, next: NextFunction) {
    try {
      const user = requireAuthUser(req);
      const result = await notificationService.markAllRead(user.id);
      sendSuccess(res, result);
    } catch (error) {
      next(error);
    }
  },
};
