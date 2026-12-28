import { Activity, Plus, Users } from 'lucide-react';
import { Button } from '../../../shared/components/Button';
import type { BoardDetail, PresenceUser } from '../types/board.types';
import { PresenceAvatars } from './PresenceAvatars';

interface BoardHeaderProps {
  board: BoardDetail;
  onlineUsers: PresenceUser[];
  alertCount: number;
  canEdit: boolean;
  onOpenRadar: () => void;
  onOpenInvite: () => void;
  onOpenNewTask: () => void;
}

export function BoardHeader({
  board,
  onlineUsers,
  alertCount,
  canEdit,
  onOpenRadar,
  onOpenInvite,
  onOpenNewTask,
}: BoardHeaderProps) {
  return (
    <header className="px-6 h-14 border-b border-[#E6E4DF] bg-white flex items-center justify-between gap-4 shrink-0">
      <div className="min-w-0">
        <h1 className="text-lg font-bold text-[#161614] truncate leading-tight">{board.title}</h1>
        {board.description ? (
          <p className="text-[11px] text-[#64635E] truncate">{board.description}</p>
        ) : null}
      </div>

      <div className="flex items-center gap-2.5 shrink-0">
        <PresenceAvatars users={onlineUsers} />

        <Button variant="secondary" size="sm" onClick={onOpenRadar} className="relative">
          <Activity className="h-3.5 w-3.5 text-[#0F766E]" />
          <span className="hidden sm:inline">Flow Radar</span>
          {alertCount > 0 ? (
            <span className="ml-0.5 inline-flex items-center justify-center min-w-[18px] h-[18px] px-1 rounded-full bg-[#D97706] text-white text-[10px] font-bold tabular-nums">
              {alertCount}
            </span>
          ) : null}
        </Button>

        <Button variant="secondary" size="sm" onClick={onOpenInvite}>
          <Users className="h-3.5 w-3.5" />
          <span className="hidden sm:inline">Equipo ({board.members.length})</span>
        </Button>

        {canEdit ? (
          <Button size="sm" onClick={onOpenNewTask}>
            <Plus className="h-3.5 w-3.5" />
            Nueva tarea
          </Button>
        ) : null}
      </div>
    </header>
  );
}
