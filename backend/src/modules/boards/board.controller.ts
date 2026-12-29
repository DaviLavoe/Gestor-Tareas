import type { NextFunction, Request, Response } from 'express';
import { requireAuthUser } from '../../middlewares/auth.middleware';
import { getParam } from '../../middlewares/validate.middleware';
import { sendSuccess } from '../../utils/apiResponse';
import { boardService } from './board.service';

export const boardController = {
  async list(req: Request, res: Response, next: NextFunction) {
    try {
      const user = requireAuthUser(req);
      const boards = await boardService.listBoards(user.id);
      sendSuccess(res, boards);
    } catch (error) {
      next(error);
    }
  },

  async create(req: Request, res: Response, next: NextFunction) {
    try {
      const user = requireAuthUser(req);
      const board = await boardService.createBoard(user.id, req.body);
      sendSuccess(res, board, 201);
    } catch (error) {
      next(error);
    }
  },

  async getById(req: Request, res: Response, next: NextFunction) {
    try {
      const user = requireAuthUser(req);
      const board = await boardService.getBoard(getParam(req, 'boardId'), user.id);
      sendSuccess(res, board);
    } catch (error) {
      next(error);
    }
  },

  async update(req: Request, res: Response, next: NextFunction) {
    try {
      const user = requireAuthUser(req);
      const board = await boardService.updateBoard(getParam(req, 'boardId'), user.id, req.body);
      sendSuccess(res, board);
    } catch (error) {
      next(error);
    }
  },

  async remove(req: Request, res: Response, next: NextFunction) {
    try {
      const user = requireAuthUser(req);
      const result = await boardService.deleteBoard(getParam(req, 'boardId'), user.id);
      sendSuccess(res, result);
    } catch (error) {
      next(error);
    }
  },

  async inviteMember(req: Request, res: Response, next: NextFunction) {
    try {
      const user = requireAuthUser(req);
      const member = await boardService.inviteMember(getParam(req, 'boardId'), user.id, req.body);
      sendSuccess(res, member, 201);
    } catch (error) {
      next(error);
    }
  },

  async updateMemberRole(req: Request, res: Response, next: NextFunction) {
    try {
      const user = requireAuthUser(req);
      const member = await boardService.updateMemberRole(
        getParam(req, 'boardId'),
        user.id,
        getParam(req, 'memberUserId'),
        req.body
      );
      sendSuccess(res, member);
    } catch (error) {
      next(error);
    }
  },

  async removeMember(req: Request, res: Response, next: NextFunction) {
    try {
      const user = requireAuthUser(req);
      const result = await boardService.removeMember(
        getParam(req, 'boardId'),
        user.id,
        getParam(req, 'memberUserId')
      );
      sendSuccess(res, result);
    } catch (error) {
      next(error);
    }
  },

  async createLabel(req: Request, res: Response, next: NextFunction) {
    try {
      const user = requireAuthUser(req);
      const label = await boardService.createLabel(getParam(req, 'boardId'), user.id, req.body);
      sendSuccess(res, label, 201);
    } catch (error) {
      next(error);
    }
  },

  async deleteLabel(req: Request, res: Response, next: NextFunction) {
    try {
      const user = requireAuthUser(req);
      const result = await boardService.deleteLabel(
        getParam(req, 'boardId'),
        getParam(req, 'labelId'),
        user.id
      );
      sendSuccess(res, result);
    } catch (error) {
      next(error);
    }
  },
};
