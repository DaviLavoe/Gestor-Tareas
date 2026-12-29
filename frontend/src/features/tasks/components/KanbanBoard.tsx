import { useRef, useState } from 'react';
import {
  DndContext,
  DragOverlay,
  closestCorners,
  pointerWithin,
  type CollisionDetection,
} from '@dnd-kit/core';
import { SortableContext, horizontalListSortingStrategy } from '@dnd-kit/sortable';
import { Plus } from 'lucide-react';
import { cn } from '../../../shared/utils/cn';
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
  onReorderColumns: (columnIds: string[]) => Promise<void>;
  onArchiveCompleted: () => void;
  onReload: () => void;
  onAfterMove: () => void;
  onAddTask: (columnId: string) => void;
  onOpenTask: (task: TaskItem) => void;
  onCreateColumn: (title: string) => Promise<void>;
  onUpdateColumn: (columnId: string, payload: { title?: string; wipLimit?: number | null }) => void;
  onDeleteColumn: (columnId: string) => void;
}

const kanbanCollisionDetection: CollisionDetection = (args) => {
  const isColumnDrag = String(args.active.id).startsWith('col:');
  const scopedContainers = args.droppableContainers.filter((container) => {
    const isCol = String(container.id).startsWith('col:');
    return isColumnDrag ? isCol : !isCol;
  });
  const scopedArgs = { ...args, droppableContainers: scopedContainers };

  const pointerCollisions = pointerWithin(scopedArgs);
  if (pointerCollisions.length > 0) return pointerCollisions;
  return closestCorners(scopedArgs);
};

export function KanbanBoard({
  boardId,
  columns,
  allTasks,
  visibleTasks,
  canEdit,
  editingMap,
  onTasksChange,
  onReorderColumns,
  onArchiveCompleted,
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
  const [activeJumpId, setActiveJumpId] = useState<string | null>(null);
  const railRef = useRef<HTMLDivElement | null>(null);

  const { sensors, activeTask, activeColumn, handleDragStart, handleDragEnd, handleDragCancel } =
    useKanbanDnd({
      boardId,
      columns,
      tasks: allTasks,
      canEdit,
      onTasksChange,
      onReorderColumns,
      onReload,
      onAfterMove,
    });

  const sortedColumns = columns.slice().sort((a, b) => a.position - b.position);

  const scrollToColumn = (columnId: string) => {
    setActiveJumpId(columnId);
    const el = railRef.current?.querySelector(`[data-testid="kanban-column-${columnId}"]`);
    el?.scrollIntoView({ behavior: 'smooth', inline: 'center', block: 'nearest' });
  };

  const handleMoveColumn = (columnId: string, direction: 'left' | 'right') => {
    const idx = sortedColumns.findIndex((c) => c.id === columnId);
    if (idx === -1) return;
    const swapIdx = direction === 'left' ? idx - 1 : idx + 1;
    if (swapIdx < 0 || swapIdx >= sortedColumns.length) return;
    const next = sortedColumns.slice();
    const [moved] = next.splice(idx, 1);
    next.splice(swapIdx, 0, moved);
    void onReorderColumns(next.map((c) => c.id));
  };

  const submitColumn = async () => {
    const trimmed = newColumnTitle.trim();
    if (!trimmed) return;
    await onCreateColumn(trimmed);
    setNewColumnTitle('');
    setAddingColumn(false);
  };

  return (
    <div className="flex-1 flex flex-col min-h-0 overflow-hidden">
      {/* Mobile column quick-jump strip */}
      <div className="md:hidden px-3.5 pt-2.5 pb-1 flex items-center gap-1.5 overflow-x-auto no-scrollbar shrink-0">
        {sortedColumns.map((col, idx) => {
          const count = visibleTasks.filter((t) => t.columnId === col.id).length;
          const isSelected = activeJumpId ? activeJumpId === col.id : idx === 0;
          const wipExceeded = col.wipLimit !== null && count > col.wipLimit;
          return (
            <button
              key={col.id}
              type="button"
              onClick={() => scrollToColumn(col.id)}
              className={cn(
                'h-8 px-3 rounded-full text-xs font-medium inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 border transition-all cursor-pointer',
                isSelected
                  ? 'bg-[#161614] text-white border-transparent shadow-xs'
                  : 'bg-white text-[#52514C] border-[#E6E4DF]'
              )}
            >
              <span>{col.title}</span>
              <span
                className={cn(
                  'text-[10px] font-bold tabular-nums px-1.5 py-0.5 rounded-full leading-none',
                  wipExceeded
                    ? 'bg-[#D97706] text-white'
                    : isSelected
                      ? 'bg-white/20 text-white'
                      : 'bg-[#F0EFEA] text-[#64635E]'
                )}
              >
                {col.wipLimit !== null ? `${count}/${col.wipLimit}` : count}
              </span>
            </button>
          );
        })}
      </div>

      {/* Horizontal Kanban rail */}
      <div
        ref={railRef}
        className={cn(
          'flex-1 overflow-x-auto overflow-y-auto px-3.5 sm:px-6 py-3 sm:py-5 pb-24 kanban-rail',
          !activeTask && !activeColumn && 'snap-x snap-mandatory md:snap-none'
        )}
      >
        <DndContext
          sensors={sensors}
          collisionDetection={kanbanCollisionDetection}
          onDragStart={handleDragStart}
          onDragEnd={(e) => void handleDragEnd(e)}
          onDragCancel={handleDragCancel}
        >
          <SortableContext
            items={sortedColumns.map((c) => `col:${c.id}`)}
            strategy={horizontalListSortingStrategy}
          >
            <div className="flex items-start gap-3.5 sm:gap-4 min-h-full">
              {sortedColumns.map((column, index) => {
                const colTasks = visibleTasks
                  .filter((t) => t.columnId === column.id)
                  .sort((a, b) => a.position - b.position);
                return (
                  <KanbanColumn
                    key={column.id}
                    column={column}
                    columnIndex={index}
                    totalColumns={sortedColumns.length}
                    tasks={colTasks}
                    canEdit={canEdit}
                    editingMap={editingMap}
                    onAddTask={onAddTask}
                    onOpenTask={onOpenTask}
                    onUpdateColumn={onUpdateColumn}
                    onMoveColumn={handleMoveColumn}
                    onArchiveCompleted={onArchiveCompleted}
                    onDeleteColumn={onDeleteColumn}
                  />
                );
              })}

              {canEdit ? (
                <div className="w-[82vw] max-w-[260px] sm:w-[260px] shrink-0 snap-center md:snap-align-none">
                  {addingColumn ? (
                    <div className="p-3 rounded-2xl bg-white border border-[#E6E4DF] shadow-sm space-y-2 animate-pop-in">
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
                        className="w-full h-9 px-2.5 rounded-lg border border-[#E6E4DF] text-base sm:text-xs focus:outline-none focus:ring-2 focus:ring-[#0F766E]/25"
                      />
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => void submitColumn()}
                          className="h-8 px-3 rounded-lg bg-[#0F766E] text-white text-xs font-medium cursor-pointer"
                        >
                          Añadir
                        </button>
                        <button
                          type="button"
                          onClick={() => setAddingColumn(false)}
                          className="h-8 px-2.5 rounded-lg text-xs text-[#64635E] hover:bg-[#F0EFEA] cursor-pointer"
                        >
                          Cancelar
                        </button>
                      </div>
                    </div>
                  ) : (
                    <button
                      type="button"
                      onClick={() => setAddingColumn(true)}
                      className="w-full h-11 rounded-2xl border border-dashed border-[#D3D0C7] hover:border-[#0F766E]/50 hover:bg-white/65 text-xs font-medium text-[#64635E] hover:text-[#0F766E] transition-colors flex items-center justify-center gap-1.5 cursor-pointer"
                    >
                      <Plus className="h-4 w-4" />
                      Añadir columna
                    </button>
                  )}
                </div>
              ) : null}
            </div>
          </SortableContext>

          <DragOverlay>
            {activeTask ? (
              <div className="w-[260px]">
                <TaskCard task={activeTask} isDoneColumn={false} onOpen={() => {}} overlay />
              </div>
            ) : activeColumn ? (
              <div className="w-[260px] rounded-2xl bg-[#F0EFEA] border-2 border-[#0F766E]/60 px-4 py-3 shadow-2xl">
                <p className="text-[13px] font-bold text-[#161614] truncate">
                  {activeColumn.title}
                </p>
              </div>
            ) : null}
          </DragOverlay>
        </DndContext>
      </div>
    </div>
  );
}
