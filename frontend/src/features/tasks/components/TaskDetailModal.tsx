import { useCallback, useEffect, useState, type FormEvent } from 'react';
import {
  Archive,
  ArchiveRestore,
  CheckSquare,
  History,
  MessageSquare,
  Play,
  Plus,
  Radio,
  Send,
  Square,
  Tag,
  Timer,
  Trash2,
  X,
} from 'lucide-react';
import { Avatar } from '../../../shared/components/Avatar';
import { Button } from '../../../shared/components/Button';
import { Input, Textarea } from '../../../shared/components/Input';
import { Modal } from '../../../shared/components/Modal';
import { getSocket } from '../../../shared/api/socketClient';
import { toast } from '../../../shared/hooks/toast.store';
import { ApiClientError } from '../../../shared/types/api.types';
import { cn } from '../../../shared/utils/cn';
import {
  formatFocusSummary,
  formatRelativeOrAbsolute,
  toDateInputValue,
} from '../../../shared/utils/date.utils';
import type {
  BoardLabelItem,
  BoardMember,
  KanbanColumn,
  TaskCommentItem,
  TaskItem,
  TaskPriority,
  TaskTransitionItem,
} from '../../boards/types/board.types';
import { DependencySelector } from '../../focus/components/DependencySelector';
import { taskService } from '../services/task.service';
import type { UpdateTaskPayload } from '../types/task.types';

const LABEL_COLORS = ['#0F766E', '#1D4ED8', '#DC2626', '#7C3AED', '#D97706', '#059669'];

interface TaskDetailModalProps {
  task: TaskItem | null;
  boardId: string;
  onClose: () => void;
  columns: KanbanColumn[];
  allTasks: TaskItem[];
  members: BoardMember[];
  boardLabels: BoardLabelItem[];
  currentUserId: string | undefined;
  canEdit: boolean;
  isOwner: boolean;
  onSave: (taskId: string, payload: UpdateTaskPayload) => Promise<unknown>;
  onDelete: (taskId: string) => Promise<boolean>;
  onAddDependency: (taskId: string, blockerTaskId: string) => Promise<void>;
  onRemoveDependency: (taskId: string, blockerTaskId: string) => Promise<void>;
  onCreateSubtask: (taskId: string, title: string) => Promise<void>;
  onToggleSubtask: (taskId: string, subtaskId: string, completed: boolean) => Promise<void>;
  onDeleteSubtask: (taskId: string, subtaskId: string) => Promise<void>;
  onAddLabel: (taskId: string, labelId: string) => Promise<void>;
  onRemoveLabel: (taskId: string, labelId: string) => Promise<void>;
  onCreateBoardLabel: (name: string, color: string) => Promise<BoardLabelItem | null>;
  onStartFocus: (taskId: string, targetMinutes: number) => Promise<void>;
  onStopFocus: (taskId: string) => Promise<void>;
  onEditingState: (taskId: string, editing: boolean) => void;
}

export function TaskDetailModal({
  task,
  boardId,
  onClose,
  columns,
  allTasks,
  members,
  boardLabels,
  currentUserId,
  canEdit,
  isOwner,
  onSave,
  onDelete,
  onAddDependency,
  onRemoveDependency,
  onCreateSubtask,
  onToggleSubtask,
  onDeleteSubtask,
  onAddLabel,
  onRemoveLabel,
  onCreateBoardLabel,
  onStartFocus,
  onStopFocus,
  onEditingState,
}: TaskDetailModalProps) {
  const [tab, setTab] = useState<'details' | 'subtasks' | 'activity'>('details');
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [priority, setPriority] = useState<TaskPriority>('MEDIUM');
  const [columnId, setColumnId] = useState('');
  const [dueDate, setDueDate] = useState('');
  const [assigneeId, setAssigneeId] = useState('');
  const [targetMinutes, setTargetMinutes] = useState(25);
  const [saving, setSaving] = useState(false);

  // Subtasks draft
  const [subtaskDraft, setSubtaskDraft] = useState('');
  const [addingSubtask, setAddingSubtask] = useState(false);

  // Inline label creator
  const [showNewLabel, setShowNewLabel] = useState(false);
  const [newLabelName, setNewLabelName] = useState('');
  const [newLabelColor, setNewLabelColor] = useState(LABEL_COLORS[0]);

  // Activity & Comments
  const [comments, setComments] = useState<TaskCommentItem[]>([]);
  const [transitions, setTransitions] = useState<TaskTransitionItem[]>([]);
  const [loadingActivity, setLoadingActivity] = useState(false);
  const [commentDraft, setCommentDraft] = useState('');
  const [postingComment, setPostingComment] = useState(false);

  const loadActivity = useCallback(async () => {
    if (!task) return;
    setLoadingActivity(true);
    try {
      const data = await taskService.getActivity(boardId, task.id);
      setComments(data.comments);
      setTransitions(data.transitions);
    } catch {
      // Leave previous state silently
    } finally {
      setLoadingActivity(false);
    }
  }, [boardId, task?.id]);

  useEffect(() => {
    if (!task) return;
    setTab('details');
    setTitle(task.title);
    setDescription(task.description ?? '');
    setPriority(task.priority);
    setColumnId(task.columnId);
    setDueDate(toDateInputValue(task.dueDate));
    setAssigneeId(task.assigneeId ?? '');
    setSubtaskDraft('');
    setCommentDraft('');
    setShowNewLabel(false);
    if (canEdit) onEditingState(task.id, true);
    return () => {
      if (canEdit) onEditingState(task.id, false);
    };
  }, [task?.id]);

  useEffect(() => {
    if (task && tab === 'activity') {
      void loadActivity();
    }
  }, [loadActivity, tab, task?.id]);

  useEffect(() => {
    if (!task) return;
    const socket = getSocket();
    if (!socket) return;

    const handleCommentCreated = (payload: { taskId: string; comment: TaskCommentItem }) => {
      if (payload.taskId !== task.id) return;
      setComments((prev) =>
        prev.some((c) => c.id === payload.comment.id) ? prev : [...prev, payload.comment]
      );
    };

    const handleCommentDeleted = (payload: { taskId: string; commentId: string }) => {
      if (payload.taskId !== task.id) return;
      setComments((prev) => prev.filter((c) => c.id !== payload.commentId));
    };

    socket.on('comment:created', handleCommentCreated);
    socket.on('comment:deleted', handleCommentDeleted);
    return () => {
      socket.off('comment:created', handleCommentCreated);
      socket.off('comment:deleted', handleCommentDeleted);
    };
  }, [task?.id]);

  if (!task) return null;

  const myActiveFocus = task.focusSessions.find((s) => s.userId === currentUserId);
  const subTotal = task.subtasks.length;
  const subDone = task.subtasks.filter((s) => s.completed).length;
  const subPercent = subTotal > 0 ? Math.round((subDone / subTotal) * 100) : 0;
  const assignedLabelIds = new Set(task.labels.map((tl) => tl.label.id));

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

  const handleAddSubtask = async (e: FormEvent) => {
    e.preventDefault();
    const trimmed = subtaskDraft.trim();
    if (!trimmed || addingSubtask) return;
    setAddingSubtask(true);
    try {
      await onCreateSubtask(task.id, trimmed);
      setSubtaskDraft('');
    } finally {
      setAddingSubtask(false);
    }
  };

  const handleCreateLabel = async () => {
    const trimmed = newLabelName.trim();
    if (!trimmed) return;
    const created = await onCreateBoardLabel(trimmed, newLabelColor);
    if (created) {
      await onAddLabel(task.id, created.id);
      setNewLabelName('');
      setShowNewLabel(false);
    }
  };

  const handlePostComment = async (e: FormEvent) => {
    e.preventDefault();
    const trimmed = commentDraft.trim();
    if (!trimmed || postingComment) return;
    setPostingComment(true);
    try {
      const created = await taskService.createComment(boardId, task.id, trimmed);
      setComments((prev) => (prev.some((c) => c.id === created.id) ? prev : [...prev, created]));
      setCommentDraft('');
    } catch (err) {
      toast.error(err instanceof ApiClientError ? err.message : 'No se pudo publicar el comentario');
    } finally {
      setPostingComment(false);
    }
  };

  const handleDeleteComment = async (commentId: string) => {
    try {
      await taskService.deleteComment(boardId, task.id, commentId);
      setComments((prev) => prev.filter((c) => c.id !== commentId));
    } catch (err) {
      toast.error(err instanceof ApiClientError ? err.message : 'No se pudo eliminar el comentario');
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
      <div className="space-y-4">
        {/* Live Focus Capsule Action Bar */}
        <div className="p-3.5 rounded-xl bg-[#F7F6F3] border border-[#E6E4DF] flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <div className="h-8 w-8 rounded-lg bg-[#0F766E]/10 text-[#0F766E] flex items-center justify-center">
              {myActiveFocus ? (
                <Radio className="h-4 w-4 animate-pulse" />
              ) : (
                <Timer className="h-4 w-4" />
              )}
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

        {/* 3-Tab Switcher (Detalles default for quick edit & existing E2E) */}
        <div
          role="tablist"
          aria-label="Secciones de la tarea"
          className="grid grid-cols-3 p-1 rounded-xl bg-[#F1F0EC] border border-[#E6E4DF]"
        >
          <button
            role="tab"
            type="button"
            aria-selected={tab === 'details'}
            onClick={() => setTab('details')}
            className={cn(
              'h-8 rounded-lg text-xs font-semibold transition-all cursor-pointer',
              tab === 'details'
                ? 'bg-white text-[#161614] shadow-xs'
                : 'text-[#64635E] hover:text-[#161614]'
            )}
          >
            Detalles
          </button>
          <button
            role="tab"
            type="button"
            aria-selected={tab === 'subtasks'}
            onClick={() => setTab('subtasks')}
            className={cn(
              'h-8 rounded-lg text-xs font-semibold inline-flex items-center justify-center gap-1.5 transition-all cursor-pointer tabular-nums',
              tab === 'subtasks'
                ? 'bg-white text-[#161614] shadow-xs'
                : 'text-[#64635E] hover:text-[#161614]'
            )}
          >
            <CheckSquare className="h-3.5 w-3.5" />
            <span>
              Subtareas{subTotal > 0 ? ` (${subDone}/${subTotal})` : ''}
            </span>
          </button>
          <button
            role="tab"
            type="button"
            aria-selected={tab === 'activity'}
            onClick={() => setTab('activity')}
            className={cn(
              'h-8 rounded-lg text-xs font-semibold inline-flex items-center justify-center gap-1.5 transition-all cursor-pointer tabular-nums',
              tab === 'activity'
                ? 'bg-white text-[#161614] shadow-xs'
                : 'text-[#64635E] hover:text-[#161614]'
            )}
          >
            <MessageSquare className="h-3.5 w-3.5" />
            <span>
              Actividad{task._count.comments > 0 ? ` (${task._count.comments})` : ''}
            </span>
          </button>
        </div>

        {/* TAB 1: DETAILS */}
        {tab === 'details' ? (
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
                <label
                  htmlFor="detail-priority"
                  className="block text-xs font-medium text-[#161614]"
                >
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
                <label
                  htmlFor="detail-assignee"
                  className="block text-xs font-medium text-[#161614]"
                >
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

            {/* Labels Picker */}
            <div className="space-y-2 pt-2 border-t border-[#E6E4DF]">
              <div className="flex items-center justify-between">
                <span className="inline-flex items-center gap-1.5 text-xs font-medium text-[#161614]">
                  <Tag className="h-3.5 w-3.5 text-[#64635E]" />
                  Etiquetas
                </span>
                {canEdit ? (
                  <button
                    type="button"
                    onClick={() => setShowNewLabel((v) => !v)}
                    className="inline-flex items-center gap-1 text-[11px] font-medium text-[#0F766E] hover:underline cursor-pointer"
                  >
                    <Plus className="h-3 w-3" />
                    Crear etiqueta
                  </button>
                ) : null}
              </div>

              <div className="flex items-center gap-1.5 flex-wrap">
                {boardLabels.map((label) => {
                  const active = assignedLabelIds.has(label.id);
                  return (
                    <button
                      key={label.id}
                      type="button"
                      disabled={!canEdit}
                      onClick={() =>
                        void (active
                          ? onRemoveLabel(task.id, label.id)
                          : onAddLabel(task.id, label.id))
                      }
                      style={
                        active
                          ? {
                              backgroundColor: label.color,
                              color: '#FFFFFF',
                              borderColor: label.color,
                            }
                          : {
                              backgroundColor: `${label.color}12`,
                              color: label.color,
                              borderColor: `${label.color}35`,
                            }
                      }
                      className={cn(
                        'h-7 px-2.5 rounded-lg text-[11px] font-semibold border transition-all cursor-pointer disabled:opacity-60 disabled:cursor-default'
                      )}
                    >
                      {label.name}
                    </button>
                  );
                })}
                {boardLabels.length === 0 ? (
                  <span className="text-[11px] text-[#7D7B75]">
                    No hay etiquetas creadas aún.
                  </span>
                ) : null}
              </div>

              {showNewLabel && canEdit ? (
                <div className="p-2.5 rounded-xl bg-[#F7F6F3] border border-[#E6E4DF] space-y-2 animate-pop-in">
                  <div className="flex items-center gap-2">
                    <input
                      type="text"
                      value={newLabelName}
                      onChange={(e) => setNewLabelName(e.target.value)}
                      placeholder="Nombre (ej. Urgente)"
                      maxLength={32}
                      className="flex-1 h-8 px-2.5 rounded-lg border border-[#E6E4DF] bg-white text-xs"
                    />
                    <Button type="button" size="sm" onClick={() => void handleCreateLabel()}>
                      Crear
                    </Button>
                  </div>
                  <div className="flex items-center gap-1.5">
                    {LABEL_COLORS.map((hex) => (
                      <button
                        key={hex}
                        type="button"
                        onClick={() => setNewLabelColor(hex)}
                        style={{ backgroundColor: hex }}
                        aria-label={`Color ${hex}`}
                        className={cn(
                          'h-5 w-5 rounded-full cursor-pointer transition-transform',
                          newLabelColor === hex ? 'scale-110 ring-2 ring-offset-1 ring-[#161614]' : ''
                        )}
                      />
                    ))}
                  </div>
                </div>
              ) : null}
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
              <div className="flex items-center justify-between gap-2 pt-3 border-t border-[#E6E4DF] flex-wrap">
                <div className="flex items-center gap-1">
                  <Button
                    variant="ghost"
                    size="sm"
                    className="text-[#B91C1C] hover:bg-[#DC2626]/8 hover:text-[#B91C1C] whitespace-nowrap shrink-0 px-2"
                    onClick={async () => {
                      const deleted = await onDelete(task.id);
                      if (deleted) onClose();
                    }}
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                    <span className="hidden sm:inline">Eliminar</span>
                  </Button>
                  <Button
                    variant="ghost"
                    size="sm"
                    className="text-[#52514C] hover:bg-[#F0EFEA] whitespace-nowrap shrink-0 px-2"
                    onClick={async () => {
                      const updated = await onSave(task.id, { isArchived: !task.isArchived });
                      if (updated) onClose();
                    }}
                  >
                    {task.isArchived ? (
                      <>
                        <ArchiveRestore className="h-3.5 w-3.5 text-[#0F766E]" />
                        <span>Restaurar</span>
                      </>
                    ) : (
                      <>
                        <Archive className="h-3.5 w-3.5" />
                        <span>Archivar</span>
                      </>
                    )}
                  </Button>
                </div>
                <div className="flex gap-2 shrink-0">
                  <Button variant="secondary" size="sm" onClick={onClose}>
                    Cancelar
                  </Button>
                  <Button type="submit" size="sm" loading={saving}>
                    <span className="hidden sm:inline">Guardar cambios</span>
                    <span className="sm:hidden">Guardar</span>
                  </Button>
                </div>
              </div>
            ) : null}
          </form>
        ) : null}

        {/* TAB 2: SUBTASKS / CHECKLIST */}
        {tab === 'subtasks' ? (
          <div className="space-y-4">
            <div className="space-y-1.5">
              <div className="flex items-center justify-between text-xs">
                <span className="font-semibold text-[#161614]">Progreso de checklist</span>
                <span className="text-[#0F766E] font-bold tabular-nums">
                  {subDone}/{subTotal} ({subPercent}%)
                </span>
              </div>
              <div className="h-2 rounded-full bg-[#F0EFEA] overflow-hidden">
                <div
                  className="h-full rounded-full bg-[#0F766E] transition-all duration-200"
                  style={{ width: `${subPercent}%` }}
                />
              </div>
            </div>

            {canEdit ? (
              <form onSubmit={handleAddSubtask} className="flex items-center gap-2">
                <input
                  type="text"
                  value={subtaskDraft}
                  onChange={(e) => setSubtaskDraft(e.target.value)}
                  placeholder="Escribe un paso y pulsa Enter…"
                  className="flex-1 h-9 px-3 rounded-xl border border-[#E6E4DF] bg-white text-xs text-[#161614] focus:outline-none focus:ring-2 focus:ring-[#0F766E]/20"
                />
                <Button type="submit" size="sm" loading={addingSubtask}>
                  <Plus className="h-3.5 w-3.5" />
                  Añadir
                </Button>
              </form>
            ) : null}

            <div className="space-y-1.5">
              {task.subtasks.length === 0 ? (
                <p className="py-6 text-center text-xs text-[#7D7B75]">
                  Divide esta tarea en pasos pequeños para avanzar más rápido.
                </p>
              ) : (
                task.subtasks.map((sub) => (
                  <div
                    key={sub.id}
                    className="flex items-center justify-between gap-2.5 px-3 py-2 rounded-xl bg-[#F7F6F3] border border-[#E6E4DF]"
                  >
                    <label className="flex items-center gap-2.5 flex-1 min-w-0 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={sub.completed}
                        disabled={!canEdit}
                        onChange={(e) =>
                          void onToggleSubtask(task.id, sub.id, e.target.checked)
                        }
                        className="h-4 w-4 rounded accent-[#0F766E] cursor-pointer"
                      />
                      <span
                        className={cn(
                          'text-xs truncate',
                          sub.completed ? 'line-through text-[#7D7B75]' : 'text-[#161614]'
                        )}
                      >
                        {sub.title}
                      </span>
                    </label>
                    {canEdit ? (
                      <button
                        type="button"
                        aria-label={`Eliminar subtarea ${sub.title}`}
                        onClick={() => void onDeleteSubtask(task.id, sub.id)}
                        className="p-1 rounded-md text-[#9A9891] hover:text-[#B91C1C] hover:bg-[#DC2626]/8 cursor-pointer"
                      >
                        <X className="h-3.5 w-3.5" />
                      </button>
                    ) : null}
                  </div>
                ))
              )}
            </div>
          </div>
        ) : null}

        {/* TAB 3: COMMENTS & ACTIVITY */}
        {tab === 'activity' ? (
          <div className="space-y-5">
            {canEdit ? (
              <form onSubmit={handlePostComment} className="space-y-2">
                {members.length > 0 ? (
                  <div className="flex items-center gap-1 flex-wrap">
                    <span className="text-[10px] font-medium text-[#7D7B75] mr-0.5">Mencionar:</span>
                    {members.map((m) => {
                      const handle = m.user.name.split(/\s+/)[0];
                      return (
                        <button
                          key={m.userId}
                          type="button"
                          onClick={() =>
                            setCommentDraft((prev) =>
                              prev ? `${prev.trimEnd()} @${handle} ` : `@${handle} `
                            )
                          }
                          className="px-2 py-0.5 rounded-full bg-[#F0EFEA] hover:bg-[#0F766E]/12 text-[10px] font-medium text-[#52514C] hover:text-[#0F766E] cursor-pointer transition-colors"
                        >
                          @{handle}
                        </button>
                      );
                    })}
                  </div>
                ) : null}
                <div className="flex items-end gap-2">
                  <textarea
                    rows={2}
                    value={commentDraft}
                    onChange={(e) => setCommentDraft(e.target.value)}
                    placeholder="Escribe un comentario o usa @Nombre para avisar a alguien…"
                    className="flex-1 px-3 py-2 rounded-xl border border-[#E6E4DF] bg-white text-xs text-[#161614] resize-none focus:outline-none focus:ring-2 focus:ring-[#0F766E]/20"
                  />
                  <Button type="submit" size="sm" loading={postingComment}>
                    <Send className="h-3.5 w-3.5" />
                    Enviar
                  </Button>
                </div>
              </form>
            ) : null}

            <div className="space-y-3">
              <h4 className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#161614]">
                <MessageSquare className="h-3.5 w-3.5 text-[#0F766E]" />
                Comentarios ({comments.length})
              </h4>
              {loadingActivity && comments.length === 0 ? (
                <p className="text-xs text-[#64635E]">Cargando conversación…</p>
              ) : comments.length === 0 ? (
                <p className="text-xs text-[#7D7B75]">Aún no hay comentarios en esta tarea.</p>
              ) : (
                <div className="space-y-2.5">
                  {comments.map((comment) => {
                    const canDeleteComment = comment.authorId === currentUserId || isOwner;
                    return (
                      <div
                        key={comment.id}
                        className="p-3 rounded-xl bg-[#F7F6F3] border border-[#E6E4DF] space-y-1.5"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <div className="flex items-center gap-2 min-w-0">
                            <Avatar
                              name={comment.author.name}
                              color={comment.author.avatarColor}
                              avatarUrl={comment.author.avatarUrl}
                              size="xs"
                            />
                            <span className="text-xs font-semibold text-[#161614] truncate">
                              {comment.author.name}
                            </span>
                            <span className="text-[10px] text-[#7D7B75] shrink-0">
                              {formatRelativeOrAbsolute(comment.createdAt)}
                            </span>
                          </div>
                          {canDeleteComment ? (
                            <button
                              type="button"
                              aria-label="Eliminar comentario"
                              onClick={() => void handleDeleteComment(comment.id)}
                              className="p-1 rounded text-[#9A9891] hover:text-[#B91C1C] cursor-pointer"
                            >
                              <Trash2 className="h-3 w-3" />
                            </button>
                          ) : null}
                        </div>
                        <p className="text-xs text-[#52514C] whitespace-pre-wrap leading-relaxed">
                          {comment.content}
                        </p>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>

            <div className="space-y-2.5 pt-3 border-t border-[#E6E4DF]">
              <h4 className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#161614]">
                <History className="h-3.5 w-3.5 text-[#64635E]" />
                Historial de movimientos ({transitions.length})
              </h4>
              {transitions.length === 0 ? (
                <p className="text-xs text-[#7D7B75]">Sin movimientos registrados.</p>
              ) : (
                <div className="space-y-2">
                  {transitions.map((tr) => (
                    <div
                      key={tr.id}
                      className="flex items-start gap-2 text-[11px] text-[#64635E]"
                    >
                      <Avatar
                        name={tr.movedBy.name}
                        color={tr.movedBy.avatarColor}
                        avatarUrl={tr.movedBy.avatarUrl}
                        size="xs"
                      />
                      <p className="flex-1 leading-snug">
                        <span className="font-semibold text-[#161614]">{tr.movedBy.name}</span>{' '}
                        {tr.fromColumn
                          ? `movió de ${tr.fromColumn.title} → ${tr.toColumn.title}`
                          : `creó la tarea en ${tr.toColumn.title}`}
                        <span className="block text-[10px] text-[#9A9891]">
                          {formatRelativeOrAbsolute(tr.createdAt)}
                        </span>
                      </p>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        ) : null}
      </div>
    </Modal>
  );
}
