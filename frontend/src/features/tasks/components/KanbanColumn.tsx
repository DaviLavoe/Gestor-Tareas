import { useState } from 'react';
import { useDroppable } from '@dnd-kit/core';
import { SortableContext, useSortable, verticalListSortingStrategy } from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import {
  AlertTriangle,
  Archive,
  ArrowLeft,
  ArrowRight,
  GripVertical,
  Inbox,
  MoreHorizontal,
  Pencil,
  Plus,
  Trash2,
} from 'lucide-react';
import { cn } from '../../../shared/utils/cn';
import type { KanbanColumn as ColumnType, PresenceUser, TaskItem } from '../../boards/types/board.types';
import { TaskCard } from './TaskCard';

interface KanbanColumnProps {
  column: ColumnType;
  columnIndex: number;
  totalColumns: number;
  tasks: TaskItem[];
  canEdit: boolean;
  editingMap: Record<string, PresenceUser>;
  onAddTask: (columnId: string) => void;
  onOpenTask: (task: TaskItem) => void;
  onUpdateColumn: (columnId: string, payload: { title?: string; wipLimit?: number | null }) => void;
  onMoveColumn: (columnId: string, direction: 'left' | 'right') => void;
  onArchiveCompleted: () => void;
  onDeleteColumn: (columnId: string) => void;
}

function getColumnDotColor(title: string): string {
  if (/progreso|doing|curso|desarrollo|construcci/i.test(title)) return 'bg-[#0F766E]';
  if (/revisión|revision|review|qa|prueba|repaso/i.test(title)) return 'bg-[#D97706]';
  if (/completado|done|finalizado|hecho|lanzado/i.test(title)) return 'bg-[#16A34A]';
  return 'bg-[#9A9891]';
}

export function KanbanColumn({
  column,
  columnIndex,
  totalColumns,
  tasks,
  canEdit,
  editingMap,
  onAddTask,
  onOpenTask,
  onUpdateColumn,
  onMoveColumn,
  onArchiveCompleted,
  onDeleteColumn,
}: KanbanColumnProps) {
  const { setNodeRef: setDropRef, isOver } = useDroppable({ id: column.id });
  const {
    attributes: colAttrs,
    listeners: colListeners,
    setNodeRef: setSortRef,
    transform: colTransform,
    transition: colTransition,
    isDragging: isColDragging,
  } = useSortable({
    id: `col:${column.id}`,
    disabled: !canEdit,
  });

  const [menuOpen, setMenuOpen] = useState(false);
  const [renaming, setRenaming] = useState(false);
  const [renameDraft, setRenameDraft] = useState(column.title);

  const isDoneColumn = /completado|done|finalizado|hecho|lanzado/i.test(column.title);
  const activeTaskCount = tasks.filter((t) => !t.isArchived).length;
  const wipExceeded = column.wipLimit !== null && activeTaskCount > column.wipLimit;

  const colStyle = {
    transform: CSS.Transform.toString(colTransform),
    transition: colTransition,
  };

  const commitRename = () => {
    const trimmed = renameDraft.trim();
    setRenaming(false);
    if (trimmed && trimmed !== column.title) {
      onUpdateColumn(column.id, { title: trimmed });
    } else {
      setRenameDraft(column.title);
    }
  };

  return (
    <div
      ref={setSortRef}
      style={colStyle}
      className={cn(
        'w-[84vw] max-w-[300px] sm:w-[276px] shrink-0 snap-center md:snap-align-none',
        isColDragging && 'opacity-40'
      )}
    >
      <div
        ref={setDropRef}
        data-testid={`kanban-column-${column.id}`}
        className={cn(
          'flex flex-col rounded-2xl border transition-colors duration-150',
          isOver
            ? 'bg-[#0F766E]/6 border-[#0F766E]/45'
            : wipExceeded
              ? 'bg-[#D97706]/5 border-[#D97706]/35'
              : 'bg-[#F0EFEA]/90 border-[#E6E4DF]'
        )}
      >
        <div className="px-3 py-3 flex items-center justify-between gap-1.5 relative">
          <div className="flex items-center gap-1.5 min-w-0 flex-1">
            {canEdit ? (
              <button
                type="button"
                {...colAttrs}
                {...colListeners}
                aria-label={`Reordenar columna ${column.title}`}
                title="Arrastra para reordenar"
                className="p-0.5 rounded text-[#9A9891] hover:text-[#161614] cursor-grab active:cursor-grabbing shrink-0"
              >
                <GripVertical className="h-3.5 w-3.5" />
              </button>
            ) : null}
            <span className={cn('h-2 w-2 rounded-full shrink-0', getColumnDotColor(column.title))} />
            {renaming ? (
              <input
                autoFocus
                type="text"
                value={renameDraft}
                onChange={(e) => setRenameDraft(e.target.value)}
                onBlur={commitRename}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') commitRename();
                  if (e.key === 'Escape') {
                    setRenameDraft(column.title);
                    setRenaming(false);
                  }
                }}
                className="h-6 px-1.5 text-[13px] font-bold rounded border border-[#0F766E] bg-white text-[#161614] w-full min-w-0"
              />
            ) : (
              <h3 className="text-[13px] font-bold text-[#161614] truncate">{column.title}</h3>
            )}
            <span
              className={cn(
                'inline-flex items-center gap-1 px-1.5 py-0.5 rounded-md text-[11px] font-semibold tabular-nums shrink-0',
                wipExceeded
                  ? 'bg-[#D97706]/15 text-[#B45309]'
                  : 'bg-white text-[#64635E] border border-[#E6E4DF]'
              )}
            >
              {wipExceeded ? <AlertTriangle className="h-3 w-3" /> : null}
              {column.wipLimit !== null ? `${activeTaskCount}/${column.wipLimit}` : tasks.length}
            </span>
          </div>

          {canEdit ? (
            <div className="flex items-center gap-0.5 shrink-0">
              <button
                type="button"
                onClick={() => onAddTask(column.id)}
                aria-label={`Añadir tarea en ${column.title}`}
                className="p-1.5 rounded-lg text-[#64635E] [@media(hover:hover)]:hover:text-[#161614] [@media(hover:hover)]:hover:bg-white cursor-pointer"
              >
                <Plus className="h-4 w-4" />
              </button>
              <button
                type="button"
                onClick={() => setMenuOpen((v) => !v)}
                aria-label={`Opciones de ${column.title}`}
                className="p-1.5 rounded-lg text-[#64635E] [@media(hover:hover)]:hover:text-[#161614] [@media(hover:hover)]:hover:bg-white cursor-pointer"
              >
                <MoreHorizontal className="h-4 w-4" />
              </button>
            </div>
          ) : null}

          {menuOpen ? (
            <div
              onMouseLeave={() => setMenuOpen(false)}
              className="absolute right-3 top-11 z-30 w-56 rounded-xl bg-white border border-[#E6E4DF] shadow-xl p-2 space-y-1.5 origin-top-right animate-pop-in"
            >
              <label className="block px-2 pt-0.5 text-[10px] font-semibold uppercase tracking-wider text-[#64635E]">
                Límite WIP
              </label>
              <div className="flex gap-1 px-1 pb-1">
                {[null, 2, 3, 5, 8].map((val) => (
                  <button
                    key={String(val)}
                    type="button"
                    onClick={() => {
                      onUpdateColumn(column.id, { wipLimit: val });
                      setMenuOpen(false);
                    }}
                    className={cn(
                      'flex-1 h-7 rounded-md text-[11px] font-medium cursor-pointer border',
                      column.wipLimit === val
                        ? 'bg-[#0F766E] text-white border-transparent'
                        : 'bg-[#F7F6F3] text-[#161614] border-[#E6E4DF] hover:bg-[#EAE8E2]'
                    )}
                  >
                    {val ?? '∞'}
                  </button>
                ))}
              </div>
              <div className="border-t border-[#F1F0EC] pt-1 space-y-0.5">
                <button
                  type="button"
                  onClick={() => {
                    setMenuOpen(false);
                    setRenameDraft(column.title);
                    setRenaming(true);
                  }}
                  className="w-full flex items-center gap-2 px-2 py-1.5 rounded-lg text-xs text-[#161614] hover:bg-[#F7F6F3] cursor-pointer"
                >
                  <Pencil className="h-3.5 w-3.5 text-[#64635E]" />
                  Renombrar columna
                </button>
                {columnIndex > 0 ? (
                  <button
                    type="button"
                    onClick={() => {
                      setMenuOpen(false);
                      onMoveColumn(column.id, 'left');
                    }}
                    className="w-full flex items-center gap-2 px-2 py-1.5 rounded-lg text-xs text-[#161614] hover:bg-[#F7F6F3] cursor-pointer"
                  >
                    <ArrowLeft className="h-3.5 w-3.5 text-[#64635E]" />
                    Mover a la izquierda
                  </button>
                ) : null}
                {columnIndex < totalColumns - 1 ? (
                  <button
                    type="button"
                    onClick={() => {
                      setMenuOpen(false);
                      onMoveColumn(column.id, 'right');
                    }}
                    className="w-full flex items-center gap-2 px-2 py-1.5 rounded-lg text-xs text-[#161614] hover:bg-[#F7F6F3] cursor-pointer"
                  >
                    <ArrowRight className="h-3.5 w-3.5 text-[#64635E]" />
                    Mover a la derecha
                  </button>
                ) : null}
                {isDoneColumn ? (
                  <button
                    type="button"
                    onClick={() => {
                      setMenuOpen(false);
                      onArchiveCompleted();
                    }}
                    className="w-full flex items-center gap-2 px-2 py-1.5 rounded-lg text-xs text-[#0F766E] hover:bg-[#0F766E]/8 cursor-pointer"
                  >
                    <Archive className="h-3.5 w-3.5" />
                    Archivar completadas
                  </button>
                ) : null}
                <button
                  type="button"
                  onClick={() => {
                    setMenuOpen(false);
                    onDeleteColumn(column.id);
                  }}
                  className="w-full flex items-center gap-2 px-2 py-1.5 rounded-lg text-xs text-[#B91C1C] hover:bg-[#DC2626]/8 cursor-pointer"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                  Eliminar columna
                </button>
              </div>
            </div>
          ) : null}
        </div>

        <SortableContext items={tasks.map((t) => t.id)} strategy={verticalListSortingStrategy}>
          <div className="px-2.5 pb-2.5 space-y-2.5 flex-1 min-h-[124px]">
            {tasks.map((task) => (
              <TaskCard
                key={task.id}
                task={task}
                isDoneColumn={isDoneColumn}
                editingUser={editingMap[task.id]}
                onOpen={onOpenTask}
              />
            ))}

            {tasks.length === 0 ? (
              <div className="h-28 rounded-xl border border-dashed border-[#D3D0C7] bg-white/35 flex flex-col items-center justify-center gap-1.5 text-center px-4">
                <Inbox className="h-4 w-4 text-[#B5B2A8]" />
                <span className="text-xs text-[#8A8880]">Arrastra una tarea aquí</span>
              </div>
            ) : null}
          </div>
        </SortableContext>

        {canEdit ? (
          <button
            type="button"
            onClick={() => onAddTask(column.id)}
            className="mx-2.5 mb-2.5 h-9 sm:h-8 rounded-xl sm:rounded-lg text-xs font-medium text-[#64635E] [@media(hover:hover)]:hover:text-[#161614] [@media(hover:hover)]:hover:bg-white transition-colors flex items-center justify-center gap-1.5 cursor-pointer"
          >
            <Plus className="h-3.5 w-3.5" />
            Nueva tarea
          </button>
        ) : null}
      </div>
    </div>
  );
}
