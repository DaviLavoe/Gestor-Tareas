import { useState, type FormEvent } from 'react';
import { Button } from '../../../shared/components/Button';
import { Input, Textarea } from '../../../shared/components/Input';
import { Modal } from '../../../shared/components/Modal';

interface CreateBoardModalProps {
  open: boolean;
  onClose: () => void;
  onSubmit: (payload: { title: string; description?: string | null }) => Promise<unknown>;
}

export function CreateBoardModal({ open, onClose, onSubmit }: CreateBoardModalProps) {
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [busy, setBusy] = useState(false);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;
    setBusy(true);
    try {
      const ok = await onSubmit({ title: title.trim(), description: description.trim() || null });
      if (ok) {
        setTitle('');
        setDescription('');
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
      subtitle="Se crearán columnas sugeridas con límites WIP equilibrados."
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
          rows={3}
          value={description}
          onChange={(e) => setDescription(e.target.value)}
        />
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
