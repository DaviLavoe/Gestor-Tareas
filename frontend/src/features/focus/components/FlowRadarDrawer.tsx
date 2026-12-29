import { useState } from 'react';
import {
  Activity,
  AlertTriangle,
  BarChart3,
  Clock,
  Download,
  Flame,
  Link2,
  Radio,
  RefreshCw,
  Trophy,
  X,
} from 'lucide-react';
import { Avatar } from '../../../shared/components/Avatar';
import { Badge } from '../../../shared/components/Badge';
import { cn } from '../../../shared/utils/cn';
import { formatFocusSummary, formatRelativeOrAbsolute } from '../../../shared/utils/date.utils';
import type { BoardRadarData } from '../types/focus.types';

interface FlowRadarDrawerProps {
  open: boolean;
  onClose: () => void;
  radar: BoardRadarData | null;
  loading: boolean;
  onRefresh: () => void;
  onExportCsv: () => void;
  onSelectTask: (taskId: string) => void;
}

const PRIORITY_BARS = [
  { key: 'URGENT', label: 'Urgente', color: 'bg-[#DC2626]' },
  { key: 'HIGH', label: 'Alta', color: 'bg-[#D97706]' },
  { key: 'MEDIUM', label: 'Media', color: 'bg-[#1D4ED8]' },
  { key: 'LOW', label: 'Baja', color: 'bg-[#7D7B75]' },
] as const;

export function FlowRadarDrawer({
  open,
  onClose,
  radar,
  loading,
  onRefresh,
  onExportCsv,
  onSelectTask,
}: FlowRadarDrawerProps) {
  const [tab, setTab] = useState<'alerts' | 'analytics'>('alerts');

  if (!open) return null;

  const maxColCount = radar
    ? Math.max(1, ...radar.analytics.tasksByColumn.map((c) => c.count))
    : 1;
  const maxPriorityCount = radar
    ? Math.max(1, ...Object.values(radar.analytics.tasksByPriority))
    : 1;

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end bg-[#161614]/25 backdrop-blur-[1px]"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <aside className="w-full max-w-md bg-white border-l border-[#E6E4DF] h-full flex flex-col shadow-2xl animate-slide-in-right">
        <div className="px-5 py-4 border-b border-[#E6E4DF] flex items-center justify-between gap-2">
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <Activity className="h-4 w-4 text-[#0F766E]" />
              <h2 className="text-base font-bold text-[#161614]">Flow Radar</h2>
            </div>
            <p className="text-xs text-[#64635E] mt-0.5 truncate">
              Cuellos de botella, enfoque y analíticas del tablero.
            </p>
          </div>
          <div className="flex items-center gap-1 shrink-0">
            <button
              type="button"
              onClick={onExportCsv}
              aria-label="Exportar CSV"
              title="Exportar tareas a CSV"
              className="inline-flex items-center gap-1 h-8 px-2.5 rounded-lg border border-[#E6E4DF] bg-[#F7F6F3] hover:bg-[#F0EFEA] text-[11px] font-medium text-[#161614] cursor-pointer"
            >
              <Download className="h-3.5 w-3.5 text-[#0F766E]" />
              <span className="hidden sm:inline">Exportar CSV</span>
            </button>
            <button
              type="button"
              onClick={onRefresh}
              aria-label="Actualizar radar"
              className="p-1.5 rounded-lg text-[#64635E] hover:bg-[#F1F0EC] cursor-pointer"
            >
              <RefreshCw className={`h-4 w-4 ${loading ? 'animate-spin' : ''}`} />
            </button>
            <button
              type="button"
              onClick={onClose}
              aria-label="Cerrar radar"
              className="p-1.5 rounded-lg text-[#64635E] hover:bg-[#F1F0EC] cursor-pointer"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>

        <div className="px-5 pt-3">
          <div className="grid grid-cols-2 p-1 rounded-xl bg-[#F1F0EC] border border-[#E6E4DF]">
            <button
              type="button"
              onClick={() => setTab('alerts')}
              className={cn(
                'h-8 rounded-lg text-xs font-semibold inline-flex items-center justify-center gap-1.5 transition-all cursor-pointer',
                tab === 'alerts'
                  ? 'bg-white text-[#161614] shadow-xs'
                  : 'text-[#64635E] hover:text-[#161614]'
              )}
            >
              <AlertTriangle className="h-3.5 w-3.5" />
              Alertas
            </button>
            <button
              type="button"
              onClick={() => setTab('analytics')}
              className={cn(
                'h-8 rounded-lg text-xs font-semibold inline-flex items-center justify-center gap-1.5 transition-all cursor-pointer',
                tab === 'analytics'
                  ? 'bg-white text-[#161614] shadow-xs'
                  : 'text-[#64635E] hover:text-[#161614]'
              )}
            >
              <BarChart3 className="h-3.5 w-3.5" />
              Analíticas
            </button>
          </div>
        </div>

        <div className="flex-1 overflow-y-auto p-5 space-y-6">
          {!radar ? (
            <p className="text-xs text-[#64635E]">Cargando radar…</p>
          ) : tab === 'alerts' ? (
            <>
              <div className="grid grid-cols-3 gap-2.5">
                <StatCard
                  label="Enfoque total"
                  value={formatFocusSummary(radar.summary.totalFocusSeconds)}
                />
                <StatCard label="En vivo" value={String(radar.summary.activeFocusCount)} accent />
                <StatCard
                  label="Alertas"
                  value={String(
                    radar.summary.wipAlertCount +
                      radar.summary.agingCount +
                      radar.summary.overdueCount +
                      radar.summary.blockedCount
                  )}
                  warn={radar.summary.wipAlertCount + radar.summary.overdueCount > 0}
                />
              </div>

              <section className="space-y-2.5">
                <SectionTitle
                  icon={<Radio className="h-3.5 w-3.5 text-[#0F766E]" />}
                  title="Sesiones de enfoque activas"
                  count={radar.activeFocus.length}
                />
                {radar.activeFocus.length === 0 ? (
                  <p className="text-xs text-[#7D7B75]">
                    Nadie está en una cápsula de enfoque ahora.
                  </p>
                ) : (
                  radar.activeFocus.map((item) => (
                    <button
                      key={item.sessionId}
                      type="button"
                      onClick={() => {
                        onSelectTask(item.taskId);
                        onClose();
                      }}
                      className="w-full flex items-center gap-3 p-2.5 rounded-xl bg-[#0F766E]/6 border border-[#0F766E]/20 hover:bg-[#0F766E]/10 text-left cursor-pointer"
                    >
                      <Avatar
                        name={item.user.name}
                        color={item.user.avatarColor}
                        avatarUrl={item.user.avatarUrl}
                        size="sm"
                      />
                      <div className="min-w-0 flex-1">
                        <p className="text-xs font-semibold text-[#161614] truncate">
                          {item.taskTitle}
                        </p>
                        <p className="text-[11px] text-[#0F766E]">
                          {item.user.name} · meta {item.targetMinutes} min
                        </p>
                      </div>
                    </button>
                  ))
                )}
              </section>

              {radar.wipAlerts.length > 0 ? (
                <section className="space-y-2">
                  <SectionTitle
                    icon={<AlertTriangle className="h-3.5 w-3.5 text-[#D97706]" />}
                    title="Límite WIP excedido"
                    count={radar.wipAlerts.length}
                  />
                  {radar.wipAlerts.map((w) => (
                    <div
                      key={w.columnId}
                      className="flex items-center justify-between p-2.5 rounded-xl bg-[#D97706]/8 border border-[#D97706]/25"
                    >
                      <span className="text-xs font-medium text-[#161614]">{w.title}</span>
                      <Badge tone="warning" className="tabular-nums">
                        {w.currentCount} / {w.wipLimit}
                      </Badge>
                    </div>
                  ))}
                </section>
              ) : null}

              {radar.overdueTasks.length > 0 ? (
                <section className="space-y-2">
                  <SectionTitle
                    icon={<Flame className="h-3.5 w-3.5 text-[#DC2626]" />}
                    title="Tareas vencidas"
                    count={radar.overdueTasks.length}
                  />
                  {radar.overdueTasks.map((t) => (
                    <button
                      key={t.taskId}
                      type="button"
                      onClick={() => {
                        onSelectTask(t.taskId);
                        onClose();
                      }}
                      className="w-full flex items-center justify-between p-2.5 rounded-xl bg-[#DC2626]/6 border border-[#DC2626]/20 hover:bg-[#DC2626]/10 text-left cursor-pointer"
                    >
                      <div className="min-w-0">
                        <p className="text-xs font-medium text-[#161614] truncate">{t.title}</p>
                        <p className="text-[11px] text-[#64635E]">{t.columnTitle}</p>
                      </div>
                      <Badge tone="danger">
                        {new Date(t.dueDate).toLocaleDateString('es-ES', {
                          day: '2-digit',
                          month: 'short',
                        })}
                      </Badge>
                    </button>
                  ))}
                </section>
              ) : null}

              {radar.blockedTasks.length > 0 ? (
                <section className="space-y-2">
                  <SectionTitle
                    icon={<Link2 className="h-3.5 w-3.5 text-[#DC2626]" />}
                    title="Tareas bloqueadas"
                    count={radar.blockedTasks.length}
                  />
                  {radar.blockedTasks.map((t) => (
                    <button
                      key={t.taskId}
                      type="button"
                      onClick={() => {
                        onSelectTask(t.taskId);
                        onClose();
                      }}
                      className="w-full p-2.5 rounded-xl bg-[#F7F6F3] border border-[#E6E4DF] hover:border-[#D5D2CA] text-left cursor-pointer"
                    >
                      <p className="text-xs font-medium text-[#161614] truncate">{t.title}</p>
                      <p className="text-[11px] text-[#B91C1C] mt-0.5 truncate">
                        Bloqueada por: {t.blockers.map((b) => b.title).join(', ')}
                      </p>
                    </button>
                  ))}
                </section>
              ) : null}

              {radar.agingTasks.length > 0 ? (
                <section className="space-y-2">
                  <SectionTitle
                    icon={<Clock className="h-3.5 w-3.5 text-[#D97706]" />}
                    title="Tarjetas estancadas (+48h)"
                    count={radar.agingTasks.length}
                  />
                  {radar.agingTasks.map((t) => (
                    <button
                      key={t.taskId}
                      type="button"
                      onClick={() => {
                        onSelectTask(t.taskId);
                        onClose();
                      }}
                      className="w-full flex items-center justify-between p-2.5 rounded-xl bg-[#F7F6F3] border border-[#E6E4DF] hover:border-[#D5D2CA] text-left cursor-pointer"
                    >
                      <div className="min-w-0">
                        <p className="text-xs font-medium text-[#161614] truncate">{t.title}</p>
                        <p className="text-[11px] text-[#64635E]">{t.columnTitle}</p>
                      </div>
                      <Badge tone="warning" className="tabular-nums">
                        {t.hoursInColumn}h
                      </Badge>
                    </button>
                  ))}
                </section>
              ) : null}

              <section className="space-y-2">
                <SectionTitle
                  icon={<Activity className="h-3.5 w-3.5 text-[#64635E]" />}
                  title="Actividad reciente"
                  count={radar.recentTransitions.length}
                />
                {radar.recentTransitions.length === 0 ? (
                  <p className="text-xs text-[#7D7B75]">Aún no hay movimientos registrados.</p>
                ) : (
                  <div className="space-y-2">
                    {radar.recentTransitions.slice(0, 8).map((tr) => (
                      <div key={tr.id} className="text-[11px] text-[#64635E] flex items-start gap-2">
                        <Avatar
                          name={tr.movedBy.name}
                          color={tr.movedBy.avatarColor}
                          avatarUrl={tr.movedBy.avatarUrl}
                          size="xs"
                        />
                        <p className="flex-1 leading-snug">
                          <span className="font-medium text-[#161614]">{tr.movedBy.name}</span>{' '}
                          {tr.fromColumn ? 'movió ' : 'creó '}
                          <span className="font-medium text-[#161614]">{tr.task.title}</span>
                          {tr.fromColumn ? ` de ${tr.fromColumn.title}` : ''} → {tr.toColumn.title}
                          <span className="block text-[10px] text-[#9A9891] mt-0.5">
                            {formatRelativeOrAbsolute(tr.createdAt)}
                          </span>
                        </p>
                      </div>
                    ))}
                  </div>
                )}
              </section>
            </>
          ) : (
            <div className="space-y-6">
              {/* Completion Rate Hero */}
              <div className="p-4 rounded-2xl bg-[#F7F6F3] border border-[#E6E4DF] space-y-2.5">
                <div className="flex items-end justify-between">
                  <div>
                    <p className="text-[10px] font-semibold uppercase tracking-wider text-[#64635E]">
                      Tasa de finalización
                    </p>
                    <p className="text-3xl font-bold text-[#161614] tabular-nums">
                      {radar.analytics.completionRate}%
                    </p>
                  </div>
                  <div className="text-right text-[11px] text-[#64635E] tabular-nums">
                    <p>
                      {radar.analytics.completedTasks} de {radar.analytics.totalActiveTasks} activas
                    </p>
                    <p>{radar.analytics.archivedTasks} archivadas</p>
                  </div>
                </div>
                <div className="h-2 rounded-full bg-[#E6E4DF] overflow-hidden">
                  <div
                    className="h-full rounded-full bg-[#0F766E] transition-all duration-300"
                    style={{ width: `${radar.analytics.completionRate}%` }}
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2.5">
                <StatCard label="Tiempo medio etapa" value={`${radar.analytics.avgHoursInStage}h`} />
                <StatCard
                  label="Enfoque acumulado"
                  value={formatFocusSummary(radar.summary.totalFocusSeconds)}
                  accent
                />
              </div>

              {/* Distribution by column */}
              <section className="space-y-2.5">
                <SectionTitle
                  icon={<BarChart3 className="h-3.5 w-3.5 text-[#0F766E]" />}
                  title="Distribución por columna"
                  count={radar.analytics.totalActiveTasks}
                />
                <div className="space-y-2">
                  {radar.analytics.tasksByColumn.map((col) => (
                    <div key={col.columnId} className="space-y-1">
                      <div className="flex items-center justify-between text-xs">
                        <span className="font-medium text-[#161614] truncate">{col.title}</span>
                        <span className="text-[11px] text-[#64635E] tabular-nums">
                          {col.wipLimit !== null ? `${col.count}/${col.wipLimit}` : col.count}
                        </span>
                      </div>
                      <div className="h-2 rounded-full bg-[#F0EFEA] overflow-hidden">
                        <div
                          className={cn(
                            'h-full rounded-full transition-all',
                            col.wipLimit !== null && col.count > col.wipLimit
                              ? 'bg-[#D97706]'
                              : 'bg-[#0F766E]'
                          )}
                          style={{ width: `${Math.round((col.count / maxColCount) * 100)}%` }}
                        />
                      </div>
                    </div>
                  ))}
                </div>
              </section>

              {/* Breakdown by priority */}
              <section className="space-y-2.5">
                <SectionTitle
                  icon={<Flame className="h-3.5 w-3.5 text-[#D97706]" />}
                  title="Tareas por prioridad"
                  count={radar.analytics.totalActiveTasks}
                />
                <div className="space-y-2">
                  {PRIORITY_BARS.map((p) => {
                    const count = radar.analytics.tasksByPriority[p.key];
                    return (
                      <div key={p.key} className="flex items-center gap-2.5 text-xs">
                        <span className="w-16 text-[#52514C] font-medium shrink-0">{p.label}</span>
                        <div className="flex-1 h-2 rounded-full bg-[#F0EFEA] overflow-hidden">
                          <div
                            className={cn('h-full rounded-full', p.color)}
                            style={{ width: `${Math.round((count / maxPriorityCount) * 100)}%` }}
                          />
                        </div>
                        <span className="w-6 text-right text-[11px] font-semibold text-[#161614] tabular-nums">
                          {count}
                        </span>
                      </div>
                    );
                  })}
                </div>
              </section>

              {/* Focus leaderboard */}
              <section className="space-y-2.5">
                <SectionTitle
                  icon={<Trophy className="h-3.5 w-3.5 text-[#D97706]" />}
                  title="Ranking de Enfoque"
                  count={radar.analytics.focusLeaderboard.length}
                />
                {radar.analytics.focusLeaderboard.length === 0 ? (
                  <p className="text-xs text-[#7D7B75]">
                    Completa una sesión Live Focus Capsule para ver el ranking del equipo.
                  </p>
                ) : (
                  <div className="space-y-2">
                    {radar.analytics.focusLeaderboard.map((entry, idx) => (
                      <div
                        key={entry.user.id}
                        className="flex items-center justify-between gap-2.5 p-2.5 rounded-xl bg-[#F7F6F3] border border-[#E6E4DF]"
                      >
                        <div className="flex items-center gap-2.5 min-w-0">
                          <span className="text-xs font-bold text-[#7D7B75] tabular-nums w-4">
                            #{idx + 1}
                          </span>
                          <Avatar
                            name={entry.user.name}
                            color={entry.user.avatarColor}
                            avatarUrl={entry.user.avatarUrl}
                            size="sm"
                          />
                          <div className="min-w-0">
                            <p className="text-xs font-semibold text-[#161614] truncate">
                              {entry.user.name}
                            </p>
                            <p className="text-[10px] text-[#64635E] tabular-nums">
                              {entry.sessionsCount} sesión(es)
                            </p>
                          </div>
                        </div>
                        <Badge tone="accent" className="tabular-nums">
                          {formatFocusSummary(entry.totalSeconds)}
                        </Badge>
                      </div>
                    ))}
                  </div>
                )}
              </section>
            </div>
          )}
        </div>
      </aside>
    </div>
  );
}

function StatCard({
  label,
  value,
  accent,
  warn,
}: {
  label: string;
  value: string;
  accent?: boolean;
  warn?: boolean;
}) {
  return (
    <div className="p-3 rounded-xl bg-[#F7F6F3] border border-[#E6E4DF]">
      <p className="text-[10px] uppercase tracking-wider text-[#64635E] font-medium">{label}</p>
      <p
        className={`text-lg font-bold tabular-nums mt-0.5 ${accent ? 'text-[#0F766E]' : warn ? 'text-[#B45309]' : 'text-[#161614]'}`}
      >
        {value}
      </p>
    </div>
  );
}

function SectionTitle({
  icon,
  title,
  count,
}: {
  icon: React.ReactNode;
  title: string;
  count: number;
}) {
  return (
    <div className="flex items-center justify-between">
      <div className="flex items-center gap-1.5 text-xs font-semibold text-[#161614]">
        {icon}
        {title}
      </div>
      <span className="text-[11px] font-medium text-[#7D7B75] tabular-nums">{count}</span>
    </div>
  );
}
