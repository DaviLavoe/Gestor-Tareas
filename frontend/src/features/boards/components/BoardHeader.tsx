import { Activity, Menu, Plus, Users } from 'lucide-react';
import { Button } from '../../../shared/components/Button';
import type { BoardDetail, PresenceUser } from '../types/board.types';
import { PresenceAvatars } from './PresenceAvatars';

interface BoardHeaderProps {
  board: BoardDetail;
  onlineUsers: PresenceUser[];
  alertCount: number;
  canEdit: boolean;
  onOpenMenu: () => void;
  onOpenRadar: () => void;
  onOpenInvite: () => void;
  onOpenNewTask: () => void;
}

export function BoardHeader({
  board,
  onlineUsers,
  alertCount,
  canEdit,
  onOpenMenu,
  onOpenRadar,
  onOpenInvite,
  onOpenNewTask,
}: BoardHeaderProps) {
  return (
    <header className="px-3.5 sm:px-6 h-14 border-b border-[#E6E4DF] bg-white/95 backdrop-blur-sm flex items-center justify-between gap-2.5 sm:gap-4 shrink-0">
      <div className="flex items-center gap-2 min-w-0 flex-1">
        <button
          type="button"
          onClick={onOpenMenu}
          aria-label="Abrir tableros"
          className="lg:hidden h-9 w-9 -ml-1 rounded-lg flex items-center justify-center text-[#161614] hover:bg-[#F0EFEA] active:scale-[0.96] transition-all cursor-pointer shrink-0"
        >
          <Menu className="h-5 w-5" />
        </button>

        <div className="min-w-0">
          <h1 className="text-[15px] sm:text-lg font-bold text-[#161614] truncate leading-tight">
            {board.title}
          </h1>
          {board.description ? (
            <p className="hidden sm:block text-[11px] text-[#64635E] truncate">{board.description}</p>
          ) : null}
        </div>
      </div>

      <div className="flex items-center gap-1.5 sm:gap-2.5 shrink-0">
        <div className="hidden md:block">
          <PresenceAvatars users={onlineUsers} />
        </div>

        <Button
          variant="secondary"
          size="sm"
          onClick={onOpenRadar}
          aria-label="Flow Radar"
          className="relative px-2 sm:px-2.5"
        >
          <Activity className="h-3.5 w-3.5 text-[#0F766E]" />
          <span className="hidden sm:inline">Flow Radar</span>
          {alertCount > 0 ? (
            <span className="inline-flex items-center justify-center min-w-[17px] h-[17px] px-1 rounded-full bg-[#D97706] text-white text-[10px] font-bold tabular-nums">
              {alertCount}
            </span>
          ) : null}
        </Button>

        <Button
          variant="secondary"
          size="sm"
          onClick={onOpenInvite}
          aria-label={`Equipo (${board.members.length})`}
          className="px-2 sm:px-2.5"
        >
          <Users className="h-3.5 w-3.5" />
          <span className="hidden sm:inline">Equipo ({board.members.length})</span>
        </Button>

        {canEdit ? (
          <Button
            size="sm"
            onClick={onOpenNewTask}
            aria-label="Nueva tarea"
            className="px-2.5 sm:px-3"
          >
            <Plus className="h-4 w-4 sm:h-3.5 sm:w-3.5" />
            <span className="hidden sm:inline">Nueva tarea</span>
          </Button>
        ) : null}
      </div>
    </header>
  );
}
