import { Router } from 'express';
import { authMiddleware } from '../../middlewares/auth.middleware';
import { validate } from '../../middlewares/validate.middleware';
import { authController } from './auth.controller';
import {
  forgotPasswordSchema,
  googleLoginSchema,
  loginSchema,
  registerSchema,
  resetPasswordSchema,
  updatePasswordWithCodeSchema,
} from './auth.schema';

export const authRouter = Router();

authRouter.get('/providers', authController.providers);
authRouter.post('/register', validate({ body: registerSchema }), authController.register);
authRouter.post('/login', validate({ body: loginSchema }), authController.login);
authRouter.post('/google', validate({ body: googleLoginSchema }), authController.googleLogin);
authRouter.post(
  '/forgot-password',
  validate({ body: forgotPasswordSchema }),
  authController.forgotPassword
);
authRouter.post(
  '/reset-password',
  validate({ body: resetPasswordSchema }),
  authController.resetPassword
);
authRouter.post(
  '/password/request-code',
  authMiddleware,
  authController.requestPasswordUpdateCode
);
authRouter.post(
  '/password/update',
  authMiddleware,
  validate({ body: updatePasswordWithCodeSchema }),
  authController.updatePasswordWithCode
);
authRouter.get('/me', authMiddleware, authController.me);
