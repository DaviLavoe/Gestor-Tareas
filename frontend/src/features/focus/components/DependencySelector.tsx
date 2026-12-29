import { useState } from 'react';
import { Link2, Plus, X } from 'lucide-react';
import { Button } from '../../../shared/components/Button';
import type { TaskItem } from '../../boards/types/board.types';

interface DependencySelectorProps {
  task: TaskItem;
  allTasks: TaskItem[];
  canEdit: boolean;
  onAdd: (blockerTaskId: string) => Promise<void>;
  onRemove: (blockerTaskId: string) => Promise<void>;
}

export function DependencySelector({
  task,
  allTasks,
  canEdit,
  onAdd,
  onRemove,
}: DependencySelectorProps) {
  const [selectedId, setSelectedId] = useState('');
  const [busy, setBusy] = useState(false);

  const existingIds = new Set(task.blockedBy.map((b) => b.blockerTaskId));
  const candidates = allTasks.filter((t) => t.id !== task.id && !existingIds.has(t.id));

  const handleAdd = async () => {
    if (!selectedId) return;
    setBusy(true);
    try {
      await onAdd(selectedId);
      setSelectedId('');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="space-y-2.5">
      <div className="flex items-center gap-1.5 text-xs font-semibold text-[#161614]">
        <Link2 className="h-3.5 w-3.5 text-[#64635E]" />
        Bloqueada por ({task.blockedBy.length})
      </div>

      {task.blockedBy.length > 0 ? (
        <div className="space-y-1.5">
          {task.blockedBy.map((dep) => (
            <div
              key={dep.blockerTaskId}
              className="flex items-center justify-between gap-2 px-2.5 py-1.5 rounded-lg bg-[#DC2626]/6 border border-[#DC2626]/20 text-xs"
            >
              <span className="truncate text-[#991B1B] font-medium">{dep.blockerTask.title}</span>
              {canEdit ? (
                <button
                  type="button"
                  onClick={() => void onRemove(dep.blockerTaskId)}
                  aria-label="Quitar bloqueador"
                  className="text-[#B91C1C]/70 hover:text-[#B91C1C] cursor-pointer"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              ) : null}
            </div>
          ))}
        </div>
      ) : (
        <p className="text-xs text-[#7D7B75]">Sin bloqueadores activos.</p>
      )}

      {canEdit && candidates.length > 0 ? (
        <div className="flex gap-2">
          <select
            value={selectedId}
            onChange={(e) => setSelectedId(e.target.value)}
            className="flex-1 min-w-0 h-9 sm:h-8 px-2.5 rounded-xl sm:rounded-lg border border-[#E6E4DF] bg-white text-xs text-[#161614] focus:outline-none focus:ring-2 focus:ring-[#0F766E]/25"
          >
            <option value="">Seleccionar tarea bloqueadora…</option>
            {candidates.map((c) => (
              <option key={c.id} value={c.id}>
                {c.title}
              </option>
            ))}
          </select>
          <Button size="sm" variant="secondary" disabled={!selectedId} loading={busy} onClick={handleAdd}>
            <Plus className="h-3.5 w-3.5" />
            Añadir
          </Button>
        </div>
      ) : null}
    </div>
  );
}
