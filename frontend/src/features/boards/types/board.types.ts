import type { PublicUser } from '../../auth/types/auth.types';

export type BoardRole = 'OWNER' | 'EDITOR' | 'VIEWER';
export type TaskPriority = 'LOW' | 'MEDIUM' | 'HIGH' | 'URGENT';
export type BoardTemplate = 'KANBAN' | 'SCRUM' | 'STUDY' | 'ROADMAP';
export type BoardViewMode = 'kanban' | 'calendar' | 'table';

export interface BoardSummary {
  id: string;
  title: string;
  description: string | null;
  ownerId: string;
  myRole: BoardRole;
  memberCount: number;
  taskCount: number;
  columnCount: number;
  createdAt: string;
  updatedAt: string;
}

export interface BoardMember {
  id: string;
  userId: string;
  role: BoardRole;
  joinedAt: string;
  user: PublicUser;
}

export interface BoardLabelItem {
  id: string;
  boardId?: string;
  name: string;
  color: string;
}

export interface SubtaskItem {
  id: string;
  title: string;
  completed: boolean;
  position: number;
}

export interface TaskCommentItem {
  id: string;
  taskId: string;
  authorId: string;
  content: string;
  createdAt: string;
  updatedAt: string;
  author: PublicUser;
}

export interface TaskTransitionItem {
  id: string;
  createdAt: string;
  fromColumn: { id: string; title: string } | null;
  toColumn: { id: string; title: string };
  movedBy: PublicUser;
}

export interface KanbanColumn {
  id: string;
  boardId: string;
  title: string;
  position: number;
  wipLimit: number | null;
  createdAt: string;
  updatedAt: string;
}

export interface ActiveFocusSession {
  id: string;
  userId: string;
  startedAt: string;
  targetMinutes: number;
  user: PublicUser;
}

export interface TaskItem {
  id: string;
  boardId: string;
  columnId: string;
  title: string;
  description: string | null;
  priority: TaskPriority;
  dueDate: string | null;
  position: number;
  assigneeId: string | null;
  isArchived: boolean;
  archivedAt: string | null;
  columnEnteredAt: string;
  totalFocusSeconds: number;
  createdAt: string;
  updatedAt: string;
  assignee: PublicUser | null;
  blockedBy: Array<{
    blockerTaskId: string;
    blockerTask: { id: string; title: string; columnId: string };
  }>;
  blocking: Array<{
    taskId: string;
    task: { id: string; title: string };
  }>;
  focusSessions: ActiveFocusSession[];
  subtasks: SubtaskItem[];
  labels: Array<{
    label: BoardLabelItem;
  }>;
  _count: {
    comments: number;
  };
}

export interface BoardDetail {
  id: string;
  title: string;
  description: string | null;
  ownerId: string;
  myRole: BoardRole;
  owner: PublicUser;
  members: BoardMember[];
  columns: KanbanColumn[];
  labels: BoardLabelItem[];
  tasks: TaskItem[];
  createdAt: string;
  updatedAt: string;
}

export interface PresenceUser {
  id: string;
  name: string;
  email: string;
  avatarColor: string;
  avatarUrl?: string | null;
}
