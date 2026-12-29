import { KeyRound, Layers3, LogOut, Plus, Trash2, X } from 'lucide-react';
import { Avatar } from '../../../shared/components/Avatar';
import { cn } from '../../../shared/utils/cn';
import { pluralize } from '../../../shared/utils/date.utils';
import type { PublicUser } from '../../auth/types/auth.types';
import type { BoardSummary } from '../types/board.types';

interface BoardSidebarProps {
  user: PublicUser;
  boards: BoardSummary[];
  activeBoardId: string | null;
  mobileOpen: boolean;
  onCloseMobile: () => void;
  onSelectBoard: (id: string) => void;
  onOpenCreate: () => void;
  onDeleteBoard: (id: string) => void;
  onChangePassword: () => void;
  onLogout: () => void;
}

export function BoardSidebar({
  user,
  boards,
  activeBoardId,
  mobileOpen,
  onCloseMobile,
  onSelectBoard,
  onOpenCreate,
  onDeleteBoard,
  onChangePassword,
  onLogout,
}: BoardSidebarProps) {
  const sidebarContent = (
    <div className="flex flex-col h-full bg-[#FAF9F6] border-r border-[#E6E4DF]">
      <div className="px-4 h-14 border-b border-[#E6E4DF] flex items-center justify-between gap-2 shrink-0">
        <div className="flex items-center gap-2.5 min-w-0">
          <div className="h-8 w-8 rounded-lg bg-[#0F766E] flex items-center justify-center text-white shrink-0 shadow-[0_1px_2px_rgba(15,118,110,0.28)]">
            <Layers3 className="h-4 w-4" />
          </div>
          <span className="font-display font-bold text-base tracking-tight text-[#161614] truncate">
            Kinetik
          </span>
        </div>
        <button
          type="button"
          onClick={onCloseMobile}
          aria-label="Cerrar menú"
          className="lg:hidden p-1.5 rounded-lg text-[#64635E] hover:text-[#161614] hover:bg-[#F0EFEA] cursor-pointer"
        >
          <X className="h-4 w-4" />
        </button>
      </div>

      <div className="p-3 flex-1 overflow-y-auto overscroll-contain space-y-2">
        <div className="flex items-center justify-between px-2 py-1">
          <span className="text-[11px] font-semibold uppercase tracking-[0.06em] text-[#7D7B75]">
            Tableros
          </span>
          <button
            type="button"
            onClick={() => {
              onCloseMobile();
              onOpenCreate();
            }}
            aria-label="Crear tablero"
            className="p-1.5 rounded-lg text-[#64635E] hover:text-[#0F766E] hover:bg-[#0F766E]/10 transition-colors cursor-pointer"
          >
            <Plus className="h-4 w-4" />
          </button>
        </div>

        {boards.length === 0 ? (
          <button
            type="button"
            onClick={() => {
              onCloseMobile();
              onOpenCreate();
            }}
            className="w-full p-3.5 rounded-xl border border-dashed border-[#D3D0C7] text-xs font-medium text-[#64635E] hover:border-[#0F766E]/50 hover:text-[#0F766E] transition-colors cursor-pointer"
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
                    'group relative flex items-center justify-between gap-2 px-3 py-2.5 rounded-xl transition-all duration-150 cursor-pointer',
                    isActive
                      ? 'bg-white text-[#161614] border border-[#E6E4DF] shadow-[0_1px_2px_rgba(22,22,20,0.04)]'
                      : 'text-[#52514C] border border-transparent [@media(hover:hover)]:hover:bg-[#F0EFEA]/80 [@media(hover:hover)]:hover:text-[#161614]'
                  )}
                  onClick={() => {
                    onSelectBoard(board.id);
                    onCloseMobile();
                  }}
                >
                  {isActive ? (
                    <span className="absolute left-0 top-2.5 bottom-2.5 w-[3px] rounded-r-full bg-[#0F766E]" />
                  ) : null}
                  <div className="min-w-0 flex-1 pl-0.5">
                    <p className={cn('text-[13px] truncate', isActive ? 'font-bold text-[#0F766E]' : 'font-semibold')}>
                      {board.title}
                    </p>
                    <p className="text-[11px] text-[#7D7B75] tabular-nums mt-0.5">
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
                      className={cn(
                        'p-1.5 rounded-lg text-[#9A9891] hover:text-[#B91C1C] hover:bg-[#DC2626]/10 transition-all cursor-pointer shrink-0',
                        '[@media(hover:hover)]:opacity-0 [@media(hover:hover)]:group-hover:opacity-100'
                      )}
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

      <div className="p-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] border-t border-[#E6E4DF] bg-white/60 flex items-center justify-between gap-2 shrink-0">
        <div className="flex items-center gap-2.5 min-w-0">
          <Avatar name={user.name} color={user.avatarColor} avatarUrl={user.avatarUrl} size="md" />
          <div className="min-w-0">
            <p className="text-xs font-semibold text-[#161614] truncate">{user.name}</p>
            <p className="text-[11px] text-[#7D7B75] truncate">{user.email}</p>
          </div>
        </div>
        <div className="flex items-center gap-0.5 shrink-0">
          <button
            type="button"
            onClick={() => {
              onCloseMobile();
              onChangePassword();
            }}
            title="Actualizar contraseña"
            aria-label="Actualizar contraseña"
            className="p-2 rounded-lg text-[#64635E] hover:text-[#0F766E] hover:bg-[#0F766E]/8 transition-colors cursor-pointer shrink-0"
          >
            <KeyRound className="h-4 w-4" />
          </button>
          <button
            type="button"
            onClick={onLogout}
            title="Cerrar sesión"
            aria-label="Cerrar sesión"
            className="p-2 rounded-lg text-[#64635E] hover:text-[#B91C1C] hover:bg-[#DC2626]/8 transition-colors cursor-pointer shrink-0"
          >
            <LogOut className="h-4 w-4" />
          </button>
        </div>
      </div>
    </div>
  );

  return (
    <>
      {/* Desktop persistent sidebar */}
      <aside className="hidden lg:block w-[260px] shrink-0 h-dvh">
        {sidebarContent}
      </aside>

      {/* Mobile slide-over drawer */}
      {mobileOpen ? (
        <div
          className="fixed inset-0 z-50 lg:hidden flex bg-[#161614]/40 backdrop-blur-[2px] animate-fade-in"
          onMouseDown={(e) => {
            if (e.target === e.currentTarget) onCloseMobile();
          }}
        >
          <aside className="w-[min(82vw,300px)] h-dvh shadow-2xl animate-slide-in-left">
            {sidebarContent}
          </aside>
        </div>
      ) : null}
    </>
  );
}
