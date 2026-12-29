import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import { corsOptions } from './config/cors';
import { prisma, withDbRetry } from './config/prisma';
import { errorMiddleware } from './middlewares/error.middleware';
import { notFoundMiddleware } from './middlewares/notFound.middleware';
import { authRouter } from './modules/auth/auth.routes';
import { boardRouter } from './modules/boards/board.routes';
import { columnRouter } from './modules/columns/column.routes';
import { focusRouter } from './modules/focus/focus.routes';
import { notificationRouter } from './modules/notifications/notification.routes';
import { taskRouter } from './modules/tasks/task.routes';
import { sendSuccess } from './utils/apiResponse';

export const app = express();

app.use(
  helmet({
    crossOriginOpenerPolicy: { policy: 'same-origin-allow-popups' },
  })
);
app.use(cors(corsOptions));
app.use(express.json({ limit: '1mb' }));

app.get('/api/health', async (req, res, next) => {
  try {
    const checkDb = req.query.db === '1' || req.query.db === 'true';
    if (checkDb) {
      const startedAt = Date.now();
      await withDbRetry(() => prisma.$queryRaw`SELECT 1`);
      sendSuccess(res, {
        status: 'ok',
        service: 'kinetik-kanban-api',
        database: 'connected',
        latencyMs: Date.now() - startedAt,
        timestamp: new Date().toISOString(),
      });
      return;
    }
    sendSuccess(res, {
      status: 'ok',
      service: 'kinetik-kanban-api',
      timestamp: new Date().toISOString(),
    });
  } catch (error) {
    next(error);
  }
});

app.use('/api/auth', authRouter);
app.use('/api/notifications', notificationRouter);
app.use('/api/boards', boardRouter);
app.use('/api/boards/:boardId/columns', columnRouter);
app.use('/api/boards/:boardId/tasks', taskRouter);
app.use('/api/boards/:boardId', focusRouter);

app.use(notFoundMiddleware);
app.use(errorMiddleware);

export default app;
