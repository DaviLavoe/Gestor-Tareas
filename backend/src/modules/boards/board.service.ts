import type { BoardRole } from '@prisma/client';
import { Errors } from '../../utils/AppError';
import { authRepository } from '../auth/auth.repository';
import { emitBoardEvent } from '../../realtime/board.events';
import { boardRepository } from './board.repository';
import type { BoardSummaryDTO } from './board.dto';
import type { CreateBoardInput, InviteMemberInput, UpdateBoardInput } from './board.schema';

export async function assertBoardAccess(boardId: string, userId: string): Promise<BoardRole> {
  const role = await boardRepository.getUserRole(boardId, userId);
  if (!role) {
    throw Errors.forbidden('No tienes acceso a este tablero');
  }
  return role;
}

export async function assertBoardEditor(boardId: string, userId: string): Promise<BoardRole> {
  const role = await assertBoardAccess(boardId, userId);
  if (role === 'VIEWER') {
    throw Errors.forbidden('Tu rol de lector no permite editar este tablero');
  }
  return role;
}

export async function assertBoardOwner(boardId: string, userId: string): Promise<void> {
  const role = await assertBoardAccess(boardId, userId);
  if (role !== 'OWNER') {
    throw Errors.forbidden('Solo el propietario del tablero puede realizar esta acción');
  }
}

export const boardService = {
  async listBoards(userId: string): Promise<BoardSummaryDTO[]> {
    const boards = await boardRepository.findAllForUser(userId);
    return boards.map((b) => {
      const membership = b.members.find((m) => m.userId === userId);
      const myRole: BoardRole = b.ownerId === userId ? 'OWNER' : membership?.role ?? 'VIEWER';
      return {
        id: b.id,
        title: b.title,
        description: b.description,
        ownerId: b.ownerId,
        myRole,
        memberCount: b._count.members,
        taskCount: b._count.tasks,
        columnCount: b._count.columns,
        createdAt: b.createdAt,
        updatedAt: b.updatedAt,
      };
    });
  },

  async createBoard(userId: string, input: CreateBoardInput) {
    const board = await boardRepository.createWithDefaults({
      title: input.title,
      description: input.description,
      ownerId: userId,
    });
    return { ...board, myRole: 'OWNER' as BoardRole };
  },

  async getBoard(boardId: string, userId: string) {
    const myRole = await assertBoardAccess(boardId, userId);
    const board = await boardRepository.findByIdWithDetails(boardId, userId);
    if (!board) {
      throw Errors.notFound('Tablero no encontrado');
    }
    return {
      ...board,
      myRole,
      members: board.members.map((m) => ({
        id: m.id,
        userId: m.userId,
        role: m.role,
        joinedAt: m.createdAt,
        user: m.user,
      })),
    };
  },

  async updateBoard(boardId: string, userId: string, input: UpdateBoardInput) {
    await assertBoardEditor(boardId, userId);
    const updated = await boardRepository.update(boardId, input);
    emitBoardEvent(boardId, 'board:updated', updated);
    return updated;
  },

  async deleteBoard(boardId: string, userId: string) {
    await assertBoardOwner(boardId, userId);
    await boardRepository.delete(boardId);
    emitBoardEvent(boardId, 'board:deleted', { boardId });
    return { deleted: true, boardId };
  },

  async inviteMember(boardId: string, ownerId: string, input: InviteMemberInput) {
    await assertBoardOwner(boardId, ownerId);
    const invitee = await authRepository.findByEmailSafe(input.email);
    if (!invitee) {
      throw Errors.notFound('No existe un usuario registrado con ese correo');
    }
    const existing = await boardRepository.findMember(boardId, invitee.id);
    if (existing) {
      throw Errors.conflict('Este usuario ya es miembro del tablero');
    }
    const member = await boardRepository.addMember(boardId, invitee.id, input.role);
    const dto = {
      id: member.id,
      userId: member.userId,
      role: member.role,
      joinedAt: member.createdAt,
      user: member.user,
    };
    emitBoardEvent(boardId, 'member:added', dto);
    return dto;
  },

  async removeMember(boardId: string, ownerId: string, memberUserId: string) {
    await assertBoardOwner(boardId, ownerId);
    if (memberUserId === ownerId) {
      throw Errors.badRequest('No puedes eliminar al propietario del tablero');
    }
    await boardRepository.removeMember(boardId, memberUserId);
    emitBoardEvent(boardId, 'member:removed', { userId: memberUserId });
    return { removed: true, userId: memberUserId };
  },
};
