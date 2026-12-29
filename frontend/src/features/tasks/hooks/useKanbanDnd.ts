import { useState } from 'react';
import {
  PointerSensor,
  KeyboardSensor,
  useSensor,
  useSensors,
  type DragEndEvent,
  type DragStartEvent,
} from '@dnd-kit/core';
import { arrayMove, sortableKeyboardCoordinates } from '@dnd-kit/sortable';
import { toast } from '../../../shared/hooks/toast.store';
import { ApiClientError } from '../../../shared/types/api.types';
import type { KanbanColumn, TaskItem } from '../../boards/types/board.types';
import { taskService } from '../services/task.service';

export function useKanbanDnd(params: {
  boardId: string | undefined;
  columns: KanbanColumn[];
  tasks: TaskItem[];
  canEdit: boolean;
  onTasksChange: (updater: (prev: TaskItem[]) => TaskItem[]) => void;
  onReorderColumns: (columnIds: string[]) => Promise<void>;
  onReload: () => void;
  onAfterMove?: () => void;
}) {
  const {
    boardId,
    columns,
    tasks,
    canEdit,
    onTasksChange,
    onReorderColumns,
    onReload,
    onAfterMove,
  } = params;
  const [activeTask, setActiveTask] = useState<TaskItem | null>(null);
  const [activeColumn, setActiveColumn] = useState<KanbanColumn | null>(null);

  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 6 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates })
  );

  const handleDragStart = (event: DragStartEvent) => {
    if (!canEdit) return;
    const idStr = String(event.active.id);
    if (idStr.startsWith('col:')) {
      const colId = idStr.slice(4);
      setActiveColumn(columns.find((c) => c.id === colId) ?? null);
      setActiveTask(null);
      return;
    }
    const found = tasks.find((t) => t.id === idStr);
    setActiveTask(found ?? null);
    setActiveColumn(null);
  };

  const handleDragEnd = async (event: DragEndEvent) => {
    const draggedCol = activeColumn;
    setActiveTask(null);
    setActiveColumn(null);
    if (!canEdit || !boardId) return;

    const { active, over } = event;
    if (!over || active.id === over.id) return;

    const activeIdStr = String(active.id);
    const overIdStr = String(over.id);

    // Column reordering branch
    if (activeIdStr.startsWith('col:') || draggedCol) {
      const activeColId = activeIdStr.slice(4);
      const overColId = overIdStr.startsWith('col:') ? overIdStr.slice(4) : overIdStr;
      const sorted = columns.slice().sort((a, b) => a.position - b.position);
      const oldIdx = sorted.findIndex((c) => c.id === activeColId);
      const newIdx = sorted.findIndex((c) => c.id === overColId);
      if (oldIdx === -1 || newIdx === -1 || oldIdx === newIdx) return;
      const reordered = arrayMove(sorted, oldIdx, newIdx);
      await onReorderColumns(reordered.map((c) => c.id));
      return;
    }

    // Task moving branch
    const dragged = tasks.find((t) => t.id === activeIdStr);
    if (!dragged) return;

    const overColumn = columns.find((c) => c.id === overIdStr);
    const overTask = tasks.find((t) => t.id === overIdStr);

    const targetColumnId = overColumn ? overColumn.id : overTask?.columnId;
    if (!targetColumnId) return;

    const columnTasks = tasks
      .filter((t) => t.columnId === targetColumnId && t.id !== dragged.id)
      .sort((a, b) => a.position - b.position);

    const targetPosition = overTask
      ? Math.max(0, columnTasks.findIndex((t) => t.id === overTask.id))
      : columnTasks.length;

    if (dragged.columnId === targetColumnId && dragged.position === targetPosition) {
      return;
    }

    // Warn gently if moving a blocked task into an active column
    const targetColObj = columns.find((c) => c.id === targetColumnId);
    if (
      dragged.blockedBy.length > 0 &&
      targetColumnId !== dragged.columnId &&
      targetColObj &&
      !/backlog/i.test(targetColObj.title)
    ) {
      toast.warning(
        `Atención: "${dragged.title}" tiene ${dragged.blockedBy.length} bloqueador(es)`
      );
    }

    // Optimistic update
    const snapshot = tasks;
    onTasksChange((prev) => {
      const updatedTask: TaskItem = {
        ...dragged,
        columnId: targetColumnId,
        position: targetPosition,
        columnEnteredAt:
          dragged.columnId !== targetColumnId ? new Date().toISOString() : dragged.columnEnteredAt,
      };
      const without = prev.filter((t) => t.id !== dragged.id);
      const targetList = without
        .filter((t) => t.columnId === targetColumnId)
        .sort((a, b) => a.position - b.position);
      targetList.splice(targetPosition, 0, updatedTask);
      const reindexed = targetList.map((t, idx) => ({ ...t, position: idx }));
      const others = without.filter((t) => t.columnId !== targetColumnId);
      return [...others, ...reindexed];
    });

    try {
      const saved = await taskService.move(boardId, dragged.id, targetColumnId, targetPosition);
      onTasksChange((prev) => prev.map((t) => (t.id === saved.id ? saved : t)));
      onAfterMove?.();
    } catch (err) {
      onTasksChange(() => snapshot);
      onReload();
      toast.error(err instanceof ApiClientError ? err.message : 'No se pudo mover la tarea');
    }
  };

  return {
    sensors,
    activeTask,
    activeColumn,
    handleDragStart,
    handleDragEnd,
    handleDragCancel: () => {
      setActiveTask(null);
      setActiveColumn(null);
    },
  };
}
