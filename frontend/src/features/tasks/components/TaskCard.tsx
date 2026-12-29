import { useSortable } from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import { Archive, Calendar, CheckSquare, Link2, MessageSquare, Radio, Timer } from 'lucide-react';
import { Avatar } from '../../../shared/components/Avatar';
import { Badge } from '../../../shared/components/Badge';
import { cn } from '../../../shared/utils/cn';
import { formatDueDate, formatFocusSummary } from '../../../shared/utils/date.utils';
import type { PresenceUser, TaskItem } from '../../boards/types/board.types';
import { TaskAgingBadge } from '../../focus/components/TaskAgingBadge';
import { PRIORITY_META } from '../types/task.types';

interface TaskCardProps {
  task: TaskItem;
  isDoneColumn: boolean;
  editingUser?: PresenceUser;
  onOpen: (task: TaskItem) => void;
  overlay?: boolean;
}

export function TaskCard({
  task,
  isDoneColumn,
  editingUser,
  onOpen,
  overlay = false,
}: TaskCardProps) {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({
    id: task.id,
    disabled: overlay,
  });

  const style = overlay
    ? undefined
    : {
        transform: CSS.Transform.toString(transform),
        transition,
      };

  const priority = PRIORITY_META[task.priority];
  const due = formatDueDate(task.dueDate);
  const activeFocus = task.focusSessions[0];
  const isBlocked = task.blockedBy.length > 0 && !isDoneColumn && !task.isArchived;
  const subtaskTotal = task.subtasks.length;
  const subtaskDone = task.subtasks.filter((s) => s.completed).length;

  return (
    <div
      ref={overlay ? undefined : setNodeRef}
      style={style}
      {...(overlay ? {} : attributes)}
      {...(overlay ? {} : listeners)}
      data-testid={`task-card-${task.id}`}
      onClick={() => onOpen(task)}
      className={cn(
        'group rounded-xl bg-white border p-3.5 cursor-pointer select-none',
        'shadow-[0_1px_2px_rgba(22,22,20,0.04)] transition-all duration-150 ease-out',
        '[@media(hover:hover)]:hover:border-[#D3D0C7] [@media(hover:hover)]:hover:shadow-[0_6px_16px_rgba(22,22,20,0.06)] active:scale-[0.99]',
        isDragging && 'opacity-35',
        overlay && 'shadow-2xl rotate-[1.5deg] border-[#0F766E]/45 cursor-grabbing',
        task.isArchived && 'opacity-70 border-dashed',
        activeFocus ? 'border-[#0F766E]/50 focus-card-pulse' : 'border-[#E6E4DF]'
      )}
    >
      <div className="flex items-center justify-between gap-2 mb-2">
        <div className="flex items-center gap-1.5 flex-wrap">
          <Badge tone={priority.tone}>
            <span className={cn('h-1.5 w-1.5 rounded-full', priority.dot)} />
            {priority.label}
          </Badge>
          {task.isArchived ? (
            <Badge tone="neutral">
              <Archive className="h-2.5 w-2.5" />
              Archivada
            </Badge>
          ) : null}
        </div>
        <div className="flex items-center gap-1">
          {activeFocus ? (
            <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded-md bg-[#0F766E]/10 text-[#0F766E] text-[10px] font-semibold">
              <Radio className="h-2.5 w-2.5 animate-pulse" />
              En vivo
            </span>
          ) : null}
          {isBlocked ? (
            <span
              title={`Bloqueada por ${task.blockedBy.length} tarea(s)`}
              className="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded-md bg-[#DC2626]/10 text-[#B91C1C] text-[10px] font-semibold"
            >
              <Link2 className="h-2.5 w-2.5" />
              {task.blockedBy.length}
            </span>
          ) : null}
        </div>
      </div>

      {task.labels.length > 0 ? (
        <div className="flex items-center gap-1 flex-wrap mb-2">
          {task.labels.map(({ label }) => (
            <span
              key={label.id}
              style={{
                backgroundColor: `${label.color}18`,
                color: label.color,
                borderColor: `${label.color}35`,
              }}
              className="px-1.5 py-0.5 rounded-md text-[10px] font-semibold border leading-none"
            >
              {label.name}
            </span>
          ))}
        </div>
      ) : null}

      <h4 className="text-[13.5px] font-semibold text-[#161614] leading-snug line-clamp-2">
        {task.title}
      </h4>

      {task.description ? (
        <p className="text-xs text-[#64635E] mt-1.5 line-clamp-2 leading-relaxed">
          {task.description}
        </p>
      ) : null}

      {editingUser ? (
        <div className="mt-2 inline-flex items-center gap-1.5 text-[10px] text-[#0F766E] font-medium">
          <span className="h-1.5 w-1.5 rounded-full bg-[#0F766E] animate-pulse" />
          {editingUser.name} está editando…
        </div>
      ) : null}

      <div className="flex items-center justify-between gap-2 mt-3 pt-2.5 border-t border-[#F0EFEA]">
        <div className="flex items-center gap-1.5 flex-wrap">
          {due ? (
            <span
              className={cn(
                'inline-flex items-center gap-1 px-1.5 py-0.5 rounded-md text-[10px] font-medium tabular-nums',
                due.isOverdue && !isDoneColumn
                  ? 'bg-[#DC2626]/10 text-[#B91C1C]'
                  : due.isToday
                    ? 'bg-[#0F766E]/10 text-[#0F766E]'
                    : 'text-[#64635E] bg-[#F7F6F3]'
              )}
            >
              <Calendar className="h-2.5 w-2.5" />
              {due.label}
            </span>
          ) : null}

          {!task.isArchived ? (
            <TaskAgingBadge columnEnteredAt={task.columnEnteredAt} isDoneColumn={isDoneColumn} />
          ) : null}

          {subtaskTotal > 0 ? (
            <span
              title="Progreso de subtareas"
              className={cn(
                'inline-flex items-center gap-0.5 text-[10px] font-semibold tabular-nums',
                subtaskDone === subtaskTotal ? 'text-[#0F766E]' : 'text-[#64635E]'
              )}
            >
              <CheckSquare className="h-2.5 w-2.5" />
              {subtaskDone}/{subtaskTotal}
            </span>
          ) : null}

          {task._count.comments > 0 ? (
            <span
              title="Comentarios"
              className="inline-flex items-center gap-0.5 text-[10px] text-[#64635E] font-medium tabular-nums"
            >
              <MessageSquare className="h-2.5 w-2.5" />
              {task._count.comments}
            </span>
          ) : null}

          {task.totalFocusSeconds > 0 ? (
            <span
              title="Tiempo total en Focus Capsule"
              className="inline-flex items-center gap-0.5 text-[10px] text-[#0F766E] font-semibold tabular-nums"
            >
              <Timer className="h-2.5 w-2.5" />
              {formatFocusSummary(task.totalFocusSeconds)}
            </span>
          ) : null}
        </div>

        <div className="flex items-center -space-x-1.5 shrink-0">
          {activeFocus ? (
            <Avatar
              name={activeFocus.user.name}
              color={activeFocus.user.avatarColor}
              avatarUrl={activeFocus.user.avatarUrl}
              size="xs"
              title={`${activeFocus.user.name} en enfoque`}
              className="ring-[#0F766E]"
            />
          ) : null}
          {task.assignee && task.assignee.id !== activeFocus?.userId ? (
            <Avatar
              name={task.assignee.name}
              color={task.assignee.avatarColor}
              avatarUrl={task.assignee.avatarUrl}
              size="xs"
              title={`Asignada a ${task.assignee.name}`}
            />
          ) : null}
        </div>
      </div>
    </div>
  );
}
