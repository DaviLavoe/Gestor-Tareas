import { useState } from 'react';
import { DndContext, DragOverlay, closestCorners, pointerWithin, type CollisionDetection } from '@dnd-kit/core';
import { Plus } from 'lucide-react';
import type { KanbanColumn as ColumnType, PresenceUser, TaskItem } from '../../boards/types/board.types';
import { useKanbanDnd } from '../hooks/useKanbanDnd';
import { KanbanColumn } from './KanbanColumn';
import { TaskCard } from './TaskCard';

interface KanbanBoardProps {
  boardId: string;
  columns: ColumnType[];
  allTasks: TaskItem[];
  visibleTasks: TaskItem[];
  canEdit: boolean;
  editingMap: Record<string, PresenceUser>;
  onTasksChange: (updater: (prev: TaskItem[]) => TaskItem[]) => void;
  onReload: () => void;
  onAfterMove: () => void;
  onAddTask: (columnId: string) => void;
  onOpenTask: (task: TaskItem) => void;
  onCreateColumn: (title: string) => Promise<void>;
  onUpdateColumn: (columnId: string, payload: { title?: string; wipLimit?: number | null }) => void;
  onDeleteColumn: (columnId: string) => void;
}

const kanbanCollisionDetection: CollisionDetection = (args) => {
  const pointerCollisions = pointerWithin(args);
  if (pointerCollisions.length > 0) return pointerCollisions;
  return closestCorners(args);
};

export function KanbanBoard({
  boardId,
  columns,
  allTasks,
  visibleTasks,
  canEdit,
  editingMap,
  onTasksChange,
  onReload,
  onAfterMove,
  onAddTask,
  onOpenTask,
  onCreateColumn,
  onUpdateColumn,
  onDeleteColumn,
}: KanbanBoardProps) {
  const [addingColumn, setAddingColumn] = useState(false);
  const [newColumnTitle, setNewColumnTitle] = useState('');

  const { sensors, activeTask, handleDragStart, handleDragEnd, handleDragCancel } = useKanbanDnd({
    boardId,
    columns,
    tasks: allTasks,
    canEdit,
    onTasksChange,
    onReload,
    onAfterMove,
  });

  const submitColumn = async () => {
    const trimmed = newColumnTitle.trim();
    if (!trimmed) return;
    await onCreateColumn(trimmed);
    setNewColumnTitle('');
    setAddingColumn(false);
  };

  return (
    <div className="flex-1 overflow-x-auto overflow-y-auto px-6 py-5 pb-24">
      <DndContext
        sensors={sensors}
        collisionDetection={kanbanCollisionDetection}
        onDragStart={handleDragStart}
        onDragEnd={(e) => void handleDragEnd(e)}
        onDragCancel={handleDragCancel}
      >
        <div className="flex items-start gap-4 min-h-full">
          {columns
            .slice()
            .sort((a, b) => a.position - b.position)
            .map((column) => {
              const colTasks = visibleTasks
                .filter((t) => t.columnId === column.id)
                .sort((a, b) => a.position - b.position);
              return (
                <KanbanColumn
                  key={column.id}
                  column={column}
                  tasks={colTasks}
                  canEdit={canEdit}
                  editingMap={editingMap}
                  onAddTask={onAddTask}
                  onOpenTask={onOpenTask}
                  onUpdateColumn={onUpdateColumn}
                  onDeleteColumn={onDeleteColumn}
                />
              );
            })}

          {canEdit ? (
            <div className="w-[260px] shrink-0">
              {addingColumn ? (
                <div className="p-3 rounded-2xl bg-white border border-[#E6E4DF] shadow-xs space-y-2 animate-pop-in">
                  <input
                    autoFocus
                    type="text"
                    value={newColumnTitle}
                    onChange={(e) => setNewColumnTitle(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') void submitColumn();
                      if (e.key === 'Escape') setAddingColumn(false);
                    }}
                    placeholder="Nombre de la columna"
                    className="w-full h-8 px-2.5 rounded-lg border border-[#E6E4DF] text-xs focus:outline-none focus:ring-2 focus:ring-[#0F766E]/25"
                  />
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => void submitColumn()}
                      className="h-7 px-3 rounded-lg bg-[#0F766E] text-white text-xs font-medium cursor-pointer"
                    >
                      Añadir
                    </button>
                    <button
                      type="button"
                      onClick={() => setAddingColumn(false)}
                      className="h-7 px-2.5 rounded-lg text-xs text-[#64635E] hover:bg-[#F1F0EC] cursor-pointer"
                    >
                      Cancelar
                    </button>
                  </div>
                </div>
              ) : (
                <button
                  type="button"
                  onClick={() => setAddingColumn(true)}
                  className="w-full h-11 rounded-2xl border border-dashed border-[#D5D2CA] hover:border-[#0F766E]/50 hover:bg-white/60 text-xs font-medium text-[#64635E] hover:text-[#0F766E] transition-colors flex items-center justify-center gap-1.5 cursor-pointer"
                >
                  <Plus className="h-4 w-4" />
                  Añadir columna
                </button>
              )}
            </div>
          ) : null}
        </div>

        <DragOverlay>
          {activeTask ? (
            <div className="w-[252px]">
              <TaskCard
                task={activeTask}
                isDoneColumn={false}
                onOpen={() => {}}
                overlay
              />
            </div>
          ) : null}
        </DragOverlay>
      </DndContext>
    </div>
  );
}
