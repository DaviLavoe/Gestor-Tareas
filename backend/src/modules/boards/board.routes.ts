import { Router } from 'express';
import { authMiddleware } from '../../middlewares/auth.middleware';
import { validate } from '../../middlewares/validate.middleware';
import { boardController } from './board.controller';
import {
  boardIdParamsSchema,
  createBoardSchema,
  inviteMemberSchema,
  memberParamsSchema,
  updateBoardSchema,
} from './board.schema';

export const boardRouter = Router();

boardRouter.use(authMiddleware);

boardRouter.get('/', boardController.list);
boardRouter.post('/', validate({ body: createBoardSchema }), boardController.create);
boardRouter.get('/:boardId', validate({ params: boardIdParamsSchema }), boardController.getById);
boardRouter.patch(
  '/:boardId',
  validate({ params: boardIdParamsSchema, body: updateBoardSchema }),
  boardController.update
);
boardRouter.delete('/:boardId', validate({ params: boardIdParamsSchema }), boardController.remove);
boardRouter.post(
  '/:boardId/members',
  validate({ params: boardIdParamsSchema, body: inviteMemberSchema }),
  boardController.inviteMember
);
boardRouter.delete(
  '/:boardId/members/:memberUserId',
  validate({ params: memberParamsSchema }),
  boardController.removeMember
);
