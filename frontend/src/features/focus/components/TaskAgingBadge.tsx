import { Clock } from 'lucide-react';
import { cn } from '../../../shared/utils/cn';

interface TaskAgingBadgeProps {
  columnEnteredAt: string;
  isDoneColumn: boolean;
}

export function TaskAgingBadge({ columnEnteredAt, isDoneColumn }: TaskAgingBadgeProps) {
  if (isDoneColumn) return null;
  const hours = Math.floor((Date.now() - new Date(columnEnteredAt).getTime()) / 3600000);
  if (hours < 24) return null;

  const isStale = hours >= 48;
  const days = Math.floor(hours / 24);
  const label = days >= 1 ? `${days}d aquí` : `${hours}h aquí`;

  return (
    <span
      title={`Esta tarjeta lleva ${hours} horas en esta columna`}
      className={cn(
        'inline-flex items-center gap-1 px-1.5 py-0.5 rounded-md text-[10px] font-medium tabular-nums border',
        isStale
          ? 'bg-[#D97706]/10 text-[#B45309] border-[#D97706]/25'
          : 'bg-[#F1F0EC] text-[#64635E] border-[#E6E4DF]'
      )}
    >
      <Clock className="h-2.5 w-2.5" />
      {label}
    </span>
  );
}
