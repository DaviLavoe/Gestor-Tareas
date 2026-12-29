import { useMemo, useState } from 'react';
import { ChevronLeft, ChevronRight, Plus } from 'lucide-react';
import { cn } from '../../../shared/utils/cn';
import type { KanbanColumn, TaskItem } from '../../boards/types/board.types';
import { PRIORITY_META } from '../types/task.types';

interface TaskCalendarViewProps {
  columns: KanbanColumn[];
  tasks: TaskItem[];
  canEdit: boolean;
  onOpenTask: (task: TaskItem) => void;
  onCreateOnDate: (isoDate: string) => void;
}

const WEEKDAYS = ['Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb', 'Dom'];

function toLocalDateKey(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function TaskCalendarView({
  columns,
  tasks,
  canEdit,
  onOpenTask,
  onCreateOnDate,
}: TaskCalendarViewProps) {
  const today = new Date();
  const [cursor, setCursor] = useState(() => new Date(today.getFullYear(), today.getMonth(), 1));
  const [showUnscheduled, setShowUnscheduled] = useState(true);

  const columnMap = useMemo(() => new Map(columns.map((c) => [c.id, c.title])), [columns]);

  const { cells, tasksByDay, unscheduled, monthLabel } = useMemo(() => {
    const year = cursor.getFullYear();
    const month = cursor.getMonth();
    const firstDay = new Date(year, month, 1);
    const startWeekday = (firstDay.getDay() + 6) % 7; // Monday = 0
    const daysInMonth = new Date(year, month + 1, 0).getDate();

    const grid: Array<{ date: Date; key: string; inMonth: boolean }> = [];
    for (let i = startWeekday; i > 0; i--) {
      const d = new Date(year, month, 1 - i);
      grid.push({ date: d, key: toLocalDateKey(d), inMonth: false });
    }
    for (let dNum = 1; dNum <= daysInMonth; dNum++) {
      const d = new Date(year, month, dNum);
      grid.push({ date: d, key: toLocalDateKey(d), inMonth: true });
    }
    while (grid.length % 7 !== 0) {
      const last = grid[grid.length - 1].date;
      const d = new Date(last.getFullYear(), last.getMonth(), last.getDate() + 1);
      grid.push({ date: d, key: toLocalDateKey(d), inMonth: false });
    }

    const byDay = new Map<string, TaskItem[]>();
    const noDue: TaskItem[] = [];
    for (const task of tasks) {
      if (!task.dueDate) {
        noDue.push(task);
        continue;
      }
      const key = task.dueDate.slice(0, 10);
      const list = byDay.get(key) ?? [];
      list.push(task);
      byDay.set(key, list);
    }

    const label = cursor.toLocaleDateString('es-ES', { month: 'long', year: 'numeric' });
    return {
      cells: grid,
      tasksByDay: byDay,
      unscheduled: noDue,
      monthLabel: label.charAt(0).toUpperCase() + label.slice(1),
    };
  }, [cursor, tasks]);

  const todayKey = toLocalDateKey(today);

  return (
    <div className="flex-1 overflow-auto p-3.5 sm:p-6 pb-24 space-y-4">
      <div className="flex items-center justify-between gap-3 flex-wrap">
        <div className="flex items-center gap-2">
          <h2 className="text-base sm:text-lg font-bold text-[#161614]">{monthLabel}</h2>
          <div className="inline-flex items-center rounded-lg border border-[#E6E4DF] bg-white overflow-hidden">
            <button
              type="button"
              onClick={() => setCursor(new Date(cursor.getFullYear(), cursor.getMonth() - 1, 1))}
              aria-label="Mes anterior"
              className="h-8 w-8 flex items-center justify-center hover:bg-[#F0EFEA] text-[#52514C] cursor-pointer"
            >
              <ChevronLeft className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={() => setCursor(new Date(today.getFullYear(), today.getMonth(), 1))}
              className="h-8 px-2.5 text-xs font-medium hover:bg-[#F0EFEA] text-[#161614] border-x border-[#E6E4DF] cursor-pointer"
            >
              Hoy
            </button>
            <button
              type="button"
              onClick={() => setCursor(new Date(cursor.getFullYear(), cursor.getMonth() + 1, 1))}
              aria-label="Mes siguiente"
              className="h-8 w-8 flex items-center justify-center hover:bg-[#F0EFEA] text-[#52514C] cursor-pointer"
            >
              <ChevronRight className="h-4 w-4" />
            </button>
          </div>
        </div>
        <p className="text-xs text-[#64635E]">
          Haz clic en <span className="font-semibold">+</span> en cualquier día para agendar una tarea.
        </p>
      </div>

      <div className="rounded-2xl border border-[#E6E4DF] bg-white overflow-hidden shadow-xs min-w-[640px]">
        <div className="grid grid-cols-7 border-b border-[#E6E4DF] bg-[#FAF9F6]">
          {WEEKDAYS.map((day) => (
            <div
              key={day}
              className="px-2.5 py-2 text-[11px] font-semibold uppercase tracking-wider text-[#64635E] text-center"
            >
              {day}
            </div>
          ))}
        </div>
        <div className="grid grid-cols-7 divide-x divide-y divide-[#F0EFEA]">
          {cells.map((cell) => {
            const dayTasks = tasksByDay.get(cell.key) ?? [];
            const isToday = cell.key === todayKey;
            return (
              <div
                key={cell.key}
                className={cn(
                  'group min-h-[112px] p-1.5 flex flex-col gap-1 transition-colors',
                  !cell.inMonth && 'bg-[#F7F6F3]/60 opacity-65'
                )}
              >
                <div className="flex items-center justify-between px-1">
                  <span
                    className={cn(
                      'text-[11px] font-semibold tabular-nums h-5 min-w-[20px] px-1 rounded-full inline-flex items-center justify-center',
                      isToday ? 'bg-[#0F766E] text-white' : 'text-[#52514C]'
                    )}
                  >
                    {cell.date.getDate()}
                  </span>
                  {canEdit ? (
                    <button
                      type="button"
                      onClick={() => onCreateOnDate(cell.key)}
                      aria-label={`Crear tarea el ${cell.key}`}
                      className="h-5 w-5 rounded flex items-center justify-center text-[#9A9891] hover:text-[#0F766E] hover:bg-[#0F766E]/10 opacity-0 group-hover:opacity-100 focus:opacity-100 transition-opacity cursor-pointer"
                    >
                      <Plus className="h-3 w-3" />
                    </button>
                  ) : null}
                </div>
                <div className="space-y-1 flex-1 overflow-y-auto max-h-[84px]">
                  {dayTasks.map((task) => {
                    const meta = PRIORITY_META[task.priority];
                    return (
                      <button
                        key={task.id}
                        type="button"
                        onClick={() => onOpenTask(task)}
                        title={`${task.title} · ${columnMap.get(task.columnId) ?? ''}`}
                        className="w-full text-left px-1.5 py-1 rounded-md bg-[#F7F6F3] hover:bg-[#F0EFEA] border border-[#E6E4DF] flex items-center gap-1.5 cursor-pointer"
                      >
                        <span className={cn('h-1.5 w-1.5 rounded-full shrink-0', meta.dot)} />
                        <span className="text-[11px] font-medium text-[#161614] truncate">
                          {task.title}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {unscheduled.length > 0 ? (
        <div className="rounded-2xl border border-[#E6E4DF] bg-white p-4 space-y-2.5">
          <button
            type="button"
            onClick={() => setShowUnscheduled((v) => !v)}
            className="w-full flex items-center justify-between text-xs font-semibold text-[#161614] cursor-pointer"
          >
            <span>Sin fecha límite ({unscheduled.length})</span>
            <span className="text-[11px] text-[#0F766E]">
              {showUnscheduled ? 'Ocultar' : 'Mostrar'}
            </span>
          </button>
          {showUnscheduled ? (
            <div className="flex flex-wrap gap-2">
              {unscheduled.map((task) => {
                const meta = PRIORITY_META[task.priority];
                return (
                  <button
                    key={task.id}
                    type="button"
                    onClick={() => onOpenTask(task)}
                    className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-[#F7F6F3] hover:bg-[#F0EFEA] border border-[#E6E4DF] text-xs font-medium text-[#161614] cursor-pointer"
                  >
                    <span className={cn('h-1.5 w-1.5 rounded-full', meta.dot)} />
                    <span>{task.title}</span>
                    <span className="text-[10px] text-[#7D7B75]">
                      {columnMap.get(task.columnId) ?? ''}
                    </span>
                  </button>
                );
              })}
            </div>
          ) : null}
        </div>
      ) : null}
    </div>
  );
}
