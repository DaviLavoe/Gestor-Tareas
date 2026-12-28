import type { Request, Response } from 'express';
import type { ApiErrorPayload } from '../utils/apiResponse';

export function notFoundMiddleware(req: Request, res: Response): void {
  const payload: ApiErrorPayload = {
    success: false,
    error: {
      code: 'ROUTE_NOT_FOUND',
      message: `Route ${req.method} ${req.originalUrl} not found`,
    },
  };
  res.status(404).json(payload);
}
