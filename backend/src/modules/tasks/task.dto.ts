import { SAFE_USER_SELECT } from '../auth/auth.dto';

export const TASK_DETAIL_SELECT = {
  id: true,
  boardId: true,
  columnId: true,
  title: true,
  description: true,
  priority: true,
  dueDate: true,
  position: true,
  assigneeId: true,
  isArchived: true,
  archivedAt: true,
  columnEnteredAt: true,
  totalFocusSeconds: true,
  createdAt: true,
  updatedAt: true,
  assignee: { select: SAFE_USER_SELECT },
  blockedBy: {
    select: {
      blockerTaskId: true,
      blockerTask: {
        select: { id: true, title: true, columnId: true },
      },
    },
  },
  blocking: {
    select: {
      taskId: true,
      task: { select: { id: true, title: true } },
    },
  },
  focusSessions: {
    where: { endedAt: null },
    select: {
      id: true,
      userId: true,
      startedAt: true,
      targetMinutes: true,
      user: { select: SAFE_USER_SELECT },
    },
  },
  subtasks: {
    orderBy: { position: 'asc' as const },
    select: {
      id: true,
      title: true,
      completed: true,
      position: true,
    },
  },
  labels: {
    select: {
      label: {
        select: { id: true, name: true, color: true },
      },
    },
  },
  _count: {
    select: { comments: true },
  },
} as const;
