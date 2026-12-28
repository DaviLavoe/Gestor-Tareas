import { apiRequest } from '../../../shared/api/httpClient';
import type { BoardDetail, BoardMember, BoardSummary, KanbanColumn } from '../types/board.types';

export const boardService = {
  list() {
    return apiRequest<BoardSummary[]>('/boards');
  },

  create(payload: { title: string; description?: string | null }) {
    return apiRequest<BoardDetail>('/boards', { method: 'POST', body: payload });
  },

  getById(boardId: string) {
    return apiRequest<BoardDetail>(`/boards/${boardId}`);
  },

  update(boardId: string, payload: { title?: string; description?: string | null }) {
    return apiRequest<BoardSummary>(`/boards/${boardId}`, { method: 'PATCH', body: payload });
  },

  remove(boardId: string) {
    return apiRequest<{ deleted: boolean; boardId: string }>(`/boards/${boardId}`, {
      method: 'DELETE',
    });
  },

  inviteMember(boardId: string, payload: { email: string; role: 'EDITOR' | 'VIEWER' }) {
    return apiRequest<BoardMember>(`/boards/${boardId}/members`, { method: 'POST', body: payload });
  },

  removeMember(boardId: string, memberUserId: string) {
    return apiRequest<{ removed: boolean; userId: string }>(
      `/boards/${boardId}/members/${memberUserId}`,
      { method: 'DELETE' }
    );
  },

  createColumn(boardId: string, payload: { title: string; wipLimit?: number | null }) {
    return apiRequest<KanbanColumn>(`/boards/${boardId}/columns`, {
      method: 'POST',
      body: payload,
    });
  },

  updateColumn(
    boardId: string,
    columnId: string,
    payload: { title?: string; wipLimit?: number | null }
  ) {
    return apiRequest<KanbanColumn>(`/boards/${boardId}/columns/${columnId}`, {
      method: 'PATCH',
      body: payload,
    });
  },

  deleteColumn(boardId: string, columnId: string) {
    return apiRequest<{ deleted: boolean; columnId: string }>(
      `/boards/${boardId}/columns/${columnId}`,
      { method: 'DELETE' }
    );
  },
};
