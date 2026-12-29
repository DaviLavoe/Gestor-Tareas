import { useEffect, useState, type FormEvent } from 'react';
import { Button } from '../../../shared/components/Button';
import { Input, Textarea } from '../../../shared/components/Input';
import { Modal } from '../../../shared/components/Modal';
import type { BoardMember, KanbanColumn, TaskPriority } from '../../boards/types/board.types';
import type { CreateTaskPayload } from '../types/task.types';

interface CreateTaskModalProps {
  open: boolean;
  onClose: () => void;
  columns: KanbanColumn[];
  defaultColumnId: string;
  defaultDueDate?: string;
  members: BoardMember[];
  onSubmit: (payload: CreateTaskPayload) => Promise<unknown>;
}

export function CreateTaskModal({
  open,
  onClose,
  columns,
  defaultColumnId,
  defaultDueDate = '',
  members,
  onSubmit,
}: CreateTaskModalProps) {
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [priority, setPriority] = useState<TaskPriority>('MEDIUM');
  const [columnId, setColumnId] = useState(defaultColumnId);
  const [dueDate, setDueDate] = useState(defaultDueDate);
  const [assigneeId, setAssigneeId] = useState('');
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (open) {
      setColumnId(defaultColumnId);
      setDueDate(defaultDueDate);
    }
  }, [open, defaultColumnId, defaultDueDate]);

  const activeColumnId = columns.some((c) => c.id === columnId) ? columnId : defaultColumnId;

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !activeColumnId) return;
    setBusy(true);
    try {
      const ok = await onSubmit({
        columnId: activeColumnId,
        title: title.trim(),
        description: description.trim() || null,
        priority,
        dueDate: dueDate || null,
        assigneeId: assigneeId || null,
      });
      if (ok) {
        setTitle('');
        setDescription('');
        setPriority('MEDIUM');
        setDueDate('');
        setAssigneeId('');
        onClose();
      }
    } finally {
      setBusy(false);
    }
  };

  return (
    <Modal open={open} onClose={onClose} title="Nueva tarea" subtitle="Añade una tarjeta al tablero.">
      <form onSubmit={handleSubmit} className="space-y-4">
        <Input
          id="new-task-title"
          label="Título"
          placeholder="Ej: Diseñar pantalla de checkout"
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          required
          autoFocus
        />
        <Textarea
          id="new-task-desc"
          label="Descripción (opcional)"
          placeholder="Contexto, criterios de aceptación o enlaces…"
          rows={3}
          value={description}
          onChange={(e) => setDescription(e.target.value)}
        />
        <div className="grid grid-cols-2 gap-3">
          <div className="space-y-1.5">
            <label htmlFor="new-task-col" className="block text-xs font-medium text-[#161614]">
              Columna
            </label>
            <select
              id="new-task-col"
              value={activeColumnId}
              onChange={(e) => setColumnId(e.target.value)}
              className="w-full h-9 px-2.5 rounded-lg border border-[#E6E4DF] bg-white text-xs text-[#161614]"
            >
              {columns.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.title}
                </option>
              ))}
            </select>
          </div>
          <div className="space-y-1.5">
            <label htmlFor="new-task-priority" className="block text-xs font-medium text-[#161614]">
              Prioridad
            </label>
            <select
              id="new-task-priority"
              value={priority}
              onChange={(e) => setPriority(e.target.value as TaskPriority)}
              className="w-full h-9 px-2.5 rounded-lg border border-[#E6E4DF] bg-white text-xs text-[#161614]"
            >
              <option value="LOW">Baja</option>
              <option value="MEDIUM">Media</option>
              <option value="HIGH">Alta</option>
              <option value="URGENT">Urgente</option>
            </select>
          </div>
        </div>
        <div className="grid grid-cols-2 gap-3">
          <Input
            id="new-task-due"
            type="date"
            label="Fecha límite"
            value={dueDate}
            onChange={(e) => setDueDate(e.target.value)}
          />
          <div className="space-y-1.5">
            <label htmlFor="new-task-assignee" className="block text-xs font-medium text-[#161614]">
              Responsable
            </label>
            <select
              id="new-task-assignee"
              value={assigneeId}
              onChange={(e) => setAssigneeId(e.target.value)}
              className="w-full h-9 px-2.5 rounded-lg border border-[#E6E4DF] bg-white text-xs text-[#161614]"
            >
              <option value="">Sin asignar</option>
              {members.map((m) => (
                <option key={m.userId} value={m.userId}>
                  {m.user.name}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="flex justify-end gap-2 pt-2">
          <Button variant="secondary" onClick={onClose}>
            Cancelar
          </Button>
          <Button type="submit" loading={busy}>
            Crear tarea
          </Button>
        </div>
      </form>
    </Modal>
  );
}
