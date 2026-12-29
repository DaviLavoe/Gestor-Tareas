import { apiRequest } from '../../../shared/api/httpClient';
import type { TaskCommentItem, TaskItem, TaskTransitionItem } from '../../boards/types/board.types';
import type { CreateTaskPayload, UpdateTaskPayload } from '../types/task.types';

export const taskService = {
  list(boardId: string, query?: Record<string, string | undefined>) {
    return apiRequest<TaskItem[]>(`/boards/${boardId}/tasks`, { query });
  },

  create(boardId: string, payload: CreateTaskPayload) {
    return apiRequest<TaskItem>(`/boards/${boardId}/tasks`, { method: 'POST', body: payload });
  },

  archiveCompleted(boardId: string) {
    return apiRequest<{ archivedCount: number }>(`/boards/${boardId}/tasks/archive-completed`, {
      method: 'POST',
    });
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

  createSubtask(boardId: string, taskId: string, title: string) {
    return apiRequest<TaskItem>(`/boards/${boardId}/tasks/${taskId}/subtasks`, {
      method: 'POST',
      body: { title },
    });
  },

  updateSubtask(
    boardId: string,
    taskId: string,
    subtaskId: string,
    payload: { title?: string; completed?: boolean }
  ) {
    return apiRequest<TaskItem>(`/boards/${boardId}/tasks/${taskId}/subtasks/${subtaskId}`, {
      method: 'PATCH',
      body: payload,
    });
  },

  deleteSubtask(boardId: string, taskId: string, subtaskId: string) {
    return apiRequest<TaskItem>(`/boards/${boardId}/tasks/${taskId}/subtasks/${subtaskId}`, {
      method: 'DELETE',
    });
  },

  addLabel(boardId: string, taskId: string, labelId: string) {
    return apiRequest<TaskItem>(`/boards/${boardId}/tasks/${taskId}/labels`, {
      method: 'POST',
      body: { labelId },
    });
  },

  removeLabel(boardId: string, taskId: string, labelId: string) {
    return apiRequest<TaskItem>(`/boards/${boardId}/tasks/${taskId}/labels/${labelId}`, {
      method: 'DELETE',
    });
  },

  getActivity(boardId: string, taskId: string) {
    return apiRequest<{ comments: TaskCommentItem[]; transitions: TaskTransitionItem[] }>(
      `/boards/${boardId}/tasks/${taskId}/activity`
    );
  },

  createComment(boardId: string, taskId: string, content: string) {
    return apiRequest<TaskCommentItem>(`/boards/${boardId}/tasks/${taskId}/comments`, {
      method: 'POST',
      body: { content },
    });
  },

  deleteComment(boardId: string, taskId: string, commentId: string) {
    return apiRequest<{ deleted: boolean; commentId: string }>(
      `/boards/${boardId}/tasks/${taskId}/comments/${commentId}`,
      { method: 'DELETE' }
    );
  },
};
