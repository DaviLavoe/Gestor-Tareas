import { useEffect, useState, type FormEvent } from 'react';
import { KeyRound, MailCheck, RefreshCw } from 'lucide-react';
import { Button } from '../../../shared/components/Button';
import { Input } from '../../../shared/components/Input';
import { Modal } from '../../../shared/components/Modal';
import { toast } from '../../../shared/hooks/toast.store';
import { ApiClientError } from '../../../shared/types/api.types';
import { authService } from '../services/auth.service';

interface ChangePasswordModalProps {
  open: boolean;
  email: string;
  onClose: () => void;
}

export function ChangePasswordModal({ open, email, onClose }: ChangePasswordModalProps) {
  const [step, setStep] = useState<'request' | 'verify'>('request');
  const [code, setCode] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [devCode, setDevCode] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [resending, setResending] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (open) {
      setStep('request');
      setCode('');
      setNewPassword('');
      setConfirmPassword('');
      setDevCode(null);
      setError(null);
      setBusy(false);
      setResending(false);
    }
  }, [open]);

  const sendCode = async (isResend = false) => {
    setError(null);
    if (isResend) {
      setResending(true);
    } else {
      setBusy(true);
    }
    try {
      const res = await authService.requestPasswordUpdateCode();
      setDevCode(res.devCode ?? null);
      setStep('verify');
      if (isResend) {
        toast.info('Nuevo código enviado a tu correo');
      }
    } catch (err) {
      setError(
        err instanceof ApiClientError
          ? err.message
          : 'No se pudo enviar el código de verificación'
      );
    } finally {
      setBusy(false);
      setResending(false);
    }
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);

    if (!/^\d{6}$/.test(code.trim())) {
      setError('El código de verificación debe tener 6 dígitos');
      return;
    }
    if (newPassword.length < 8) {
      setError('La contraseña debe tener al menos 8 caracteres');
      return;
    }
    if (newPassword !== confirmPassword) {
      setError('Las contraseñas no coinciden');
      return;
    }

    setBusy(true);
    try {
      await authService.updatePasswordWithCode({
        code: code.trim(),
        newPassword,
      });
      toast.success('Contraseña actualizada correctamente');
      onClose();
    } catch (err) {
      setError(
        err instanceof ApiClientError ? err.message : 'No se pudo actualizar la contraseña'
      );
    } finally {
      setBusy(false);
    }
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Actualizar contraseña"
      subtitle="Protegido con código de verificación por correo."
      maxWidthClass="max-w-md"
    >
      {step === 'request' ? (
        <div className="space-y-4">
          <div className="p-3.5 rounded-xl bg-[#F7F6F3] border border-[#E6E4DF] flex items-start gap-3">
            <div className="h-8 w-8 rounded-lg bg-[#0F766E]/10 text-[#0F766E] flex items-center justify-center shrink-0">
              <KeyRound className="h-4 w-4" />
            </div>
            <div className="text-xs text-[#52514C] space-y-1">
              <p className="font-semibold text-[#161614] break-all">{email}</p>
              <p className="leading-relaxed">
                Por seguridad, enviaremos un código de verificación de 6 dígitos a tu correo
                registrado para confirmar el cambio.
              </p>
            </div>
          </div>

          {error ? (
            <div className="px-3 py-2 rounded-lg bg-[#DC2626]/8 border border-[#DC2626]/20 text-xs text-[#B91C1C]">
              {error}
            </div>
          ) : null}

          <div className="flex justify-end gap-2 pt-1">
            <Button variant="secondary" onClick={onClose}>
              Cancelar
            </Button>
            <Button loading={busy} onClick={() => void sendCode(false)}>
              Enviar código a mi correo
            </Button>
          </div>
        </div>
      ) : (
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="px-3.5 py-2.5 rounded-xl bg-[#0F766E]/8 border border-[#0F766E]/20 text-xs text-[#52514C] flex items-start gap-2.5">
            <MailCheck className="h-4 w-4 text-[#0F766E] shrink-0 mt-0.5" />
            <p className="leading-relaxed">
              Ingresa el código de 6 dígitos enviado a{' '}
              <strong className="text-[#161614] break-all">{email}</strong>.
            </p>
          </div>

          {devCode ? (
            <div className="px-3 py-2 rounded-xl bg-[#D97706]/10 border border-[#D97706]/30 text-[11px] text-[#B45309] space-y-1">
              <p className="font-semibold">Modo desarrollo (SMTP sin configurar)</p>
              <p>
                Tu código temporal de prueba es:{' '}
                <strong
                  data-testid="dev-verification-code"
                  className="font-mono text-sm tracking-widest"
                >
                  {devCode}
                </strong>
              </p>
            </div>
          ) : null}

          <Input
            id="update-pwd-code"
            type="text"
            inputMode="numeric"
            maxLength={6}
            label="Código de verificación"
            placeholder="123456"
            value={code}
            onChange={(e) => setCode(e.target.value.replace(/\D/g, '').slice(0, 6))}
            className="tracking-[0.25em] font-semibold tabular-nums"
            required
            autoFocus
          />

          <Input
            id="update-pwd-new"
            type="password"
            label="Nueva contraseña"
            placeholder="Mínimo 8 caracteres"
            value={newPassword}
            onChange={(e) => setNewPassword(e.target.value)}
            autoComplete="new-password"
            minLength={8}
            required
          />

          <Input
            id="update-pwd-confirm"
            type="password"
            label="Confirmar nueva contraseña"
            placeholder="Repite la nueva contraseña"
            value={confirmPassword}
            onChange={(e) => setConfirmPassword(e.target.value)}
            autoComplete="new-password"
            minLength={8}
            required
          />

          {error ? (
            <div className="px-3 py-2 rounded-lg bg-[#DC2626]/8 border border-[#DC2626]/20 text-xs text-[#B91C1C]">
              {error}
            </div>
          ) : null}

          <div className="flex items-center justify-between gap-2 pt-2 border-t border-[#E6E4DF]">
            <button
              type="button"
              disabled={resending}
              onClick={() => void sendCode(true)}
              className="inline-flex items-center gap-1 text-[11px] font-medium text-[#0F766E] hover:underline cursor-pointer disabled:opacity-50"
            >
              <RefreshCw className={`h-3 w-3 ${resending ? 'animate-spin' : ''}`} />
              Reenviar código
            </button>
            <div className="flex gap-2">
              <Button variant="secondary" size="sm" onClick={onClose}>
                Cancelar
              </Button>
              <Button type="submit" size="sm" loading={busy}>
                Actualizar contraseña
              </Button>
            </div>
          </div>
        </form>
      )}
    </Modal>
  );
}
