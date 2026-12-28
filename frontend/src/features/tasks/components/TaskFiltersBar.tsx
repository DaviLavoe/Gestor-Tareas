import { RotateCcw, Search } from 'lucide-react';
import { cn } from '../../../shared/utils/cn';
import type { BoardMember, TaskPriority } from '../../boards/types/board.types';
import type { DateFilterPreset, TaskFilters } from '../types/task.types';

interface TaskFiltersBarProps {
  filters: TaskFilters;
  onChange: (next: TaskFilters) => void;
  onReset: () => void;
  hasActiveFilters: boolean;
  members: BoardMember[];
}

const PRIORITY_OPTIONS: Array<{ value: TaskPriority | 'ALL'; label: string }> = [
  { value: 'ALL', label: 'Todas' },
  { value: 'URGENT', label: 'Urgente' },
  { value: 'HIGH', label: 'Alta' },
  { value: 'MEDIUM', label: 'Media' },
  { value: 'LOW', label: 'Baja' },
];

const DATE_OPTIONS: Array<{ value: DateFilterPreset; label: string }> = [
  { value: 'all', label: 'Cualquier fecha' },
  { value: 'overdue', label: 'Vencidas' },
  { value: 'today', label: 'Hoy' },
  { value: 'week', label: 'Próx. 7 días' },
];

export function TaskFiltersBar({
  filters,
  onChange,
  onReset,
  hasActiveFilters,
  members,
}: TaskFiltersBarProps) {
  return (
    <div className="px-6 py-2.5 border-b border-[#E6E4DF] bg-white/70 backdrop-blur-sm flex flex-wrap items-center gap-3">
      <div className="relative min-w-[200px] flex-1 max-w-xs">
        <Search className="h-3.5 w-3.5 text-[#9A9891] absolute left-2.5 top-1/2 -translate-y-1/2" />
        <input
          type="text"
          value={filters.search}
          onChange={(e) => onChange({ ...filters, search: e.target.value })}
          placeholder="Buscar tareas…"
          className="w-full h-8 pl-8 pr-3 rounded-lg bg-[#F7F6F3] border border-[#E6E4DF] text-xs text-[#161614] placeholder:text-[#9A9891] focus:outline-none focus:bg-white focus:ring-2 focus:ring-[#0F766E]/20 focus:border-[#0F766E]"
        />
      </div>

      <div className="flex items-center gap-1 bg-[#F1F0EC] p-0.5 rounded-lg border border-[#E6E4DF]">
        {PRIORITY_OPTIONS.map((opt) => (
          <button
            key={opt.value}
            type="button"
            onClick={() => onChange({ ...filters, priority: opt.value })}
            className={cn(
              'h-7 px-2.5 rounded-md text-[11px] font-medium transition-all duration-150 cursor-pointer',
              filters.priority === opt.value
                ? 'bg-white text-[#161614] shadow-xs'
                : 'text-[#64635E] hover:text-[#161614]'
            )}
          >
            {opt.label}
          </button>
        ))}
      </div>

      <select
        aria-label="Filtrar por fecha"
        value={filters.datePreset}
        onChange={(e) => onChange({ ...filters, datePreset: e.target.value as DateFilterPreset })}
        className="h-8 px-2.5 rounded-lg bg-white border border-[#E6E4DF] text-xs text-[#161614] focus:outline-none focus:ring-2 focus:ring-[#0F766E]/20"
      >
        {DATE_OPTIONS.map((opt) => (
          <option key={opt.value} value={opt.value}>
            {opt.label}
          </option>
        ))}
      </select>

      <select
        aria-label="Filtrar por responsable"
        value={filters.assigneeId}
        onChange={(e) => onChange({ ...filters, assigneeId: e.target.value })}
        className="h-8 px-2.5 rounded-lg bg-white border border-[#E6E4DF] text-xs text-[#161614] focus:outline-none focus:ring-2 focus:ring-[#0F766E]/20"
      >
        <option value="">Todos los responsables</option>
        {members.map((m) => (
          <option key={m.userId} value={m.userId}>
            {m.user.name}
          </option>
        ))}
      </select>

      {hasActiveFilters ? (
        <button
          type="button"
          onClick={onReset}
          className="inline-flex items-center gap-1 h-8 px-2.5 rounded-lg text-xs font-medium text-[#64635E] hover:text-[#161614] hover:bg-[#F1F0EC] cursor-pointer"
        >
          <RotateCcw className="h-3 w-3" />
          Limpiar
        </button>
      ) : null}
    </div>
  );
}
