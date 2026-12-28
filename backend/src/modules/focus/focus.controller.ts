import type { NextFunction, Request, Response } from 'express';
import { requireAuthUser } from '../../middlewares/auth.middleware';
import { getParam } from '../../middlewares/validate.middleware';
import { sendSuccess } from '../../utils/apiResponse';
import { focusService } from './focus.service';

export const focusController = {
  async start(req: Request, res: Response, next: NextFunction) {
    try {
      const user = requireAuthUser(req);
      const session = await focusService.startFocus(
        getParam(req, 'boardId'),
        getParam(req, 'taskId'),
        user.id,
        req.body
      );
      sendSuccess(res, session, 201);
    } catch (error) {
      next(error);
    }
  },

  async stop(req: Request, res: Response, next: NextFunction) {
    try {
      const user = requireAuthUser(req);
      const result = await focusService.stopFocus(
        getParam(req, 'boardId'),
        getParam(req, 'taskId'),
        user.id
      );
      sendSuccess(res, result);
    } catch (error) {
      next(error);
    }
  },

  async radar(req: Request, res: Response, next: NextFunction) {
    try {
      const user = requireAuthUser(req);
      const radar = await focusService.getBoardRadar(getParam(req, 'boardId'), user.id);
      sendSuccess(res, radar);
    } catch (error) {
      next(error);
    }
  },
};
