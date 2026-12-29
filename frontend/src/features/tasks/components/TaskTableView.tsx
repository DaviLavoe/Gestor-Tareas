import { useMemo, useState } from 'react';
import { ArrowUpDown, CheckSquare, MessageSquare, Timer } from 'lucide-react';
import { Avatar } from '../../../shared/components/Avatar';
import { Badge } from '../../../shared/components/Badge';
import { cn } from '../../../shared/utils/cn';
import { formatDueDate, formatFocusSummary } from '../../../shared/utils/date.utils';
import type { KanbanColumn, TaskItem } from '../../boards/types/board.types';
import { PRIORITY_META, type UpdateTaskPayload } from '../types/task.types';

type SortField = 'priority' | 'dueDate' | 'column' | 'focus';

interface TaskTableViewProps {
  columns: KanbanColumn[];
  tasks: TaskItem[];
  canEdit: boolean;
  onOpenTask: (task: TaskItem) => void;
  onUpdateTask: (taskId: string, payload: UpdateTaskPayload) => Promise<unknown>;
}

export function TaskTableView({
  columns,
  tasks,
  canEdit,
  onOpenTask,
  onUpdateTask,
}: TaskTableViewProps) {
  const [sortBy, setSortBy] = useState<SortField>('priority');
  const [sortAsc, setSortAsc] = useState(false);

  const columnOrder = useMemo(
    () => new Map(columns.map((c) => [c.id, c.position])),
    [columns]
  );

  const toggleSort = (field: SortField) => {
    if (sortBy === field) {
      setSortAsc((v) => !v);
    } else {
      setSortBy(field);
      setSortAsc(field === 'dueDate' || field === 'column');
    }
  };

  const sortedTasks = useMemo(() => {
    const list = tasks.slice();
    list.sort((a, b) => {
      let diff = 0;
      if (sortBy === 'priority') {
        diff = PRIORITY_META[a.priority].rank - PRIORITY_META[b.priority].rank;
      } else if (sortBy === 'dueDate') {
        const at = a.dueDate ? new Date(a.dueDate).getTime() : Number.MAX_SAFE_INTEGER;
        const bt = b.dueDate ? new Date(b.dueDate).getTime() : Number.MAX_SAFE_INTEGER;
        diff = at - bt;
      } else if (sortBy === 'column') {
        diff = (columnOrder.get(a.columnId) ?? 0) - (columnOrder.get(b.columnId) ?? 0);
      } else if (sortBy === 'focus') {
        diff = a.totalFocusSeconds - b.totalFocusSeconds;
      }
      return sortAsc ? diff : -diff;
    });
    return list;
  }, [columnOrder, sortAsc, sortBy, tasks]);

  const sortedColumns = useMemo(
    () => columns.slice().sort((a, b) => a.position - b.position),
    [columns]
  );

  return (
    <div className="flex-1 overflow-auto p-3.5 sm:p-6 pb-24">
      <div className="rounded-2xl border border-[#E6E4DF] bg-white overflow-x-auto shadow-xs">
        <table className="w-full min-w-[780px] text-left border-collapse">
          <thead>
            <tr className="border-b border-[#E6E4DF] bg-[#FAF9F6] text-[11px] font-semibold uppercase tracking-wider text-[#64635E]">
              <th className="py-3 px-4">Tarea</th>
              <th className="py-3 px-3">
                <button
                  type="button"
                  onClick={() => toggleSort('column')}
                  className="inline-flex items-center gap-1 hover:text-[#161614] cursor-pointer"
                >
                  Columna <ArrowUpDown className="h-3 w-3" />
                </button>
              </th>
              <th className="py-3 px-3">
                <button
                  type="button"
                  onClick={() => toggleSort('priority')}
                  className="inline-flex items-center gap-1 hover:text-[#161614] cursor-pointer"
                >
                  Prioridad <ArrowUpDown className="h-3 w-3" />
                </button>
              </th>
              <th className="py-3 px-3">Etiquetas</th>
              <th className="py-3 px-3">Progreso</th>
              <th className="py-3 px-3">
                <button
                  type="button"
                  onClick={() => toggleSort('dueDate')}
                  className="inline-flex items-center gap-1 hover:text-[#161614] cursor-pointer"
                >
                  Fecha límite <ArrowUpDown className="h-3 w-3" />
                </button>
              </th>
              <th className="py-3 px-3">
                <button
                  type="button"
                  onClick={() => toggleSort('focus')}
                  className="inline-flex items-center gap-1 hover:text-[#161614] cursor-pointer"
                >
                  Enfoque <ArrowUpDown className="h-3 w-3" />
                </button>
              </th>
              <th className="py-3 px-4 text-right">Responsable</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#F0EFEA] text-xs">
            {sortedTasks.length === 0 ? (
              <tr>
                <td colSpan={8} className="py-10 text-center text-[#64635E]">
                  No hay tareas que coincidan con los filtros actuales.
                </td>
              </tr>
            ) : (
              sortedTasks.map((task) => {
                const priority = PRIORITY_META[task.priority];
                const due = formatDueDate(task.dueDate);
                const subTotal = task.subtasks.length;
                const subDone = task.subtasks.filter((s) => s.completed).length;

                return (
                  <tr
                    key={task.id}
                    onClick={() => onOpenTask(task)}
                    className="hover:bg-[#F7F6F3] transition-colors cursor-pointer"
                  >
                    <td className="py-3 px-4 max-w-[260px]">
                      <div className="flex items-center gap-2 min-w-0">
                        <span className="font-semibold text-[#161614] truncate">{task.title}</span>
                        {task.isArchived ? <Badge tone="neutral">Archivada</Badge> : null}
                      </div>
                      {task._count.comments > 0 ? (
                        <span className="inline-flex items-center gap-1 text-[10px] text-[#7D7B75] mt-0.5 tabular-nums">
                          <MessageSquare className="h-2.5 w-2.5" />
                          {task._count.comments}
                        </span>
                      ) : null}
                    </td>
                    <td className="py-3 px-3" onClick={(e) => e.stopPropagation()}>
                      {canEdit ? (
                        <select
                          aria-label={`Columna de ${task.title}`}
                          value={task.columnId}
                          onChange={(e) =>
                            void onUpdateTask(task.id, { columnId: e.target.value })
                          }
                          className="h-7 px-2 rounded-lg border border-[#E6E4DF] bg-white text-[11px] font-medium text-[#161614] cursor-pointer"
                        >
                          {sortedColumns.map((col) => (
                            <option key={col.id} value={col.id}>
                              {col.title}
                            </option>
                          ))}
                        </select>
                      ) : (
                        <span className="text-[#52514C]">
                          {sortedColumns.find((c) => c.id === task.columnId)?.title ?? '—'}
                        </span>
                      )}
                    </td>
                    <td className="py-3 px-3">
                      <Badge tone={priority.tone}>
                        <span className={cn('h-1.5 w-1.5 rounded-full', priority.dot)} />
                        {priority.label}
                      </Badge>
                    </td>
                    <td className="py-3 px-3">
                      <div className="flex items-center gap-1 flex-wrap max-w-[160px]">
                        {task.labels.length === 0 ? (
                          <span className="text-[#9A9891]">—</span>
                        ) : (
                          task.labels.map(({ label }) => (
                            <span
                              key={label.id}
                              style={{
                                backgroundColor: `${label.color}18`,
                                color: label.color,
                                borderColor: `${label.color}35`,
                              }}
                              className="px-1.5 py-0.5 rounded-md text-[10px] font-semibold border whitespace-nowrap"
                            >
                              {label.name}
                            </span>
                          ))
                        )}
                      </div>
                    </td>
                    <td className="py-3 px-3 tabular-nums">
                      {subTotal > 0 ? (
                        <span className="inline-flex items-center gap-1 text-[11px] text-[#52514C] font-medium">
                          <CheckSquare className="h-3 w-3 text-[#0F766E]" />
                          {subDone}/{subTotal}
                        </span>
                      ) : (
                        <span className="text-[#9A9891]">—</span>
                      )}
                    </td>
                    <td className="py-3 px-3 tabular-nums">
                      {due ? (
                        <span
                          className={cn(
                            'text-[11px] font-medium',
                            due.isOverdue
                              ? 'text-[#B91C1C]'
                              : due.isToday
                                ? 'text-[#0F766E]'
                                : 'text-[#52514C]'
                          )}
                        >
                          {due.label}
                        </span>
                      ) : (
                        <span className="text-[#9A9891]">—</span>
                      )}
                    </td>
                    <td className="py-3 px-3 tabular-nums">
                      {task.totalFocusSeconds > 0 ? (
                        <span className="inline-flex items-center gap-1 text-[11px] text-[#0F766E] font-semibold">
                          <Timer className="h-3 w-3" />
                          {formatFocusSummary(task.totalFocusSeconds)}
                        </span>
                      ) : (
                        <span className="text-[#9A9891]">—</span>
                      )}
                    </td>
                    <td className="py-3 px-4">
                      <div className="flex justify-end">
                        {task.assignee ? (
                          <div className="inline-flex items-center gap-1.5">
                            <Avatar
                              name={task.assignee.name}
                              color={task.assignee.avatarColor}
                              avatarUrl={task.assignee.avatarUrl}
                              size="xs"
                            />
                            <span className="text-[11px] text-[#52514C] max-w-[100px] truncate">
                              {task.assignee.name}
                            </span>
                          </div>
                        ) : (
                          <span className="text-[#9A9891]">Sin asignar</span>
                        )}
                      </div>
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
