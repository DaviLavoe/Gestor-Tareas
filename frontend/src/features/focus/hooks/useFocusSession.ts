import { useCallback, useEffect, useState } from 'react';
import { ApiClientError } from '../../../shared/types/api.types';
import { toast } from '../../../shared/hooks/toast.store';
import type { BoardDetail, TaskItem } from '../../boards/types/board.types';
import { focusService } from '../services/focus.service';
import type { BoardRadarData } from '../types/focus.types';

export function useFocusSession(
  board: BoardDetail | null,
  currentUserId: string | undefined,
  onBoardRefresh: () => void,
  onSyncTasks?: (updater: (prev: TaskItem[]) => TaskItem[]) => void
) {
  const [radar, setRadar] = useState<BoardRadarData | null>(null);
  const [radarLoading, setRadarLoading] = useState(false);
  const [radarOpen, setRadarOpen] = useState(false);
  const [tick, setTick] = useState(0);

  const activeTask: TaskItem | null =
    board && currentUserId
      ? board.tasks.find((t) => t.focusSessions.some((s) => s.userId === currentUserId)) ?? null
      : null;

  const activeSession =
    activeTask && currentUserId
      ? activeTask.focusSessions.find((s) => s.userId === currentUserId) ?? null
      : null;

  useEffect(() => {
    if (!activeSession) return;
    const interval = window.setInterval(() => setTick((t) => t + 1), 1000);
    return () => window.clearInterval(interval);
  }, [activeSession?.id]);

  const elapsedSeconds = activeSession
    ? Math.max(0, Math.floor((Date.now() - new Date(activeSession.startedAt).getTime()) / 1000))
    : 0;
  void tick;

  const fetchRadar = useCallback(async () => {
    if (!board?.id) return;
    setRadarLoading(true);
    try {
      const data = await focusService.getRadar(board.id);
      setRadar(data);
    } catch (err) {
      if (err instanceof ApiClientError) {
        toast.error(err.message);
      }
    } finally {
      setRadarLoading(false);
    }
  }, [board?.id]);

  useEffect(() => {
    if (board?.id) {
      void fetchRadar();
    } else {
      setRadar(null);
    }
  }, [board?.id, fetchRadar]);

  const startFocus = async (taskId: string, targetMinutes = 25) => {
    if (!board) return;
    try {
      const session = await focusService.start(board.id, taskId, targetMinutes);
      onSyncTasks?.((prev) =>
        prev.map((t) => {
          const withoutMine = t.focusSessions.filter((s) => s.userId !== session.userId);
          if (t.id === taskId) {
            return {
              ...t,
              focusSessions: [
                ...withoutMine,
                {
                  id: session.id,
                  userId: session.userId,
                  startedAt: session.startedAt,
                  targetMinutes: session.targetMinutes,
                  user: session.user,
                },
              ],
            };
          }
          return { ...t, focusSessions: withoutMine };
        })
      );
      toast.success('Live Focus Capsule iniciada');
      onBoardRefresh();
      void fetchRadar();
    } catch (err) {
      toast.error(err instanceof ApiClientError ? err.message : 'Error al iniciar enfoque');
    }
  };

  const stopFocus = async (taskId: string) => {
    if (!board) return;
    try {
      const res = await focusService.stop(board.id, taskId);
      onSyncTasks?.((prev) =>
        prev.map((t) =>
          t.id === taskId
            ? {
                ...t,
                totalFocusSeconds: res.totalFocusSeconds,
                focusSessions: t.focusSessions.filter((s) => s.userId !== res.session.userId),
              }
            : t
        )
      );
      toast.success('Sesión de enfoque guardada');
      onBoardRefresh();
      void fetchRadar();
    } catch (err) {
      toast.error(err instanceof ApiClientError ? err.message : 'Error al detener enfoque');
    }
  };

  const openRadar = () => {
    setRadarOpen(true);
    void fetchRadar();
  };

  const alertCount = radar
    ? radar.summary.wipAlertCount + radar.summary.agingCount + radar.summary.overdueCount + radar.summary.blockedCount
    : 0;

  return {
    activeTask,
    activeSession,
    elapsedSeconds,
    radar,
    radarLoading,
    radarOpen,
    setRadarOpen,
    openRadar,
    fetchRadar,
    startFocus,
    stopFocus,
    alertCount,
  };
}
