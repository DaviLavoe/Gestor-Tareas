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
  onAfterMutate?: () => void,
  onReloadBoard?: () => void
) {
  const [filters, setFilters] = useState<TaskFilters>(DEFAULT_TASK_FILTERS);

  const archivedCount = useMemo(() => tasks.filter((t) => t.isArchived).length, [tasks]);
  const activeCount = tasks.length - archivedCount;

  const filteredTasks = useMemo(() => {
    const q = filters.search.trim().toLowerCase();
    return tasks.filter((t) => {
      if (!filters.showArchived && t.isArchived) return false;
      if (filters.priority !== 'ALL' && t.priority !== filters.priority) return false;
      if (filters.assigneeId && t.assigneeId !== filters.assigneeId) return false;
      if (filters.labelId && !t.labels.some((tl) => tl.label.id === filters.labelId)) return false;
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
    filters.assigneeId !== '' ||
    filters.labelId !== '' ||
    filters.showArchived;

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
      if (payload.isArchived === true) {
        toast.success('Tarea archivada');
      } else if (payload.isArchived === false) {
        toast.success('Tarea restaurada');
      } else {
        toast.success('Tarea actualizada');
      }
      onAfterMutate?.();
      return updated;
    } catch (err) {
      toast.error(err instanceof ApiClientError ? err.message : 'No se pudo actualizar la tarea');
      return null;
    }
  };

  const archiveCompleted = async () => {
    if (!boardId) return;
    try {
      const res = await taskService.archiveCompleted(boardId);
      if (res.archivedCount === 0) {
        toast.info('No hay tareas completadas por archivar');
      } else {
        toast.success(`${res.archivedCount} tarea(s) archivada(s)`);
        onReloadBoard?.();
        onAfterMutate?.();
      }
    } catch (err) {
      toast.error(err instanceof ApiClientError ? err.message : 'No se pudieron archivar las tareas');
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

  const createSubtask = async (taskId: string, title: string) => {
    if (!boardId) return;
    try {
      const updated = await taskService.createSubtask(boardId, taskId, title);
      onTasksChange((prev) => prev.map((t) => (t.id === updated.id ? updated : t)));
    } catch (err) {
      toast.error(err instanceof ApiClientError ? err.message : 'No se pudo crear la subtarea');
    }
  };

  const toggleSubtask = async (taskId: string, subtaskId: string, completed: boolean) => {
    if (!boardId) return;
    onTasksChange((prev) =>
      prev.map((t) =>
        t.id === taskId
          ? {
              ...t,
              subtasks: t.subtasks.map((s) => (s.id === subtaskId ? { ...s, completed } : s)),
            }
          : t
      )
    );
    try {
      await taskService.updateSubtask(boardId, taskId, subtaskId, { completed });
    } catch (err) {
      onTasksChange((prev) =>
        prev.map((t) =>
          t.id === taskId
            ? {
                ...t,
                subtasks: t.subtasks.map((s) =>
                  s.id === subtaskId ? { ...s, completed: !completed } : s
                ),
              }
            : t
        )
      );
      toast.error(err instanceof ApiClientError ? err.message : 'No se pudo actualizar la subtarea');
    }
  };

  const deleteSubtask = async (taskId: string, subtaskId: string) => {
    if (!boardId) return;
    try {
      const updated = await taskService.deleteSubtask(boardId, taskId, subtaskId);
      onTasksChange((prev) => prev.map((t) => (t.id === updated.id ? updated : t)));
    } catch (err) {
      toast.error(err instanceof ApiClientError ? err.message : 'No se pudo eliminar la subtarea');
    }
  };

  const addTaskLabel = async (taskId: string, labelId: string) => {
    if (!boardId) return;
    try {
      const updated = await taskService.addLabel(boardId, taskId, labelId);
      onTasksChange((prev) => prev.map((t) => (t.id === updated.id ? updated : t)));
    } catch (err) {
      toast.error(err instanceof ApiClientError ? err.message : 'No se pudo asignar la etiqueta');
    }
  };

  const removeTaskLabel = async (taskId: string, labelId: string) => {
    if (!boardId) return;
    try {
      const updated = await taskService.removeLabel(boardId, taskId, labelId);
      onTasksChange((prev) => prev.map((t) => (t.id === updated.id ? updated : t)));
    } catch (err) {
      toast.error(err instanceof ApiClientError ? err.message : 'No se pudo quitar la etiqueta');
    }
  };

  return {
    filters,
    setFilters,
    resetFilters: () => setFilters(DEFAULT_TASK_FILTERS),
    hasActiveFilters,
    filteredTasks,
    activeCount,
    archivedCount,
    createTask,
    updateTask,
    archiveCompleted,
    deleteTask,
    addDependency,
    removeDependency,
    createSubtask,
    toggleSubtask,
    deleteSubtask,
    addTaskLabel,
    removeTaskLabel,
  };
}
