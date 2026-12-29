import { useEffect, useMemo, useState } from 'react';
import {
  Activity,
  Archive,
  CalendarDays,
  Download,
  Kanban,
  KeyRound,
  Layers3,
  Moon,
  Plus,
  Search,
  Sun,
  Table2,
  X,
} from 'lucide-react';
import { cn } from '../../../shared/utils/cn';
import type { BoardSummary, BoardViewMode, TaskItem } from '../types/board.types';

interface PaletteItem {
  id: string;
  section: 'Acciones rápidas' | 'Tableros' | 'Tareas';
  title: string;
  subtitle?: string;
  icon: React.ReactNode;
  onSelect: () => void;
}

interface CommandPaletteModalProps {
  open: boolean;
  onClose: () => void;
  boards: BoardSummary[];
  tasks: TaskItem[];
  theme: 'light' | 'dark';
  showArchived: boolean;
  canEdit: boolean;
  hasActiveBoard: boolean;
  onNewTask: () => void;
  onNewBoard: () => void;
  onChangeView: (view: BoardViewMode) => void;
  onToggleTheme: () => void;
  onOpenRadar: () => void;
  onExportCsv: () => void;
  onToggleArchived: () => void;
  onChangePassword: () => void;
  onSelectBoard: (boardId: string) => void;
  onSelectTask: (taskId: string) => void;
}

export function CommandPaletteModal({
  open,
  onClose,
  boards,
  tasks,
  theme,
  showArchived,
  canEdit,
  hasActiveBoard,
  onNewTask,
  onNewBoard,
  onChangeView,
  onToggleTheme,
  onOpenRadar,
  onExportCsv,
  onToggleArchived,
  onChangePassword,
  onSelectBoard,
  onSelectTask,
}: CommandPaletteModalProps) {
  const [query, setQuery] = useState('');
  const [selectedIndex, setSelectedIndex] = useState(0);

  useEffect(() => {
    if (open) {
      setQuery('');
      setSelectedIndex(0);
    }
  }, [open]);

  const items = useMemo<PaletteItem[]>(() => {
    const actions: PaletteItem[] = [];
    if (hasActiveBoard && canEdit) {
      actions.push({
        id: 'action-new-task',
        section: 'Acciones rápidas',
        title: 'Nueva tarea',
        subtitle: 'Crear una tarjeta en el tablero actual',
        icon: <Plus className="h-4 w-4 text-[#0F766E]" />,
        onSelect: onNewTask,
      });
    }
    actions.push({
      id: 'action-new-board',
      section: 'Acciones rápidas',
      title: 'Nuevo tablero',
      subtitle: 'Elegir una plantilla Kanban, Scrum, Estudio o Roadmap',
      icon: <Layers3 className="h-4 w-4 text-[#0F766E]" />,
      onSelect: onNewBoard,
    });
    if (hasActiveBoard) {
      actions.push(
        {
          id: 'action-view-kanban',
          section: 'Acciones rápidas',
          title: 'Cambiar a vista Kanban',
          icon: <Kanban className="h-4 w-4 text-[#64635E]" />,
          onSelect: () => onChangeView('kanban'),
        },
        {
          id: 'action-view-calendar',
          section: 'Acciones rápidas',
          title: 'Cambiar a vista Calendario',
          icon: <CalendarDays className="h-4 w-4 text-[#64635E]" />,
          onSelect: () => onChangeView('calendar'),
        },
        {
          id: 'action-view-table',
          section: 'Acciones rápidas',
          title: 'Cambiar a vista Tabla',
          icon: <Table2 className="h-4 w-4 text-[#64635E]" />,
          onSelect: () => onChangeView('table'),
        },
        {
          id: 'action-radar',
          section: 'Acciones rápidas',
          title: 'Abrir Flow Radar y Analíticas',
          icon: <Activity className="h-4 w-4 text-[#0F766E]" />,
          onSelect: onOpenRadar,
        },
        {
          id: 'action-csv',
          section: 'Acciones rápidas',
          title: 'Exportar tablero a CSV',
          icon: <Download className="h-4 w-4 text-[#64635E]" />,
          onSelect: onExportCsv,
        },
        {
          id: 'action-archived',
          section: 'Acciones rápidas',
          title: showArchived ? 'Ocultar tareas archivadas' : 'Mostrar tareas archivadas',
          icon: <Archive className="h-4 w-4 text-[#64635E]" />,
          onSelect: onToggleArchived,
        }
      );
    }
    actions.push({
      id: 'action-change-password',
      section: 'Acciones rápidas',
      title: 'Actualizar mi contraseña',
      subtitle: 'Enviar código de verificación de 6 dígitos a tu correo',
      icon: <KeyRound className="h-4 w-4 text-[#0F766E]" />,
      onSelect: onChangePassword,
    });
    actions.push({
      id: 'action-theme',
      section: 'Acciones rápidas',
      title: theme === 'dark' ? 'Cambiar a Modo Claro' : 'Cambiar a Modo Oscuro',
      icon:
        theme === 'dark' ? (
          <Sun className="h-4 w-4 text-[#D97706]" />
        ) : (
          <Moon className="h-4 w-4 text-[#64635E]" />
        ),
      onSelect: onToggleTheme,
    });

    const boardItems: PaletteItem[] = boards.map((b) => ({
      id: `board-${b.id}`,
      section: 'Tableros',
      title: b.title,
      subtitle: b.description ?? `${b.taskCount} tareas`,
      icon: <Layers3 className="h-4 w-4 text-[#64635E]" />,
      onSelect: () => onSelectBoard(b.id),
    }));

    const taskItems: PaletteItem[] = tasks.slice(0, 60).map((t) => ({
      id: `task-${t.id}`,
      section: 'Tareas',
      title: t.title,
      subtitle: t.isArchived ? 'Archivada' : t.description ?? undefined,
      icon: <Search className="h-3.5 w-3.5 text-[#9A9891]" />,
      onSelect: () => onSelectTask(t.id),
    }));

    const q = query.trim().toLowerCase();
    const combined = [...actions, ...boardItems, ...taskItems];
    if (!q) return combined.slice(0, 18);
    return combined
      .filter(
        (item) =>
          item.title.toLowerCase().includes(q) || (item.subtitle?.toLowerCase().includes(q) ?? false)
      )
      .slice(0, 20);
  }, [
    boards,
    canEdit,
    hasActiveBoard,
    onChangePassword,
    onChangeView,
    onExportCsv,
    onNewBoard,
    onNewTask,
    onOpenRadar,
    onSelectBoard,
    onSelectTask,
    onToggleArchived,
    onToggleTheme,
    query,
    showArchived,
    tasks,
    theme,
  ]);

  useEffect(() => {
    setSelectedIndex(0);
  }, [query]);

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        onClose();
      } else if (e.key === 'ArrowDown') {
        e.preventDefault();
        setSelectedIndex((i) => Math.min(items.length - 1, i + 1));
      } else if (e.key === 'ArrowUp') {
        e.preventDefault();
        setSelectedIndex((i) => Math.max(0, i - 1));
      } else if (e.key === 'Enter' && items[selectedIndex]) {
        e.preventDefault();
        const chosen = items[selectedIndex];
        onClose();
        chosen.onSelect();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [items, onClose, open, selectedIndex]);

  if (!open) return null;

  const sections: Array<PaletteItem['section']> = ['Acciones rápidas', 'Tableros', 'Tareas'];

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Paleta de comandos"
      className="fixed inset-0 z-[60] flex items-start justify-center pt-[12vh] px-4 bg-[#161614]/45 backdrop-blur-[2px] animate-fade-in"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="w-full max-w-lg rounded-2xl bg-white border border-[#E6E4DF] shadow-2xl overflow-hidden animate-pop-in">
        <div className="flex items-center gap-2.5 px-4 h-12 border-b border-[#E6E4DF]">
          <Search className="h-4 w-4 text-[#9A9891] shrink-0" />
          <input
            autoFocus
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Buscar acciones, tableros o tareas…"
            className="flex-1 bg-transparent text-sm text-[#161614] placeholder:text-[#9A9891] focus:outline-none border-none"
          />
          <button
            type="button"
            onClick={onClose}
            aria-label="Cerrar paleta"
            className="p-1 rounded-md text-[#64635E] hover:bg-[#F0EFEA] cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="max-h-[55vh] overflow-y-auto p-2 space-y-2">
          {items.length === 0 ? (
            <p className="py-8 text-center text-xs text-[#64635E]">
              Sin resultados para "{query}"
            </p>
          ) : (
            sections.map((section) => {
              const sectionItems = items
                .map((item, globalIdx) => ({ item, globalIdx }))
                .filter((x) => x.item.section === section);
              if (sectionItems.length === 0) return null;
              return (
                <div key={section} className="space-y-0.5">
                  <p className="px-2.5 py-1 text-[10px] font-semibold uppercase tracking-wider text-[#7D7B75]">
                    {section}
                  </p>
                  {sectionItems.map(({ item, globalIdx }) => (
                    <button
                      key={item.id}
                      type="button"
                      onMouseEnter={() => setSelectedIndex(globalIdx)}
                      onClick={() => {
                        onClose();
                        item.onSelect();
                      }}
                      className={cn(
                        'w-full flex items-center gap-3 px-2.5 py-2 rounded-xl text-left transition-colors cursor-pointer',
                        selectedIndex === globalIdx
                          ? 'bg-[#0F766E]/10 text-[#161614]'
                          : 'text-[#52514C] hover:bg-[#F7F6F3]'
                      )}
                    >
                      <span className="shrink-0">{item.icon}</span>
                      <div className="min-w-0 flex-1">
                        <p className="text-xs font-semibold text-[#161614] truncate">{item.title}</p>
                        {item.subtitle ? (
                          <p className="text-[11px] text-[#64635E] truncate">{item.subtitle}</p>
                        ) : null}
                      </div>
                    </button>
                  ))}
                </div>
              );
            })
          )}
        </div>

        <div className="px-4 py-2 border-t border-[#E6E4DF] bg-[#FAF9F6] flex items-center justify-between text-[10px] text-[#7D7B75]">
          <span>↑↓ Navegar · Enter Ejecutar</span>
          <span>Esc Cerrar</span>
        </div>
      </div>
    </div>
  );
}
