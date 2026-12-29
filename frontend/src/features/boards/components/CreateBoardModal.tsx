import { useState, type FormEvent } from 'react';
import { BookOpen, Compass, Kanban, Zap } from 'lucide-react';
import { Button } from '../../../shared/components/Button';
import { Input, Textarea } from '../../../shared/components/Input';
import { Modal } from '../../../shared/components/Modal';
import { cn } from '../../../shared/utils/cn';
import type { BoardTemplate } from '../types/board.types';

const BOARD_TEMPLATES: Array<{
  id: BoardTemplate;
  name: string;
  desc: string;
  icon: React.ReactNode;
}> = [
  {
    id: 'KANBAN',
    name: 'Kanban Clásico',
    desc: 'Backlog · En progreso · En revisión · Completado',
    icon: <Kanban className="h-4 w-4 text-[#0F766E]" />,
  },
  {
    id: 'SCRUM',
    name: 'Sprint Scrum',
    desc: 'Sprint Backlog · En desarrollo · Code Review · QA · Completado',
    icon: <Zap className="h-4 w-4 text-[#1D4ED8]" />,
  },
  {
    id: 'STUDY',
    name: 'Estudio / Personal',
    desc: 'Por estudiar · Enfocándome hoy · Repaso · Completado',
    icon: <BookOpen className="h-4 w-4 text-[#7C3AED]" />,
  },
  {
    id: 'ROADMAP',
    name: 'Roadmap Producto',
    desc: 'Ideas · Próximo · En construcción · Completado',
    icon: <Compass className="h-4 w-4 text-[#D97706]" />,
  },
];

interface CreateBoardModalProps {
  open: boolean;
  onClose: () => void;
  onSubmit: (payload: {
    title: string;
    description?: string | null;
    template?: BoardTemplate;
  }) => Promise<unknown>;
}

export function CreateBoardModal({ open, onClose, onSubmit }: CreateBoardModalProps) {
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [template, setTemplate] = useState<BoardTemplate>('KANBAN');
  const [busy, setBusy] = useState(false);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;
    setBusy(true);
    try {
      const ok = await onSubmit({
        title: title.trim(),
        description: description.trim() || null,
        template,
      });
      if (ok) {
        setTitle('');
        setDescription('');
        setTemplate('KANBAN');
        onClose();
      }
    } finally {
      setBusy(false);
    }
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Crear nuevo tablero"
      subtitle="Elige una plantilla y empieza con columnas y etiquetas listas."
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        <Input
          id="board-title"
          label="Nombre del tablero"
          placeholder="Ej: Lanzamiento Producto Q1"
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          minLength={2}
          required
          autoFocus
        />
        <Textarea
          id="board-desc"
          label="Descripción (opcional)"
          placeholder="Objetivo principal del tablero…"
          rows={2}
          value={description}
          onChange={(e) => setDescription(e.target.value)}
        />

        <div className="space-y-1.5">
          <span className="block text-xs font-medium text-[#161614]">Plantilla de flujo</span>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
            {BOARD_TEMPLATES.map((tpl) => {
              const active = template === tpl.id;
              return (
                <button
                  key={tpl.id}
                  type="button"
                  onClick={() => setTemplate(tpl.id)}
                  className={cn(
                    'p-2.5 rounded-xl border text-left transition-all cursor-pointer space-y-1',
                    active
                      ? 'border-[#0F766E] bg-[#0F766E]/6 ring-1 ring-[#0F766E]/30'
                      : 'border-[#E6E4DF] bg-white hover:bg-[#F7F6F3]'
                  )}
                >
                  <div className="flex items-center gap-2">
                    {tpl.icon}
                    <span className="text-xs font-semibold text-[#161614]">{tpl.name}</span>
                  </div>
                  <p className="text-[10.5px] text-[#64635E] leading-snug">{tpl.desc}</p>
                </button>
              );
            })}
          </div>
        </div>

        <div className="flex justify-end gap-2 pt-2">
          <Button variant="secondary" onClick={onClose}>
            Cancelar
          </Button>
          <Button type="submit" loading={busy}>
            Crear tablero
          </Button>
        </div>
      </form>
    </Modal>
  );
}
