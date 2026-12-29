import type { Server as HttpServer } from 'http';
import { Server } from 'socket.io';
import { getAllowedOrigins } from '../config/cors';
import { getBoardRoomName, getUserRoomName, registerSocketServer } from './board.events';
import { authenticateSocket, canJoinBoardRoom, type SocketUser } from './socket.auth';

const boardPresence = new Map<string, Map<string, SocketUser>>();

function getUniquePresenceList(boardId: string): SocketUser[] {
  const roomMap = boardPresence.get(boardId);
  if (!roomMap) return [];
  const byUser = new Map<string, SocketUser>();
  for (const user of roomMap.values()) {
    byUser.set(user.id, user);
  }
  return Array.from(byUser.values());
}

export function createSocketServer(httpServer: HttpServer): Server {
  const io = new Server(httpServer, {
    cors: {
      origin: getAllowedOrigins(),
      credentials: true,
    },
  });

  registerSocketServer(io);
  io.use(authenticateSocket);

  io.on('connection', (socket) => {
    const user = socket.data.user as SocketUser;
    socket.join(getUserRoomName(user.id));
    const joinedBoards = new Set<string>();

    const leaveBoard = (boardId: string) => {
      if (!joinedBoards.has(boardId)) return;
      joinedBoards.delete(boardId);
      socket.leave(getBoardRoomName(boardId));
      const roomMap = boardPresence.get(boardId);
      if (roomMap) {
        roomMap.delete(socket.id);
        if (roomMap.size === 0) boardPresence.delete(boardId);
      }
      io.to(getBoardRoomName(boardId)).emit('presence:updated', getUniquePresenceList(boardId));
    };

    socket.on('board:join', async (boardId: string, ack?: (res: { ok: boolean }) => void) => {
      const allowed = await canJoinBoardRoom(boardId, user.id);
      if (!allowed) {
        ack?.({ ok: false });
        return;
      }
      joinedBoards.add(boardId);
      socket.join(getBoardRoomName(boardId));
      const roomMap = boardPresence.get(boardId) ?? new Map<string, SocketUser>();
      roomMap.set(socket.id, user);
      boardPresence.set(boardId, roomMap);
      io.to(getBoardRoomName(boardId)).emit('presence:updated', getUniquePresenceList(boardId));
      ack?.({ ok: true });
    });

    socket.on('board:leave', (boardId: string) => {
      leaveBoard(boardId);
    });

    socket.on('task:editing:start', (payload: { boardId: string; taskId: string }) => {
      if (!joinedBoards.has(payload.boardId)) return;
      socket.to(getBoardRoomName(payload.boardId)).emit('task:editing', {
        taskId: payload.taskId,
        user,
        editing: true,
      });
    });

    socket.on('task:editing:stop', (payload: { boardId: string; taskId: string }) => {
      if (!joinedBoards.has(payload.boardId)) return;
      socket.to(getBoardRoomName(payload.boardId)).emit('task:editing', {
        taskId: payload.taskId,
        user,
        editing: false,
      });
    });

    socket.on('disconnect', () => {
      for (const boardId of Array.from(joinedBoards)) {
        leaveBoard(boardId);
      }
    });
  });

  return io;
}
