import type { TaskPriority } from '../../boards/types/board.types';

export type DateFilterPreset = 'all' | 'overdue' | 'today' | 'week';

export interface TaskFilters {
  search: string;
  priority: TaskPriority | 'ALL';
  datePreset: DateFilterPreset;
  assigneeId: string;
  labelId: string;
  showArchived: boolean;
}

export const DEFAULT_TASK_FILTERS: TaskFilters = {
  search: '',
  priority: 'ALL',
  datePreset: 'all',
  assigneeId: '',
  labelId: '',
  showArchived: false,
};

export interface CreateTaskPayload {
  columnId: string;
  title: string;
  description?: string | null;
  priority: TaskPriority;
  dueDate?: string | null;
  assigneeId?: string | null;
}

export interface UpdateTaskPayload {
  title?: string;
  description?: string | null;
  priority?: TaskPriority;
  dueDate?: string | null;
  assigneeId?: string | null;
  columnId?: string;
  isArchived?: boolean;
}

export const PRIORITY_META: Record<
  TaskPriority,
  { label: string; tone: 'neutral' | 'info' | 'warning' | 'danger'; dot: string; rank: number }
> = {
  LOW: { label: 'Baja', tone: 'neutral', dot: 'bg-[#7D7B75]', rank: 1 },
  MEDIUM: { label: 'Media', tone: 'info', dot: 'bg-[#1D4ED8]', rank: 2 },
  HIGH: { label: 'Alta', tone: 'warning', dot: 'bg-[#D97706]', rank: 3 },
  URGENT: { label: 'Urgente', tone: 'danger', dot: 'bg-[#DC2626]', rank: 4 },
};
