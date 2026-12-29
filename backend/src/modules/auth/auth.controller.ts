import type { NextFunction, Request, Response } from 'express';
import { requireAuthUser } from '../../middlewares/auth.middleware';
import { sendSuccess } from '../../utils/apiResponse';
import { authService } from './auth.service';

export const authController = {
  providers(_req: Request, res: Response) {
    sendSuccess(res, authService.getProviders());
  },

  async register(req: Request, res: Response, next: NextFunction) {
    try {
      const result = await authService.register(req.body);
      sendSuccess(res, result, 201);
    } catch (error) {
      next(error);
    }
  },

  async login(req: Request, res: Response, next: NextFunction) {
    try {
      const result = await authService.login(req.body);
      sendSuccess(res, result);
    } catch (error) {
      next(error);
    }
  },

  async googleLogin(req: Request, res: Response, next: NextFunction) {
    try {
      const result = await authService.loginWithGoogle(req.body);
      sendSuccess(res, result);
    } catch (error) {
      next(error);
    }
  },

  async forgotPassword(req: Request, res: Response, next: NextFunction) {
    try {
      const result = await authService.forgotPassword(req.body.email);
      sendSuccess(res, result);
    } catch (error) {
      next(error);
    }
  },

  async resetPassword(req: Request, res: Response, next: NextFunction) {
    try {
      const result = await authService.resetPassword(req.body);
      sendSuccess(res, result);
    } catch (error) {
      next(error);
    }
  },

  async requestPasswordUpdateCode(req: Request, res: Response, next: NextFunction) {
    try {
      const user = requireAuthUser(req);
      const result = await authService.requestPasswordUpdateCode(user.id);
      sendSuccess(res, result);
    } catch (error) {
      next(error);
    }
  },

  async updatePasswordWithCode(req: Request, res: Response, next: NextFunction) {
    try {
      const user = requireAuthUser(req);
      const result = await authService.updatePasswordWithCode(user.id, req.body);
      sendSuccess(res, result);
    } catch (error) {
      next(error);
    }
  },

  async me(req: Request, res: Response, next: NextFunction) {
    try {
      const user = requireAuthUser(req);
      const profile = await authService.getProfile(user.id);
      sendSuccess(res, profile);
    } catch (error) {
      next(error);
    }
  },
};
