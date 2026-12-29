import type { Server } from 'socket.io';

let ioInstance: Server | null = null;

export function registerSocketServer(io: Server): void {
  ioInstance = io;
}

export function getBoardRoomName(boardId: string): string {
  return `board:${boardId}`;
}

export function getUserRoomName(userId: string): string {
  return `user:${userId}`;
}

export function emitBoardEvent(boardId: string, event: string, payload: unknown): void {
  if (!ioInstance) return;
  ioInstance.to(getBoardRoomName(boardId)).emit(event, payload);
}

export function emitUserEvent(userId: string, event: string, payload: unknown): void {
  if (!ioInstance) return;
  ioInstance.to(getUserRoomName(userId)).emit(event, payload);
}
