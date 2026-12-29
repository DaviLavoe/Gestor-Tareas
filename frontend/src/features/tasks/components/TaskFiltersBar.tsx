import { useState } from 'react';
import { RotateCcw, Search, SlidersHorizontal } from 'lucide-react';
import { cn } from '../../../shared/utils/cn';
import { pluralize } from '../../../shared/utils/date.utils';
import type { BoardMember, TaskPriority } from '../../boards/types/board.types';
import type { DateFilterPreset, TaskFilters } from '../types/task.types';

interface TaskFiltersBarProps {
  filters: TaskFilters;
  onChange: (next: TaskFilters) => void;
  onReset: () => void;
  hasActiveFilters: boolean;
  members: BoardMember[];
  totalCount: number;
  visibleCount: number;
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
  totalCount,
  visibleCount,
}: TaskFiltersBarProps) {
  const [mobileOpen, setMobileOpen] = useState(false);

  const activeAdvancedCount =
    (filters.priority !== 'ALL' ? 1 : 0) +
    (filters.datePreset !== 'all' ? 1 : 0) +
    (filters.assigneeId !== '' ? 1 : 0);

  const countLabel =
    hasActiveFilters && visibleCount !== totalCount
      ? `${visibleCount} de ${pluralize(totalCount, 'tarea', 'tareas')}`
      : pluralize(totalCount, 'tarea', 'tareas');

  return (
    <div className="px-3.5 sm:px-6 py-2.5 border-b border-[#E6E4DF] bg-white/80 backdrop-blur-sm space-y-2.5 shrink-0">
      {/* Row 1: Search + Mobile Filters toggle + Reconciled Count */}
      <div className="flex items-center gap-2 md:gap-3 flex-wrap">
        <div className="relative flex-1 min-w-[160px] md:max-w-[260px]">
          <Search className="h-3.5 w-3.5 text-[#9A9891] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            value={filters.search}
            onChange={(e) => onChange({ ...filters, search: e.target.value })}
            placeholder="Buscar tareas…"
            className="w-full h-9 md:h-8 pl-8.5 pr-3 rounded-xl md:rounded-lg bg-[#F7F6F3] border border-[#E6E4DF] text-base md:text-xs text-[#161614] placeholder:text-[#9A9891] focus:outline-none focus:bg-white focus:ring-2 focus:ring-[#0F766E]/20 focus:border-[#0F766E] transition-colors"
          />
        </div>

        {/* Mobile filter toggle button */}
        <button
          type="button"
          onClick={() => setMobileOpen((v) => !v)}
          aria-expanded={mobileOpen}
          className={cn(
            'md:hidden inline-flex items-center gap-1.5 h-9 px-3 rounded-xl border text-xs font-medium transition-colors cursor-pointer shrink-0',
            mobileOpen || activeAdvancedCount > 0
              ? 'bg-[#0F766E]/10 text-[#0F766E] border-[#0F766E]/25'
              : 'bg-white text-[#161614] border-[#E6E4DF]'
          )}
        >
          <SlidersHorizontal className="h-3.5 w-3.5" />
          Filtros
          {activeAdvancedCount > 0 ? (
            <span className="inline-flex items-center justify-center min-w-[16px] h-[16px] px-1 rounded-full bg-[#0F766E] text-white text-[10px] font-bold tabular-nums">
              {activeAdvancedCount}
            </span>
          ) : null}
        </button>

        {/* Desktop inline controls */}
        <div className="hidden md:flex items-center gap-2.5 flex-wrap">
          <div className="flex items-center gap-0.5 bg-[#F0EFEA] p-0.5 rounded-lg border border-[#E6E4DF]">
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
              className="inline-flex items-center gap-1 h-8 px-2.5 rounded-lg text-xs font-medium text-[#64635E] hover:text-[#161614] hover:bg-[#F0EFEA] cursor-pointer"
            >
              <RotateCcw className="h-3 w-3" />
              Limpiar
            </button>
          ) : null}
        </div>

        <span className="hidden xl:inline-flex ml-auto items-center px-2.5 py-1 rounded-lg bg-[#F7F6F3] border border-[#E6E4DF] text-[11px] font-medium text-[#64635E] tabular-nums">
          {countLabel}
        </span>
      </div>

      {/* Mobile collapsible filters panel */}
      {mobileOpen ? (
        <div className="md:hidden space-y-2.5 pt-1 animate-pop-in">
          <div className="flex items-center gap-1 overflow-x-auto no-scrollbar pb-0.5">
            {PRIORITY_OPTIONS.map((opt) => (
              <button
                key={opt.value}
                type="button"
                onClick={() => onChange({ ...filters, priority: opt.value })}
                className={cn(
                  'h-8 px-3 rounded-lg text-xs font-medium border whitespace-nowrap shrink-0 transition-all cursor-pointer',
                  filters.priority === opt.value
                    ? 'bg-[#0F766E] text-white border-transparent'
                    : 'bg-white text-[#64635E] border-[#E6E4DF]'
                )}
              >
                {opt.label}
              </button>
            ))}
          </div>

          <div className="grid grid-cols-2 gap-2">
            <select
              aria-label="Filtrar por fecha"
              value={filters.datePreset}
              onChange={(e) => onChange({ ...filters, datePreset: e.target.value as DateFilterPreset })}
              className="w-full h-9 px-2.5 rounded-xl bg-white border border-[#E6E4DF] text-xs text-[#161614]"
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
              className="w-full h-9 px-2.5 rounded-xl bg-white border border-[#E6E4DF] text-xs text-[#161614]"
            >
              <option value="">Responsable: Todos</option>
              {members.map((m) => (
                <option key={m.userId} value={m.userId}>
                  {m.user.name}
                </option>
              ))}
            </select>
          </div>

          <div className="flex items-center justify-between pt-0.5">
            <span className="text-[11px] font-medium text-[#64635E] tabular-nums">{countLabel}</span>
            {hasActiveFilters ? (
              <button
                type="button"
                onClick={onReset}
                className="inline-flex items-center gap-1 text-xs font-medium text-[#0F766E] cursor-pointer"
              >
                <RotateCcw className="h-3 w-3" />
                Limpiar filtros
              </button>
            ) : null}
          </div>
        </div>
      ) : null}
    </div>
  );
}
