import { useState, type FormEvent } from 'react';
import { Trash2, UserPlus } from 'lucide-react';
import { Avatar } from '../../../shared/components/Avatar';
import { Badge } from '../../../shared/components/Badge';
import { Button } from '../../../shared/components/Button';
import { Input } from '../../../shared/components/Input';
import { Modal } from '../../../shared/components/Modal';
import type { BoardDetail } from '../types/board.types';

interface InviteMemberModalProps {
  open: boolean;
  onClose: () => void;
  board: BoardDetail;
  onInvite: (email: string, role: 'EDITOR' | 'VIEWER') => Promise<boolean>;
  onUpdateRole: (userId: string, role: 'EDITOR' | 'VIEWER') => Promise<void>;
  onRemove: (userId: string) => Promise<void>;
}

export function InviteMemberModal({
  open,
  onClose,
  board,
  onInvite,
  onUpdateRole,
  onRemove,
}: InviteMemberModalProps) {
  const [email, setEmail] = useState('');
  const [role, setRole] = useState<'EDITOR' | 'VIEWER'>('EDITOR');
  const [busy, setBusy] = useState(false);

  const isOwner = board.myRole === 'OWNER';

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!email.trim()) return;
    setBusy(true);
    try {
      const ok = await onInvite(email.trim(), role);
      if (ok) setEmail('');
    } finally {
      setBusy(false);
    }
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Equipo del tablero"
      subtitle="Solo los miembros invitados pueden ver y colaborar en este tablero."
    >
      <div className="space-y-5">
        {isOwner ? (
          <form
            onSubmit={handleSubmit}
            className="space-y-3 p-3.5 rounded-xl bg-[#F7F6F3] border border-[#E6E4DF]"
          >
            <Input
              id="invite-email"
              type="email"
              label="Invitar por correo registrado"
              placeholder="colega@equipo.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
            />
            <div className="flex items-center justify-between gap-2 flex-wrap">
              <select
                aria-label="Rol del colaborador"
                value={role}
                onChange={(e) => setRole(e.target.value as 'EDITOR' | 'VIEWER')}
                className="h-9 px-2.5 rounded-lg border border-[#E6E4DF] bg-white text-xs"
              >
                <option value="EDITOR">Editor (puede editar y mover tareas)</option>
                <option value="VIEWER">Lector (solo visualización)</option>
              </select>
              <Button type="submit" size="sm" loading={busy}>
                <UserPlus className="h-3.5 w-3.5" />
                Invitar
              </Button>
            </div>
          </form>
        ) : null}

        <div className="space-y-2">
          <p className="text-xs font-semibold text-[#161614]">
            Miembros actuales ({board.members.length})
          </p>
          <div className="divide-y divide-[#F1F0EC] border border-[#E6E4DF] rounded-xl overflow-hidden">
            {board.members.map((member) => (
              <div
                key={member.id}
                className="flex items-center justify-between gap-3 px-3 py-2.5 bg-white"
              >
                <div className="flex items-center gap-2.5 min-w-0">
                  <Avatar
                    name={member.user.name}
                    color={member.user.avatarColor}
                    avatarUrl={member.user.avatarUrl}
                    size="md"
                  />
                  <div className="min-w-0">
                    <p className="text-xs font-semibold text-[#161614] truncate">
                      {member.user.name}
                    </p>
                    <p className="text-[11px] text-[#7D7B75] truncate">{member.user.email}</p>
                  </div>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  {isOwner && member.role !== 'OWNER' ? (
                    <select
                      aria-label={`Rol de ${member.user.name}`}
                      value={member.role}
                      onChange={(e) =>
                        void onUpdateRole(member.userId, e.target.value as 'EDITOR' | 'VIEWER')
                      }
                      className="h-7 px-2 rounded-lg border border-[#E6E4DF] bg-[#F7F6F3] text-[11px] font-medium text-[#161614] cursor-pointer"
                    >
                      <option value="EDITOR">Editor</option>
                      <option value="VIEWER">Lector</option>
                    </select>
                  ) : (
                    <Badge
                      tone={
                        member.role === 'OWNER'
                          ? 'accent'
                          : member.role === 'EDITOR'
                            ? 'info'
                            : 'neutral'
                      }
                    >
                      {member.role === 'OWNER'
                        ? 'Propietario'
                        : member.role === 'EDITOR'
                          ? 'Editor'
                          : 'Lector'}
                    </Badge>
                  )}
                  {isOwner && member.role !== 'OWNER' ? (
                    <button
                      type="button"
                      onClick={() => void onRemove(member.userId)}
                      aria-label={`Remover a ${member.user.name}`}
                      className="p-1 rounded-md text-[#9A9891] hover:text-[#B91C1C] hover:bg-[#DC2626]/8 cursor-pointer"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  ) : null}
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </Modal>
  );
}
