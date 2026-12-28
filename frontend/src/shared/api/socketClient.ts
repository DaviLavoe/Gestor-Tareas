import { io, type Socket } from 'socket.io-client';
import { getStoredToken } from './httpClient';

let socket: Socket | null = null;
let socketToken: string | null = null;

const SOCKET_URL = (import.meta.env.VITE_SOCKET_URL ?? '').replace(/\/+$/, '') || undefined;

export function getSocket(): Socket | null {
  const token = getStoredToken();
  if (!token) {
    disconnectSocket();
    return null;
  }

  if (socket && socketToken === token) {
    return socket;
  }

  disconnectSocket();
  socketToken = token;
  socket = io(SOCKET_URL ?? window.location.origin, {
    auth: { token },
    transports: ['websocket', 'polling'],
    reconnectionAttempts: 2,
    reconnectionDelay: 1500,
    timeout: 4000,
  });
  return socket;
}

export function disconnectSocket(): void {
  if (socket) {
    socket.disconnect();
    socket = null;
    socketToken = null;
  }
}
