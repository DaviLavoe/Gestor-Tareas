export interface NotificationItem {
  id: string;
  userId: string;
  boardId: string | null;
  taskId: string | null;
  type: string;
  title: string;
  message: string;
  read: boolean;
  createdAt: string;
}

export interface NotificationsResponse {
  items: NotificationItem[];
  unreadCount: number;
}
