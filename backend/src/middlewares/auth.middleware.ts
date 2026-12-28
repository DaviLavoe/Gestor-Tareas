import type { NextFunction, Request, Response } from 'express';
import { Errors } from '../utils/AppError';
import { verifyAccessToken } from '../utils/jwt';

export interface AuthenticatedUser {
  id: string;
  email: string;
  name: string;
}

declare global {
  namespace Express {
    interface Request {
      user?: AuthenticatedUser;
    }
  }
}

export function authMiddleware(req: Request, _res: Response, next: NextFunction): void {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    next(Errors.unauthorized('Missing or invalid authorization header'));
    return;
  }

  const token = authHeader.slice(7).trim();
  if (!token) {
    next(Errors.unauthorized('Missing access token'));
    return;
  }

  try {
    const payload = verifyAccessToken(token);
    req.user = {
      id: payload.sub,
      email: payload.email,
      name: payload.name,
    };
    next();
  } catch {
    next(Errors.unauthorized('Invalid or expired token'));
  }
}

export function requireAuthUser(req: Request): AuthenticatedUser {
  if (!req.user) {
    throw Errors.unauthorized();
  }
  return req.user;
}
