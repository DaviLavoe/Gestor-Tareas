import { apiRequest } from '../../../shared/api/httpClient';
import type { BoardRadarData, FocusSessionDTO } from '../types/focus.types';

export const focusService = {
  start(boardId: string, taskId: string, targetMinutes = 25) {
    return apiRequest<FocusSessionDTO>(`/boards/${boardId}/tasks/${taskId}/focus/start`, {
      method: 'POST',
      body: { targetMinutes },
    });
  },

  stop(boardId: string, taskId: string) {
    return apiRequest<{ session: FocusSessionDTO; totalFocusSeconds: number }>(
      `/boards/${boardId}/tasks/${taskId}/focus/stop`,
      { method: 'POST' }
    );
  },

  getRadar(boardId: string) {
    return apiRequest<BoardRadarData>(`/boards/${boardId}/radar`);
  },
};
