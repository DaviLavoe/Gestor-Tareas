import type { PublicUser } from '../../auth/types/auth.types';
import type { TaskPriority } from '../../boards/types/board.types';

export interface FocusSessionDTO {
  id: string;
  taskId: string;
  userId: string;
  startedAt: string;
  endedAt: string | null;
  durationSeconds: number;
  targetMinutes: number;
  user: PublicUser;
}

export interface BoardRadarData {
  summary: {
    wipAlertCount: number;
    agingCount: number;
    overdueCount: number;
    blockedCount: number;
    activeFocusCount: number;
    totalFocusSeconds: number;
  };
  wipAlerts: Array<{
    columnId: string;
    title: string;
    currentCount: number;
    wipLimit: number;
  }>;
  agingTasks: Array<{
    taskId: string;
    title: string;
    columnTitle: string;
    hoursInColumn: number;
    assignee: PublicUser | null;
  }>;
  overdueTasks: Array<{
    taskId: string;
    title: string;
    dueDate: string;
    priority: TaskPriority;
    columnTitle: string;
    assignee: PublicUser | null;
  }>;
  blockedTasks: Array<{
    taskId: string;
    title: string;
    blockers: Array<{ id: string; title: string }>;
  }>;
  activeFocus: Array<{
    sessionId: string;
    taskId: string;
    taskTitle: string;
    startedAt: string;
    targetMinutes: number;
    user: PublicUser;
  }>;
  recentTransitions: Array<{
    id: string;
    createdAt: string;
    task: { id: string; title: string };
    fromColumn: { id: string; title: string } | null;
    toColumn: { id: string; title: string };
    movedBy: PublicUser;
  }>;
  analytics: {
    totalActiveTasks: number;
    completedTasks: number;
    archivedTasks: number;
    completionRate: number;
    avgHoursInStage: number;
    tasksByColumn: Array<{
      columnId: string;
      title: string;
      count: number;
      wipLimit: number | null;
    }>;
    tasksByPriority: Record<TaskPriority, number>;
    focusLeaderboard: Array<{
      user: PublicUser;
      totalSeconds: number;
      sessionsCount: number;
    }>;
  };
}
