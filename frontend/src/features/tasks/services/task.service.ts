import { apiRequest } from '../../../shared/api/httpClient';
import type { TaskItem } from '../../boards/types/board.types';
import type { CreateTaskPayload, UpdateTaskPayload } from '../types/task.types';

export const taskService = {
  list(boardId: string, query?: Record<string, string | undefined>) {
    return apiRequest<TaskItem[]>(`/boards/${boardId}/tasks`, { query });
  },

  create(boardId: string, payload: CreateTaskPayload) {
    return apiRequest<TaskItem>(`/boards/${boardId}/tasks`, { method: 'POST', body: payload });
  },

  update(boardId: string, taskId: string, payload: UpdateTaskPayload) {
    return apiRequest<TaskItem>(`/boards/${boardId}/tasks/${taskId}`, {
      method: 'PATCH',
      body: payload,
    });
  },

  move(boardId: string, taskId: string, targetColumnId: string, targetPosition: number) {
    return apiRequest<TaskItem>(`/boards/${boardId}/tasks/${taskId}/move`, {
      method: 'PATCH',
      body: { targetColumnId, targetPosition },
    });
  },

  remove(boardId: string, taskId: string) {
    return apiRequest<{ deleted: boolean; taskId: string }>(`/boards/${boardId}/tasks/${taskId}`, {
      method: 'DELETE',
    });
  },

  addDependency(boardId: string, taskId: string, blockerTaskId: string) {
    return apiRequest<TaskItem>(`/boards/${boardId}/tasks/${taskId}/dependencies`, {
      method: 'POST',
      body: { blockerTaskId },
    });
  },

  removeDependency(boardId: string, taskId: string, blockerTaskId: string) {
    return apiRequest<TaskItem>(
      `/boards/${boardId}/tasks/${taskId}/dependencies/${blockerTaskId}`,
      { method: 'DELETE' }
    );
  },
};
