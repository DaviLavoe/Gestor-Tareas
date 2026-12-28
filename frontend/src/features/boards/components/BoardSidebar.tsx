import { Layers3, LogOut, Plus, Trash2 } from 'lucide-react';
import { Avatar } from '../../../shared/components/Avatar';
import { cn } from '../../../shared/utils/cn';
import { pluralize } from '../../../shared/utils/date.utils';
import type { PublicUser } from '../../auth/types/auth.types';
import type { BoardSummary } from '../types/board.types';

interface BoardSidebarProps {
  user: PublicUser;
  boards: BoardSummary[];
  activeBoardId: string | null;
  onSelectBoard: (id: string) => void;
  onOpenCreate: () => void;
  onDeleteBoard: (id: string) => void;
  onLogout: () => void;
}

export function BoardSidebar({
  user,
  boards,
  activeBoardId,
  onSelectBoard,
  onOpenCreate,
  onDeleteBoard,
  onLogout,
}: BoardSidebarProps) {
  return (
    <aside className="w-[250px] shrink-0 bg-white border-r border-[#E6E4DF] flex flex-col h-screen">
      <div className="px-4 h-14 border-b border-[#E6E4DF] flex items-center gap-2.5">
        <div className="h-8 w-8 rounded-lg bg-[#0F766E] flex items-center justify-center text-white shrink-0">
          <Layers3 className="h-4 w-4" />
        </div>
        <span className="font-display font-bold text-base tracking-tight text-[#161614]">
          Kinetik
        </span>
      </div>

      <div className="p-3 flex-1 overflow-y-auto space-y-2">
        <div className="flex items-center justify-between px-2 py-1">
          <span className="text-[11px] font-semibold uppercase tracking-wider text-[#7D7B75]">
            Tableros
          </span>
          <button
            type="button"
            onClick={onOpenCreate}
            aria-label="Crear tablero"
            className="p-1 rounded-md text-[#64635E] hover:text-[#0F766E] hover:bg-[#0F766E]/10 transition-colors cursor-pointer"
          >
            <Plus className="h-3.5 w-3.5" />
          </button>
        </div>

        {boards.length === 0 ? (
          <button
            type="button"
            onClick={onOpenCreate}
            className="w-full p-3 rounded-xl border border-dashed border-[#D5D2CA] text-xs text-[#64635E] hover:border-[#0F766E]/50 hover:text-[#0F766E] cursor-pointer"
          >
            + Crear tu primer tablero
          </button>
        ) : (
          <nav className="space-y-1">
            {boards.map((board) => {
              const isActive = board.id === activeBoardId;
              return (
                <div
                  key={board.id}
                  className={cn(
                    'group flex items-center justify-between gap-2 px-2.5 py-2 rounded-xl transition-colors cursor-pointer',
                    isActive
                      ? 'bg-[#0F766E]/10 text-[#0F766E]'
                      : 'text-[#52514C] hover:bg-[#F7F6F3] hover:text-[#161614]'
                  )}
                  onClick={() => onSelectBoard(board.id)}
                >
                  <div className="min-w-0 flex-1">
                    <p className="text-[13px] font-semibold truncate">{board.title}</p>
                    <p className="text-[10px] opacity-75 tabular-nums">
                      {pluralize(board.taskCount, 'tarea', 'tareas')} ·{' '}
                      {pluralize(board.memberCount, 'miembro', 'miembros')}
                    </p>
                  </div>
                  {board.myRole === 'OWNER' ? (
                    <button
                      type="button"
                      title="Eliminar tablero"
                      aria-label={`Eliminar tablero ${board.title}`}
                      onClick={(e) => {
                        e.stopPropagation();
                        if (window.confirm(`¿Eliminar "${board.title}" y todas sus tareas?`)) {
                          onDeleteBoard(board.id);
                        }
                      }}
                      className="opacity-0 group-hover:opacity-100 p-1 rounded-md text-[#9A9891] hover:text-[#B91C1C] hover:bg-[#DC2626]/10 transition-all cursor-pointer"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  ) : null}
                </div>
              );
            })}
          </nav>
        )}
      </div>

      <div className="p-3 border-t border-[#E6E4DF] flex items-center justify-between gap-2">
        <div className="flex items-center gap-2.5 min-w-0">
          <Avatar name={user.name} color={user.avatarColor} size="md" />
          <div className="min-w-0">
            <p className="text-xs font-semibold text-[#161614] truncate">{user.name}</p>
            <p className="text-[10px] text-[#7D7B75] truncate">{user.email}</p>
          </div>
        </div>
        <button
          type="button"
          onClick={onLogout}
          title="Cerrar sesión"
          aria-label="Cerrar sesión"
          className="p-1.5 rounded-lg text-[#64635E] hover:text-[#B91C1C] hover:bg-[#DC2626]/8 transition-colors cursor-pointer shrink-0"
        >
          <LogOut className="h-4 w-4" />
        </button>
      </div>
    </aside>
  );
}
