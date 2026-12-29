import { emitUserEvent } from '../../realtime/board.events';
import { Errors } from '../../utils/AppError';
import { notificationRepository } from './notification.repository';

export interface NotifyPayload {
  recipientId: string;
  actorId?: string;
  boardId?: string | null;
  taskId?: string | null;
  type:
    | 'BOARD_INVITE'
    | 'ROLE_CHANGED'
    | 'TASK_ASSIGNED'
    | 'DEPENDENCY_RESOLVED'
    | 'COMMENT_MENTION';
  title: string;
  message: string;
}

export const notificationService = {
  async notify(payload: NotifyPayload) {
    if (payload.actorId && payload.recipientId === payload.actorId) {
      return null;
    }
    const created = await notificationRepository.create({
      userId: payload.recipientId,
      boardId: payload.boardId ?? null,
      taskId: payload.taskId ?? null,
      type: payload.type,
      title: payload.title,
      message: payload.message,
    });
    emitUserEvent(payload.recipientId, 'notification:new', created);
    return created;
  },

  async list(userId: string) {
    const [items, unreadCount] = await Promise.all([
      notificationRepository.findByUser(userId, 30),
      notificationRepository.countUnread(userId),
    ]);
    return { items, unreadCount };
  },

  async markRead(notificationId: string, userId: string) {
    const existing = await notificationRepository.findByIdForUser(notificationId, userId);
    if (!existing) {
      throw Errors.notFound('Notificación no encontrada');
    }
    return notificationRepository.markAsRead(notificationId);
  },

  async markAllRead(userId: string) {
    const result = await notificationRepository.markAllAsRead(userId);
    return { updatedCount: result.count };
  },
};
