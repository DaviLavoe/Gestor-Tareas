import { Router } from 'express';
import { authMiddleware } from '../../middlewares/auth.middleware';
import { validate } from '../../middlewares/validate.middleware';
import { boardController } from './board.controller';
import {
  boardIdParamsSchema,
  createBoardLabelSchema,
  createBoardSchema,
  inviteMemberSchema,
  labelParamsSchema,
  memberParamsSchema,
  updateBoardSchema,
  updateMemberRoleSchema,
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
boardRouter.patch(
  '/:boardId/members/:memberUserId',
  validate({ params: memberParamsSchema, body: updateMemberRoleSchema }),
  boardController.updateMemberRole
);
boardRouter.delete(
  '/:boardId/members/:memberUserId',
  validate({ params: memberParamsSchema }),
  boardController.removeMember
);
boardRouter.post(
  '/:boardId/labels',
  validate({ params: boardIdParamsSchema, body: createBoardLabelSchema }),
  boardController.createLabel
);
boardRouter.delete(
  '/:boardId/labels/:labelId',
  validate({ params: labelParamsSchema }),
  boardController.deleteLabel
);
