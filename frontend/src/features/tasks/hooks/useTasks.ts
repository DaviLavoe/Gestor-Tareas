import { useMemo, useState } from 'react';
import { ApiClientError } from '../../../shared/types/api.types';
import { toast } from '../../../shared/hooks/toast.store';
import type { TaskItem } from '../../boards/types/board.types';
import { taskService } from '../services/task.service';
import {
  DEFAULT_TASK_FILTERS,
  type CreateTaskPayload,
  type TaskFilters,
  type UpdateTaskPayload,
} from '../types/task.types';

function matchesDatePreset(dueDate: string | null, preset: TaskFilters['datePreset']): boolean {
  if (preset === 'all') return true;
  if (!dueDate) return false;
  const due = new Date(dueDate);
  const now = new Date();
  const startToday = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();
  const endToday = startToday + 86400000 - 1;
  const dueMs = due.getTime();

  if (preset === 'overdue') return dueMs < startToday;
  if (preset === 'today') return dueMs >= startToday && dueMs <= endToday;
  if (preset === 'week') return dueMs >= startToday && dueMs <= startToday + 7 * 86400000;
  return true;
}

export function useTasks(
  boardId: string | undefined,
  tasks: TaskItem[],
  onTasksChange: (updater: (prev: TaskItem[]) => TaskItem[]) => void,
  onAfterMutate?: () => void
) {
  const [filters, setFilters] = useState<TaskFilters>(DEFAULT_TASK_FILTERS);

  const filteredTasks = useMemo(() => {
    const q = filters.search.trim().toLowerCase();
    return tasks.filter((t) => {
      if (filters.priority !== 'ALL' && t.priority !== filters.priority) return false;
      if (filters.assigneeId && t.assigneeId !== filters.assigneeId) return false;
      if (!matchesDatePreset(t.dueDate, filters.datePreset)) return false;
      if (q) {
        const hay = `${t.title} ${t.description ?? ''}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [tasks, filters]);

  const hasActiveFilters =
    filters.search !== '' ||
    filters.priority !== 'ALL' ||
    filters.datePreset !== 'all' ||
    filters.assigneeId !== '';

  const createTask = async (payload: CreateTaskPayload) => {
    if (!boardId) return null;
    try {
      const created = await taskService.create(boardId, payload);
      onTasksChange((prev) => (prev.some((t) => t.id === created.id) ? prev : [...prev, created]));
      toast.success('Tarea creada');
      onAfterMutate?.();
      return created;
    } catch (err) {
      toast.error(err instanceof ApiClientError ? err.message : 'No se pudo crear la tarea');
      return null;
    }
  };

  const updateTask = async (taskId: string, payload: UpdateTaskPayload) => {
    if (!boardId) return null;
    try {
      const updated = await taskService.update(boardId, taskId, payload);
      onTasksChange((prev) => prev.map((t) => (t.id === updated.id ? updated : t)));
      toast.success('Tarea actualizada');
      onAfterMutate?.();
      return updated;
    } catch (err) {
      toast.error(err instanceof ApiClientError ? err.message : 'No se pudo actualizar la tarea');
      return null;
    }
  };

  const deleteTask = async (taskId: string) => {
    if (!boardId) return false;
    try {
      await taskService.remove(boardId, taskId);
      onTasksChange((prev) => prev.filter((t) => t.id !== taskId));
      toast.success('Tarea eliminada');
      onAfterMutate?.();
      return true;
    } catch (err) {
      toast.error(err instanceof ApiClientError ? err.message : 'No se pudo eliminar la tarea');
      return false;
    }
  };

  const addDependency = async (taskId: string, blockerTaskId: string) => {
    if (!boardId) return;
    try {
      const updated = await taskService.addDependency(boardId, taskId, blockerTaskId);
      onTasksChange((prev) => prev.map((t) => (t.id === updated.id ? updated : t)));
      toast.success('Bloqueador vinculado');
      onAfterMutate?.();
    } catch (err) {
      toast.error(err instanceof ApiClientError ? err.message : 'No se pudo añadir el bloqueador');
    }
  };

  const removeDependency = async (taskId: string, blockerTaskId: string) => {
    if (!boardId) return;
    try {
      const updated = await taskService.removeDependency(boardId, taskId, blockerTaskId);
      onTasksChange((prev) => prev.map((t) => (t.id === updated.id ? updated : t)));
      toast.success('Bloqueador eliminado');
      onAfterMutate?.();
    } catch (err) {
      toast.error(err instanceof ApiClientError ? err.message : 'No se pudo quitar el bloqueador');
    }
  };

  return {
    filters,
    setFilters,
    resetFilters: () => setFilters(DEFAULT_TASK_FILTERS),
    hasActiveFilters,
    filteredTasks,
    createTask,
    updateTask,
    deleteTask,
    addDependency,
    removeDependency,
  };
}
