import type { Socket } from 'socket.io';
import { boardRepository } from '../modules/boards/board.repository';
import { authRepository } from '../modules/auth/auth.repository';
import { verifyAccessToken } from '../utils/jwt';

export interface SocketUser {
  id: string;
  name: string;
  email: string;
  avatarColor: string;
}

export async function authenticateSocket(socket: Socket, next: (err?: Error) => void) {
  try {
    const rawToken =
      typeof socket.handshake.auth?.token === 'string'
        ? socket.handshake.auth.token
        : typeof socket.handshake.headers.authorization === 'string'
          ? socket.handshake.headers.authorization.replace(/^Bearer\s+/i, '')
          : '';

    if (!rawToken) {
      next(new Error('Authentication required'));
      return;
    }

    const payload = verifyAccessToken(rawToken);
    const user = await authRepository.findByIdSafe(payload.sub);
    if (!user) {
      next(new Error('User not found'));
      return;
    }

    socket.data.user = {
      id: user.id,
      name: user.name,
      email: user.email,
      avatarColor: user.avatarColor,
    } satisfies SocketUser;
    next();
  } catch {
    next(new Error('Invalid authentication token'));
  }
}

export async function canJoinBoardRoom(boardId: string, userId: string): Promise<boolean> {
  if (!boardId || typeof boardId !== 'string') return false;
  const role = await boardRepository.getUserRole(boardId, userId);
  return role !== null;
}
