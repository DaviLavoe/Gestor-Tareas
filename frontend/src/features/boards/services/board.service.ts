import { apiRequest } from '../../../shared/api/httpClient';
import type {
  BoardDetail,
  BoardLabelItem,
  BoardMember,
  BoardSummary,
  BoardTemplate,
  KanbanColumn,
} from '../types/board.types';

export const boardService = {
  list() {
    return apiRequest<BoardSummary[]>('/boards');
  },

  create(payload: { title: string; description?: string | null; template?: BoardTemplate }) {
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

  updateMemberRole(boardId: string, memberUserId: string, role: 'EDITOR' | 'VIEWER') {
    return apiRequest<BoardMember>(`/boards/${boardId}/members/${memberUserId}`, {
      method: 'PATCH',
      body: { role },
    });
  },

  removeMember(boardId: string, memberUserId: string) {
    return apiRequest<{ removed: boolean; userId: string }>(
      `/boards/${boardId}/members/${memberUserId}`,
      { method: 'DELETE' }
    );
  },

  createLabel(boardId: string, payload: { name: string; color: string }) {
    return apiRequest<BoardLabelItem>(`/boards/${boardId}/labels`, {
      method: 'POST',
      body: payload,
    });
  },

  deleteLabel(boardId: string, labelId: string) {
    return apiRequest<{ deleted: boolean; labelId: string }>(
      `/boards/${boardId}/labels/${labelId}`,
      { method: 'DELETE' }
    );
  },

  createColumn(boardId: string, payload: { title: string; wipLimit?: number | null }) {
    return apiRequest<KanbanColumn>(`/boards/${boardId}/columns`, {
      method: 'POST',
      body: payload,
    });
  },

  reorderColumns(boardId: string, columnIds: string[]) {
    return apiRequest<KanbanColumn[]>(`/boards/${boardId}/columns/reorder`, {
      method: 'PATCH',
      body: { columnIds },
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
