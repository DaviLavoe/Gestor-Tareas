import { useState } from 'react';
import { useDroppable } from '@dnd-kit/core';
import { SortableContext, verticalListSortingStrategy } from '@dnd-kit/sortable';
import { AlertTriangle, MoreHorizontal, Plus, Trash2 } from 'lucide-react';
import { cn } from '../../../shared/utils/cn';
import type { KanbanColumn as ColumnType, PresenceUser, TaskItem } from '../../boards/types/board.types';
import { TaskCard } from './TaskCard';

interface KanbanColumnProps {
  column: ColumnType;
  tasks: TaskItem[];
  canEdit: boolean;
  editingMap: Record<string, PresenceUser>;
  onAddTask: (columnId: string) => void;
  onOpenTask: (task: TaskItem) => void;
  onUpdateColumn: (columnId: string, payload: { title?: string; wipLimit?: number | null }) => void;
  onDeleteColumn: (columnId: string) => void;
}

export function KanbanColumn({
  column,
  tasks,
  canEdit,
  editingMap,
  onAddTask,
  onOpenTask,
  onUpdateColumn,
  onDeleteColumn,
}: KanbanColumnProps) {
  const { setNodeRef, isOver } = useDroppable({ id: column.id });
  const [menuOpen, setMenuOpen] = useState(false);

  const isDoneColumn = /completado|done|finalizado|hecho/i.test(column.title);
  const wipExceeded = column.wipLimit !== null && tasks.length > column.wipLimit;

  return (
    <div
      ref={setNodeRef}
      data-testid={`kanban-column-${column.id}`}
      className={cn(
        'w-[272px] shrink-0 flex flex-col rounded-2xl border transition-colors duration-150',
        isOver
          ? 'bg-[#0F766E]/6 border-[#0F766E]/45'
          : wipExceeded
            ? 'bg-[#D97706]/5 border-[#D97706]/35'
            : 'bg-[#F1F0EC]/80 border-[#E6E4DF]'
      )}
    >
      <div className="px-3.5 py-3 flex items-center justify-between gap-2 relative">
        <div className="flex items-center gap-2 min-w-0">
          <h3 className="text-[13px] font-bold text-[#161614] truncate">{column.title}</h3>
          <span
            className={cn(
              'inline-flex items-center gap-1 px-1.5 py-0.5 rounded-md text-[11px] font-semibold tabular-nums',
              wipExceeded
                ? 'bg-[#D97706]/15 text-[#B45309]'
                : 'bg-white text-[#64635E] border border-[#E6E4DF]'
            )}
          >
            {wipExceeded ? <AlertTriangle className="h-3 w-3" /> : null}
            {column.wipLimit !== null ? `${tasks.length}/${column.wipLimit}` : tasks.length}
          </span>
        </div>

        {canEdit ? (
          <div className="flex items-center gap-0.5">
            <button
              type="button"
              onClick={() => onAddTask(column.id)}
              aria-label={`Añadir tarea en ${column.title}`}
              className="p-1 rounded-lg text-[#64635E] hover:text-[#161614] hover:bg-white cursor-pointer"
            >
              <Plus className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={() => setMenuOpen((v) => !v)}
              aria-label={`Opciones de ${column.title}`}
              className="p-1 rounded-lg text-[#64635E] hover:text-[#161614] hover:bg-white cursor-pointer"
            >
              <MoreHorizontal className="h-4 w-4" />
            </button>
          </div>
        ) : null}

        {menuOpen ? (
          <div
            onMouseLeave={() => setMenuOpen(false)}
            className="absolute right-3 top-11 z-30 w-48 rounded-xl bg-white border border-[#E6E4DF] shadow-lg p-2 space-y-1 origin-top-right animate-pop-in"
          >
            <label className="block px-2 py-1 text-[10px] font-semibold uppercase tracking-wider text-[#64635E]">
              Límite WIP
            </label>
            <div className="flex gap-1 px-1 pb-1.5">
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
        ) : null}
      </div>

      <SortableContext items={tasks.map((t) => t.id)} strategy={verticalListSortingStrategy}>
        <div className="px-2.5 pb-2.5 space-y-2.5 flex-1 min-h-[120px]">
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
            <div className="h-24 rounded-xl border border-dashed border-[#D5D2CA] flex items-center justify-center text-xs text-[#9A9891]">
              Arrastra una tarea aquí
            </div>
          ) : null}
        </div>
      </SortableContext>

      {canEdit ? (
        <button
          type="button"
          onClick={() => onAddTask(column.id)}
          className="mx-2.5 mb-2.5 h-8 rounded-lg text-xs font-medium text-[#64635E] hover:text-[#161614] hover:bg-white/90 transition-colors flex items-center justify-center gap-1.5 cursor-pointer"
        >
          <Plus className="h-3.5 w-3.5" />
          Nueva tarea
        </button>
      ) : null}
    </div>
  );
}
