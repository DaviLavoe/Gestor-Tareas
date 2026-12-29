import { useCallback, useEffect, useRef, useState } from 'react';
import { getSocket } from '../../../shared/api/socketClient';
import type { BoardDetail, BoardLabelItem, KanbanColumn, PresenceUser, TaskItem } from '../types/board.types';

export function useBoardRealtime(
  boardId: string | undefined,
  currentUserId: string | undefined,
  onSyncBoard: (updater: (prev: BoardDetail) => BoardDetail) => void,
  onReloadSilent: () => void,
  onRadarRefresh: () => void
) {
  const [onlineUsers, setOnlineUsers] = useState<PresenceUser[]>([]);
  const [editingMap, setEditingMap] = useState<Record<string, PresenceUser>>({});

  const syncBoardRef = useRef(onSyncBoard);
  const reloadRef = useRef(onReloadSilent);
  const radarRef = useRef(onRadarRefresh);

  useEffect(() => {
    syncBoardRef.current = onSyncBoard;
    reloadRef.current = onReloadSilent;
    radarRef.current = onRadarRefresh;
  }, [onSyncBoard, onReloadSilent, onRadarRefresh]);

  useEffect(() => {
    if (!boardId) {
      setOnlineUsers([]);
      setEditingMap({});
      return;
    }

    const socket = getSocket();
    if (!socket) return;

    let fallbackTimer: number | null = null;
    let usingFallback = false;

    const startFallbackPolling = () => {
      if (usingFallback) return;
      usingFallback = true;
      fallbackTimer = window.setInterval(() => {
        if (document.visibilityState === 'visible') {
          reloadRef.current();
          radarRef.current();
        }
      }, 5000);
    };

    const stopFallbackPolling = () => {
      usingFallback = false;
      if (fallbackTimer !== null) {
        window.clearInterval(fallbackTimer);
        fallbackTimer = null;
      }
    };

    const handleWindowFocus = () => {
      if (usingFallback) {
        reloadRef.current();
        radarRef.current();
      }
    };

    const joinRoom = () => {
      stopFallbackPolling();
      socket.emit('board:join', boardId);
    };

    const handleConnectError = () => startFallbackPolling();
    const handleDisconnect = () => startFallbackPolling();

    if (socket.connected) {
      joinRoom();
    }

    const handlePresence = (users: PresenceUser[]) => setOnlineUsers(users);

    const handleTaskCreated = (task: TaskItem) => {
      syncBoardRef.current((prev) =>
        prev.tasks.some((t) => t.id === task.id) ? prev : { ...prev, tasks: [...prev.tasks, task] }
      );
      radarRef.current();
    };

    const handleTaskUpdated = (task: TaskItem) => {
      syncBoardRef.current((prev) => ({
        ...prev,
        tasks: prev.tasks.map((t) => (t.id === task.id ? task : t)),
      }));
      radarRef.current();
    };

    const handleTaskMoved = () => {
      reloadRef.current();
      radarRef.current();
    };

    const handleTaskDeleted = (payload: { taskId: string }) => {
      syncBoardRef.current((prev) => ({
        ...prev,
        tasks: prev.tasks.filter((t) => t.id !== payload.taskId),
      }));
      radarRef.current();
    };

    const handleFocusChange = () => {
      reloadRef.current();
      radarRef.current();
    };

    const handleColumnChange = () => reloadRef.current();
    const handleColumnReordered = (columns: KanbanColumn[]) => {
      syncBoardRef.current((prev) => ({ ...prev, columns }));
    };

    const handleLabelCreated = (label: BoardLabelItem) => {
      syncBoardRef.current((prev) =>
        prev.labels.some((l) => l.id === label.id)
          ? prev
          : { ...prev, labels: [...prev.labels, label].sort((a, b) => a.name.localeCompare(b.name)) }
      );
    };

    const handleLabelDeleted = (payload: { labelId: string }) => {
      syncBoardRef.current((prev) => ({
        ...prev,
        labels: prev.labels.filter((l) => l.id !== payload.labelId),
        tasks: prev.tasks.map((t) => ({
          ...t,
          labels: t.labels.filter((tl) => tl.label.id !== payload.labelId),
        })),
      }));
    };

    const handleMemberChange = () => reloadRef.current();
    const handleTasksArchived = () => {
      reloadRef.current();
      radarRef.current();
    };

    const handleEditing = (payload: { taskId: string; user: PresenceUser; editing: boolean }) => {
      if (payload.user.id === currentUserId) return;
      setEditingMap((prev) => {
        const next = { ...prev };
        if (payload.editing) {
          next[payload.taskId] = payload.user;
        } else if (next[payload.taskId]?.id === payload.user.id) {
          delete next[payload.taskId];
        }
        return next;
      });
    };

    window.addEventListener('focus', handleWindowFocus);
    socket.on('connect', joinRoom);
    socket.on('connect_error', handleConnectError);
    socket.on('disconnect', handleDisconnect);
    socket.on('presence:updated', handlePresence);
    socket.on('task:created', handleTaskCreated);
    socket.on('task:updated', handleTaskUpdated);
    socket.on('task:moved', handleTaskMoved);
    socket.on('task:deleted', handleTaskDeleted);
    socket.on('focus:started', handleFocusChange);
    socket.on('focus:stopped', handleFocusChange);
    socket.on('column:created', handleColumnChange);
    socket.on('column:updated', handleColumnChange);
    socket.on('column:reordered', handleColumnReordered);
    socket.on('column:deleted', handleColumnChange);
    socket.on('label:created', handleLabelCreated);
    socket.on('label:deleted', handleLabelDeleted);
    socket.on('member:added', handleMemberChange);
    socket.on('member:updated', handleMemberChange);
    socket.on('member:removed', handleMemberChange);
    socket.on('board:tasks:archived', handleTasksArchived);
    socket.on('task:editing', handleEditing);

    return () => {
      stopFallbackPolling();
      window.removeEventListener('focus', handleWindowFocus);
      socket.emit('board:leave', boardId);
      socket.off('connect', joinRoom);
      socket.off('connect_error', handleConnectError);
      socket.off('disconnect', handleDisconnect);
      socket.off('presence:updated', handlePresence);
      socket.off('task:created', handleTaskCreated);
      socket.off('task:updated', handleTaskUpdated);
      socket.off('task:moved', handleTaskMoved);
      socket.off('task:deleted', handleTaskDeleted);
      socket.off('focus:started', handleFocusChange);
      socket.off('focus:stopped', handleFocusChange);
      socket.off('column:created', handleColumnChange);
      socket.off('column:updated', handleColumnChange);
      socket.off('column:reordered', handleColumnReordered);
      socket.off('column:deleted', handleColumnChange);
      socket.off('label:created', handleLabelCreated);
      socket.off('label:deleted', handleLabelDeleted);
      socket.off('member:added', handleMemberChange);
      socket.off('member:updated', handleMemberChange);
      socket.off('member:removed', handleMemberChange);
      socket.off('board:tasks:archived', handleTasksArchived);
      socket.off('task:editing', handleEditing);
    };
  }, [boardId, currentUserId]);

  const emitEditing = useCallback(
    (taskId: string, editing: boolean) => {
      if (!boardId) return;
      const socket = getSocket();
      socket?.emit(editing ? 'task:editing:start' : 'task:editing:stop', { boardId, taskId });
    },
    [boardId]
  );

  return { onlineUsers, editingMap, emitEditing };
}
