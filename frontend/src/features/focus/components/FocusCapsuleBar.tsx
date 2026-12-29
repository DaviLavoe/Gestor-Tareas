import { Radio, Square } from 'lucide-react';
import { Button } from '../../../shared/components/Button';
import { formatDuration } from '../../../shared/utils/date.utils';
import type { ActiveFocusSession, TaskItem } from '../../boards/types/board.types';

interface FocusCapsuleBarProps {
  task: TaskItem | null;
  session: ActiveFocusSession | null;
  elapsedSeconds: number;
  onStop: (taskId: string) => void;
  onOpenTask: (task: TaskItem) => void;
}

export function FocusCapsuleBar({
  task,
  session,
  elapsedSeconds,
  onStop,
  onOpenTask,
}: FocusCapsuleBarProps) {
  if (!task || !session) return null;

  const targetSeconds = session.targetMinutes * 60;
  const progress = Math.min(100, (elapsedSeconds / targetSeconds) * 100);

  return (
    <div className="fixed bottom-[max(1rem,env(safe-area-inset-bottom))] left-1/2 -translate-x-1/2 z-40 animate-pop-in w-[calc(100vw-1.5rem)] sm:w-auto sm:min-w-[340px] max-w-md">
      <div className="bg-[#161614] text-white rounded-2xl shadow-2xl border border-white/10 px-3.5 sm:px-4 py-2.5 flex items-center gap-3 sm:gap-4">
        <div className="flex items-center gap-2.5 min-w-0 flex-1">
          <span className="h-2.5 w-2.5 rounded-full bg-[#2DD4BF] animate-pulse shrink-0" />
          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-1.5 text-[10px] uppercase tracking-wider text-[#5EEAD4] font-semibold">
              <Radio className="h-3 w-3 shrink-0" />
              Enfoque en vivo
            </div>
            <button
              type="button"
              onClick={() => onOpenTask(task)}
              className="text-xs font-medium text-white truncate max-w-full block hover:underline text-left cursor-pointer"
            >
              {task.title}
            </button>
          </div>
        </div>

        <div className="text-right shrink-0">
          <div className="font-display font-bold text-base tabular-nums leading-none">
            {formatDuration(elapsedSeconds)}
          </div>
          <div className="text-[10px] text-[#9A9891] tabular-nums mt-0.5">
            meta {session.targetMinutes}:00
          </div>
        </div>

        <Button
          size="sm"
          variant="secondary"
          onClick={() => onStop(task.id)}
          className="bg-white/10 [@media(hover:hover)]:hover:bg-white/20 text-white border-white/15 shrink-0"
        >
          <Square className="h-3 w-3 fill-current" />
          <span className="hidden sm:inline">Finalizar</span>
        </Button>
      </div>
      <div className="h-0.5 mx-3 bg-white/10 rounded-full overflow-hidden -mt-0.5">
        <div
          className="h-full bg-[#2DD4BF] transition-all duration-500 ease-out"
          style={{ width: `${progress}%` }}
        />
      </div>
    </div>
  );
}
