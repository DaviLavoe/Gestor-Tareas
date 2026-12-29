import {
  Activity,
  CalendarDays,
  Kanban,
  Menu,
  Moon,
  Plus,
  Search,
  Sun,
  Table2,
  Users,
} from 'lucide-react';
import { Button } from '../../../shared/components/Button';
import { cn } from '../../../shared/utils/cn';
import { NotificationsPopover } from '../../notifications/components/NotificationsPopover';
import type { NotificationItem } from '../../notifications/types/notification.types';
import type { BoardDetail, BoardViewMode, PresenceUser } from '../types/board.types';
import { PresenceAvatars } from './PresenceAvatars';

interface BoardHeaderProps {
  board: BoardDetail;
  onlineUsers: PresenceUser[];
  alertCount: number;
  canEdit: boolean;
  viewMode: BoardViewMode;
  theme: 'light' | 'dark';
  onChangeView: (mode: BoardViewMode) => void;
  onToggleTheme: () => void;
  onOpenCommandPalette: () => void;
  onSelectNotification: (item: NotificationItem) => void;
  onOpenMenu: () => void;
  onOpenRadar: () => void;
  onOpenInvite: () => void;
  onOpenNewTask: () => void;
}

const VIEW_TABS: Array<{ id: BoardViewMode; label: string; icon: React.ReactNode }> = [
  { id: 'kanban', label: 'Kanban', icon: <Kanban className="h-3.5 w-3.5" /> },
  { id: 'calendar', label: 'Calendario', icon: <CalendarDays className="h-3.5 w-3.5" /> },
  { id: 'table', label: 'Tabla', icon: <Table2 className="h-3.5 w-3.5" /> },
];

export function BoardHeader({
  board,
  onlineUsers,
  alertCount,
  canEdit,
  viewMode,
  theme,
  onChangeView,
  onToggleTheme,
  onOpenCommandPalette,
  onSelectNotification,
  onOpenMenu,
  onOpenRadar,
  onOpenInvite,
  onOpenNewTask,
}: BoardHeaderProps) {
  return (
    <header className="px-3.5 sm:px-6 h-14 border-b border-[#E6E4DF] bg-white/95 backdrop-blur-sm flex items-center justify-between gap-2 sm:gap-3 shrink-0">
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
            <p className="hidden sm:block text-[11px] text-[#64635E] truncate">
              {board.description}
            </p>
          ) : null}
        </div>

        {/* View switcher */}
        <div
          role="tablist"
          aria-label="Vista del tablero"
          className="hidden sm:inline-flex items-center p-0.5 ml-2 rounded-lg bg-[#F1F0EC] border border-[#E6E4DF] shrink-0"
        >
          {VIEW_TABS.map((tab) => {
            const active = viewMode === tab.id;
            return (
              <button
                key={tab.id}
                role="tab"
                type="button"
                aria-selected={active}
                aria-label={`Vista ${tab.label}`}
                title={`Vista ${tab.label}`}
                onClick={() => onChangeView(tab.id)}
                className={cn(
                  'h-7 px-2 rounded-md text-[11px] font-medium inline-flex items-center gap-1.5 transition-all cursor-pointer',
                  active
                    ? 'bg-white text-[#161614] shadow-xs'
                    : 'text-[#64635E] hover:text-[#161614]'
                )}
              >
                {tab.icon}
                <span className="hidden xl:inline">{tab.label}</span>
              </button>
            );
          })}
        </div>
      </div>

      <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
        <div className="hidden 2xl:block">
          <PresenceAvatars users={onlineUsers} />
        </div>

        <button
          type="button"
          onClick={onOpenCommandPalette}
          aria-label="Abrir paleta de comandos"
          title="Comandos rápidos (Ctrl+K)"
          className="hidden md:inline-flex items-center gap-1.5 h-8 px-2.5 rounded-lg border border-[#E6E4DF] bg-[#F7F6F3] hover:bg-[#F0EFEA] text-[11px] text-[#64635E] cursor-pointer transition-colors shrink-0"
        >
          <Search className="h-3 w-3" />
          <kbd className="font-sans text-[10px] font-semibold">Ctrl+K</kbd>
        </button>

        <NotificationsPopover onSelectNotification={onSelectNotification} />

        <button
          type="button"
          onClick={onToggleTheme}
          aria-label={theme === 'dark' ? 'Cambiar a modo claro' : 'Cambiar a modo oscuro'}
          title={theme === 'dark' ? 'Modo claro' : 'Modo oscuro'}
          className="h-8 w-8 rounded-lg border border-[#E6E4DF] bg-white hover:bg-[#F0EFEA] text-[#52514C] hover:text-[#161614] flex items-center justify-center transition-colors cursor-pointer shrink-0"
        >
          {theme === 'dark' ? <Sun className="h-3.5 w-3.5" /> : <Moon className="h-3.5 w-3.5" />}
        </button>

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
