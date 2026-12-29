import { apiRequest } from '../../../shared/api/httpClient';
import type { NotificationItem, NotificationsResponse } from '../types/notification.types';

export const notificationService = {
  list() {
    return apiRequest<NotificationsResponse>('/notifications');
  },

  markRead(notificationId: string) {
    return apiRequest<NotificationItem>(`/notifications/${notificationId}/read`, {
      method: 'PATCH',
    });
  },

  markAllRead() {
    return apiRequest<{ updatedCount: number }>('/notifications/read-all', {
      method: 'POST',
    });
  },
};
