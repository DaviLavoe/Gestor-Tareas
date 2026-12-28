import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import { corsOptions } from './config/cors';
import { errorMiddleware } from './middlewares/error.middleware';
import { notFoundMiddleware } from './middlewares/notFound.middleware';
import { authRouter } from './modules/auth/auth.routes';
import { boardRouter } from './modules/boards/board.routes';
import { columnRouter } from './modules/columns/column.routes';
import { focusRouter } from './modules/focus/focus.routes';
import { taskRouter } from './modules/tasks/task.routes';
import { sendSuccess } from './utils/apiResponse';

export const app = express();

app.use(helmet());
app.use(cors(corsOptions));
app.use(express.json({ limit: '1mb' }));

app.get('/api/health', (_req, res) => {
  sendSuccess(res, { status: 'ok', service: 'kinetik-kanban-api', timestamp: new Date().toISOString() });
});

app.use('/api/auth', authRouter);
app.use('/api/boards', boardRouter);
app.use('/api/boards/:boardId/columns', columnRouter);
app.use('/api/boards/:boardId/tasks', taskRouter);
app.use('/api/boards/:boardId', focusRouter);

app.use(notFoundMiddleware);
app.use(errorMiddleware);
