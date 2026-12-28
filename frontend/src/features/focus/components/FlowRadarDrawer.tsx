import { Activity, AlertTriangle, Clock, Flame, Link2, Radio, RefreshCw, X } from 'lucide-react';
import { Avatar } from '../../../shared/components/Avatar';
import { Badge } from '../../../shared/components/Badge';
import { formatFocusSummary, formatRelativeOrAbsolute } from '../../../shared/utils/date.utils';
import type { BoardRadarData } from '../types/focus.types';

interface FlowRadarDrawerProps {
  open: boolean;
  onClose: () => void;
  radar: BoardRadarData | null;
  loading: boolean;
  onRefresh: () => void;
  onSelectTask: (taskId: string) => void;
}

export function FlowRadarDrawer({
  open,
  onClose,
  radar,
  loading,
  onRefresh,
  onSelectTask,
}: FlowRadarDrawerProps) {
  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end bg-[#161614]/25 backdrop-blur-[1px]"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <aside className="w-full max-w-md bg-white border-l border-[#E6E4DF] h-full flex flex-col shadow-2xl animate-slide-in-right">
        <div className="px-5 py-4 border-b border-[#E6E4DF] flex items-center justify-between">
          <div>
            <div className="flex items-center gap-2">
              <Activity className="h-4 w-4 text-[#0F766E]" />
              <h2 className="text-base font-bold text-[#161614]">Flow Radar</h2>
            </div>
            <p className="text-xs text-[#64635E] mt-0.5">
              Cuellos de botella, enfoque en vivo y bloqueos del tablero.
            </p>
          </div>
          <div className="flex items-center gap-1">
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

        <div className="flex-1 overflow-y-auto p-5 space-y-6">
          {radar ? (
            <>
              <div className="grid grid-cols-3 gap-2.5">
                <StatCard label="Enfoque total" value={formatFocusSummary(radar.summary.totalFocusSeconds)} />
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
                <SectionTitle icon={<Radio className="h-3.5 w-3.5 text-[#0F766E]" />} title="Sesiones de enfoque activas" count={radar.activeFocus.length} />
                {radar.activeFocus.length === 0 ? (
                  <p className="text-xs text-[#7D7B75]">Nadie está en una cápsula de enfoque ahora.</p>
                ) : (
                  radar.activeFocus.map((item) => (
                    <button
                      key={item.sessionId}
                      type="button"
                      onClick={() => { onSelectTask(item.taskId); onClose(); }}
                      className="w-full flex items-center gap-3 p-2.5 rounded-xl bg-[#0F766E]/6 border border-[#0F766E]/20 hover:bg-[#0F766E]/10 text-left cursor-pointer"
                    >
                      <Avatar name={item.user.name} color={item.user.avatarColor} size="sm" />
                      <div className="min-w-0 flex-1">
                        <p className="text-xs font-semibold text-[#161614] truncate">{item.taskTitle}</p>
                        <p className="text-[11px] text-[#0F766E]">{item.user.name} · meta {item.targetMinutes} min</p>
                      </div>
                    </button>
                  ))
                )}
              </section>

              {radar.wipAlerts.length > 0 ? (
                <section className="space-y-2">
                  <SectionTitle icon={<AlertTriangle className="h-3.5 w-3.5 text-[#D97706]" />} title="Límite WIP excedido" count={radar.wipAlerts.length} />
                  {radar.wipAlerts.map((w) => (
                    <div key={w.columnId} className="flex items-center justify-between p-2.5 rounded-xl bg-[#D97706]/8 border border-[#D97706]/25">
                      <span className="text-xs font-medium text-[#161614]">{w.title}</span>
                      <Badge tone="warning" className="tabular-nums">{w.currentCount} / {w.wipLimit}</Badge>
                    </div>
                  ))}
                </section>
              ) : null}

              {radar.overdueTasks.length > 0 ? (
                <section className="space-y-2">
                  <SectionTitle icon={<Flame className="h-3.5 w-3.5 text-[#DC2626]" />} title="Tareas vencidas" count={radar.overdueTasks.length} />
                  {radar.overdueTasks.map((t) => (
                    <button
                      key={t.taskId}
                      type="button"
                      onClick={() => { onSelectTask(t.taskId); onClose(); }}
                      className="w-full flex items-center justify-between p-2.5 rounded-xl bg-[#DC2626]/6 border border-[#DC2626]/20 hover:bg-[#DC2626]/10 text-left cursor-pointer"
                    >
                      <div className="min-w-0">
                        <p className="text-xs font-medium text-[#161614] truncate">{t.title}</p>
                        <p className="text-[11px] text-[#64635E]">{t.columnTitle}</p>
                      </div>
                      <Badge tone="danger">{new Date(t.dueDate).toLocaleDateString('es-ES', { day: '2-digit', month: 'short' })}</Badge>
                    </button>
                  ))}
                </section>
              ) : null}

              {radar.blockedTasks.length > 0 ? (
                <section className="space-y-2">
                  <SectionTitle icon={<Link2 className="h-3.5 w-3.5 text-[#DC2626]" />} title="Tareas bloqueadas" count={radar.blockedTasks.length} />
                  {radar.blockedTasks.map((t) => (
                    <button
                      key={t.taskId}
                      type="button"
                      onClick={() => { onSelectTask(t.taskId); onClose(); }}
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
                  <SectionTitle icon={<Clock className="h-3.5 w-3.5 text-[#D97706]" />} title="Tarjetas estancadas (+48h)" count={radar.agingTasks.length} />
                  {radar.agingTasks.map((t) => (
                    <button
                      key={t.taskId}
                      type="button"
                      onClick={() => { onSelectTask(t.taskId); onClose(); }}
                      className="w-full flex items-center justify-between p-2.5 rounded-xl bg-[#F7F6F3] border border-[#E6E4DF] hover:border-[#D5D2CA] text-left cursor-pointer"
                    >
                      <div className="min-w-0">
                        <p className="text-xs font-medium text-[#161614] truncate">{t.title}</p>
                        <p className="text-[11px] text-[#64635E]">{t.columnTitle}</p>
                      </div>
                      <Badge tone="warning" className="tabular-nums">{t.hoursInColumn}h</Badge>
                    </button>
                  ))}
                </section>
              ) : null}

              <section className="space-y-2">
                <SectionTitle icon={<Activity className="h-3.5 w-3.5 text-[#64635E]" />} title="Actividad reciente" count={radar.recentTransitions.length} />
                {radar.recentTransitions.length === 0 ? (
                  <p className="text-xs text-[#7D7B75]">Aún no hay movimientos registrados.</p>
                ) : (
                  <div className="space-y-2">
                    {radar.recentTransitions.slice(0, 8).map((tr) => (
                      <div key={tr.id} className="text-[11px] text-[#64635E] flex items-start gap-2">
                        <Avatar name={tr.movedBy.name} color={tr.movedBy.avatarColor} size="xs" />
                        <p className="flex-1 leading-snug">
                          <span className="font-medium text-[#161614]">{tr.movedBy.name}</span>{' '}
                          {tr.fromColumn ? `movió ` : `creó `}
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
            <p className="text-xs text-[#64635E]">Cargando radar…</p>
          )}
        </div>
      </aside>
    </div>
  );
}

function StatCard({ label, value, accent, warn }: { label: string; value: string; accent?: boolean; warn?: boolean }) {
  return (
    <div className="p-3 rounded-xl bg-[#F7F6F3] border border-[#E6E4DF]">
      <p className="text-[10px] uppercase tracking-wider text-[#64635E] font-medium">{label}</p>
      <p className={`text-lg font-bold tabular-nums mt-0.5 ${accent ? 'text-[#0F766E]' : warn ? 'text-[#B45309]' : 'text-[#161614]'}`}>
        {value}
      </p>
    </div>
  );
}

function SectionTitle({ icon, title, count }: { icon: React.ReactNode; title: string; count: number }) {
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
