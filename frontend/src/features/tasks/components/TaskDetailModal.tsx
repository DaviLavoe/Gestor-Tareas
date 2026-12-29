import { useEffect, useState, type FormEvent } from 'react';
import { Play, Radio, Square, Timer, Trash2 } from 'lucide-react';
import { Button } from '../../../shared/components/Button';
import { Input, Textarea } from '../../../shared/components/Input';
import { Modal } from '../../../shared/components/Modal';
import { formatFocusSummary, toDateInputValue } from '../../../shared/utils/date.utils';
import type { BoardMember, KanbanColumn, TaskItem, TaskPriority } from '../../boards/types/board.types';
import { DependencySelector } from '../../focus/components/DependencySelector';
import type { UpdateTaskPayload } from '../types/task.types';

interface TaskDetailModalProps {
  task: TaskItem | null;
  onClose: () => void;
  columns: KanbanColumn[];
  allTasks: TaskItem[];
  members: BoardMember[];
  currentUserId: string | undefined;
  canEdit: boolean;
  onSave: (taskId: string, payload: UpdateTaskPayload) => Promise<unknown>;
  onDelete: (taskId: string) => Promise<boolean>;
  onAddDependency: (taskId: string, blockerTaskId: string) => Promise<void>;
  onRemoveDependency: (taskId: string, blockerTaskId: string) => Promise<void>;
  onStartFocus: (taskId: string, targetMinutes: number) => Promise<void>;
  onStopFocus: (taskId: string) => Promise<void>;
  onEditingState: (taskId: string, editing: boolean) => void;
}

export function TaskDetailModal({
  task,
  onClose,
  columns,
  allTasks,
  members,
  currentUserId,
  canEdit,
  onSave,
  onDelete,
  onAddDependency,
  onRemoveDependency,
  onStartFocus,
  onStopFocus,
  onEditingState,
}: TaskDetailModalProps) {
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [priority, setPriority] = useState<TaskPriority>('MEDIUM');
  const [columnId, setColumnId] = useState('');
  const [dueDate, setDueDate] = useState('');
  const [assigneeId, setAssigneeId] = useState('');
  const [targetMinutes, setTargetMinutes] = useState(25);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!task) return;
    setTitle(task.title);
    setDescription(task.description ?? '');
    setPriority(task.priority);
    setColumnId(task.columnId);
    setDueDate(toDateInputValue(task.dueDate));
    setAssigneeId(task.assigneeId ?? '');
    if (canEdit) onEditingState(task.id, true);
    return () => {
      if (canEdit) onEditingState(task.id, false);
    };
  }, [task?.id]);

  if (!task) return null;

  const myActiveFocus = task.focusSessions.find((s) => s.userId === currentUserId);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!canEdit) return;
    setSaving(true);
    try {
      const ok = await onSave(task.id, {
        title: title.trim(),
        description: description.trim() || null,
        priority,
        columnId,
        dueDate: dueDate || null,
        assigneeId: assigneeId || null,
      });
      if (ok) onClose();
    } finally {
      setSaving(false);
    }
  };

  return (
    <Modal
      open={Boolean(task)}
      onClose={onClose}
      title="Detalle de tarea"
      subtitle={`Tiempo enfocado acumulado: ${formatFocusSummary(task.totalFocusSeconds)}`}
      maxWidthClass="max-w-xl"
    >
      <div className="space-y-5">
        {/* Live Focus Capsule Action Bar */}
        <div className="p-3.5 rounded-xl bg-[#F7F6F3] border border-[#E6E4DF] flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <div className="h-8 w-8 rounded-lg bg-[#0F766E]/10 text-[#0F766E] flex items-center justify-center">
              {myActiveFocus ? <Radio className="h-4 w-4 animate-pulse" /> : <Timer className="h-4 w-4" />}
            </div>
            <div>
              <p className="text-xs font-semibold text-[#161614]">Live Focus Capsule</p>
              <p className="text-[11px] text-[#64635E]">
                {myActiveFocus
                  ? 'Sesión activa transmitida en vivo al tablero.'
                  : 'Inicia un bloque de enfoque sincronizado.'}
              </p>
            </div>
          </div>

          {canEdit ? (
            myActiveFocus ? (
              <Button size="sm" variant="danger" onClick={() => void onStopFocus(task.id)}>
                <Square className="h-3 w-3 fill-current" />
                Detener
              </Button>
            ) : (
              <div className="flex items-center gap-2">
                <select
                  aria-label="Duración en minutos"
                  value={targetMinutes}
                  onChange={(e) => setTargetMinutes(Number(e.target.value))}
                  className="h-8 px-2 rounded-lg border border-[#E6E4DF] bg-white text-xs tabular-nums"
                >
                  <option value={15}>15 min</option>
                  <option value={25}>25 min</option>
                  <option value={45}>45 min</option>
                  <option value={60}>60 min</option>
                </select>
                <Button size="sm" onClick={() => void onStartFocus(task.id, targetMinutes)}>
                  <Play className="h-3 w-3 fill-current" />
                  Enfocarme
                </Button>
              </div>
            )
          ) : null}
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <Input
            id="detail-title"
            label="Título"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            disabled={!canEdit}
            required
          />
          <Textarea
            id="detail-desc"
            label="Descripción"
            rows={3}
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            disabled={!canEdit}
          />
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <label htmlFor="detail-col" className="block text-xs font-medium text-[#161614]">
                Columna
              </label>
              <select
                id="detail-col"
                value={columnId}
                onChange={(e) => setColumnId(e.target.value)}
                disabled={!canEdit}
                className="w-full h-9 px-2.5 rounded-lg border border-[#E6E4DF] bg-white text-xs"
              >
                {columns.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.title}
                  </option>
                ))}
              </select>
            </div>
            <div className="space-y-1.5">
              <label htmlFor="detail-priority" className="block text-xs font-medium text-[#161614]">
                Prioridad
              </label>
              <select
                id="detail-priority"
                value={priority}
                onChange={(e) => setPriority(e.target.value as TaskPriority)}
                disabled={!canEdit}
                className="w-full h-9 px-2.5 rounded-lg border border-[#E6E4DF] bg-white text-xs"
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
              id="detail-due"
              type="date"
              label="Fecha límite"
              value={dueDate}
              onChange={(e) => setDueDate(e.target.value)}
              disabled={!canEdit}
            />
            <div className="space-y-1.5">
              <label htmlFor="detail-assignee" className="block text-xs font-medium text-[#161614]">
                Responsable
              </label>
              <select
                id="detail-assignee"
                value={assigneeId}
                onChange={(e) => setAssigneeId(e.target.value)}
                disabled={!canEdit}
                className="w-full h-9 px-2.5 rounded-lg border border-[#E6E4DF] bg-white text-xs"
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

          <div className="pt-2 border-t border-[#E6E4DF]">
            <DependencySelector
              task={task}
              allTasks={allTasks}
              canEdit={canEdit}
              onAdd={(blockerId) => onAddDependency(task.id, blockerId)}
              onRemove={(blockerId) => onRemoveDependency(task.id, blockerId)}
            />
          </div>

          {canEdit ? (
            <div className="flex items-center justify-between gap-2 pt-3 border-t border-[#E6E4DF]">
              <Button
                variant="ghost"
                size="sm"
                className="text-[#B91C1C] hover:bg-[#DC2626]/8 hover:text-[#B91C1C] whitespace-nowrap shrink-0 px-2 sm:px-2.5"
                onClick={async () => {
                  const deleted = await onDelete(task.id);
                  if (deleted) onClose();
                }}
              >
                <Trash2 className="h-3.5 w-3.5" />
                <span className="hidden sm:inline">Eliminar tarea</span>
                <span className="sm:hidden">Eliminar</span>
              </Button>
              <div className="flex gap-2 shrink-0">
                <Button variant="secondary" size="sm" onClick={onClose} className="whitespace-nowrap sm:h-9 sm:px-3.5 sm:text-sm">
                  Cancelar
                </Button>
                <Button type="submit" size="sm" loading={saving} className="whitespace-nowrap sm:h-9 sm:px-3.5 sm:text-sm">
                  <span className="hidden sm:inline">Guardar cambios</span>
                  <span className="sm:hidden">Guardar</span>
                </Button>
              </div>
            </div>
          ) : null}
        </form>
      </div>
    </Modal>
  );
}
