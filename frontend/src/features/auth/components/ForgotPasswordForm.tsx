import { useState, type FormEvent } from 'react';
import { ArrowLeft, MailCheck, RefreshCw } from 'lucide-react';
import { Button } from '../../../shared/components/Button';
import { Input } from '../../../shared/components/Input';
import { ApiClientError } from '../../../shared/types/api.types';
import { authService } from '../services/auth.service';

interface ForgotPasswordFormProps {
  onBackToLogin: () => void;
  onSuccess: (email: string) => void;
}

export function ForgotPasswordForm({ onBackToLogin, onSuccess }: ForgotPasswordFormProps) {
  const [step, setStep] = useState<'email' | 'verify'>('email');
  const [email, setEmail] = useState('');
  const [code, setCode] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [devCode, setDevCode] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [resending, setResending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [info, setInfo] = useState<string | null>(null);

  const sendCode = async (targetEmail: string, isResend = false) => {
    setError(null);
    setInfo(null);
    if (isResend) {
      setResending(true);
    } else {
      setBusy(true);
    }
    try {
      const res = await authService.forgotPassword(targetEmail);
      setDevCode(res.devCode ?? null);
      setStep('verify');
      if (isResend) {
        setInfo('Enviamos un nuevo código de verificación a tu correo.');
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

  const handleRequestSubmit = async (e: FormEvent) => {
    e.preventDefault();
    const trimmed = email.trim();
    if (!trimmed) return;
    await sendCode(trimmed, false);
  };

  const handleResetSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    setInfo(null);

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
      await authService.resetPassword({
        email: email.trim(),
        code: code.trim(),
        newPassword,
      });
      onSuccess(email.trim());
    } catch (err) {
      setError(
        err instanceof ApiClientError
          ? err.message
          : 'No se pudo actualizar la contraseña'
      );
    } finally {
      setBusy(false);
    }
  };

  if (step === 'email') {
    return (
      <form onSubmit={handleRequestSubmit} className="space-y-4">
        <p className="text-xs text-[#64635E] leading-relaxed">
          Ingresa el correo con el que te registraste. Te enviaremos un{' '}
          <strong className="text-[#161614]">código de 6 dígitos</strong> para validar tu identidad
          y crear una nueva contraseña.
        </p>

        <Input
          id="recover-email"
          type="email"
          label="Correo electrónico registrado"
          placeholder="tu@equipo.com"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          autoComplete="email"
          required
          autoFocus
        />

        {error ? (
          <div className="px-3 py-2 rounded-lg bg-[#DC2626]/8 border border-[#DC2626]/20 text-xs text-[#B91C1C]">
            {error}
          </div>
        ) : null}

        <Button type="submit" size="lg" loading={busy} className="w-full">
          Enviar código de verificación
        </Button>

        <button
          type="button"
          onClick={onBackToLogin}
          className="w-full h-9 text-xs font-medium text-[#64635E] hover:text-[#161614] inline-flex items-center justify-center gap-1.5 cursor-pointer"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          Volver a iniciar sesión
        </button>
      </form>
    );
  }

  return (
    <form onSubmit={handleResetSubmit} className="space-y-4">
      <div className="px-3.5 py-2.5 rounded-xl bg-[#0F766E]/8 border border-[#0F766E]/20 text-xs text-[#52514C] flex items-start gap-2.5">
        <MailCheck className="h-4 w-4 text-[#0F766E] shrink-0 mt-0.5" />
        <p className="leading-relaxed">
          Enviamos un código de 6 dígitos a{' '}
          <strong className="text-[#161614] break-all">{email.trim()}</strong>. Vence en 15 minutos.
        </p>
      </div>

      {devCode ? (
        <div className="px-3 py-2 rounded-xl bg-[#D97706]/10 border border-[#D97706]/30 text-[11px] text-[#B45309] space-y-1">
          <p className="font-semibold">Modo desarrollo (SMTP sin configurar)</p>
          <p>
            Tu código temporal de prueba es:{' '}
            <strong data-testid="dev-verification-code" className="font-mono text-sm tracking-widest">
              {devCode}
            </strong>
          </p>
        </div>
      ) : null}

      {info ? (
        <div className="px-3 py-2 rounded-lg bg-[#0F766E]/10 border border-[#0F766E]/20 text-xs text-[#0F766E]">
          {info}
        </div>
      ) : null}

      <Input
        id="recover-code"
        type="text"
        inputMode="numeric"
        maxLength={6}
        label="Código de verificación (6 dígitos)"
        placeholder="123456"
        value={code}
        onChange={(e) => setCode(e.target.value.replace(/\D/g, '').slice(0, 6))}
        className="tracking-[0.25em] font-semibold tabular-nums"
        required
        autoFocus
      />

      <Input
        id="recover-new-password"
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
        id="recover-confirm-password"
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

      <Button type="submit" size="lg" loading={busy} className="w-full">
        Actualizar contraseña
      </Button>

      <div className="flex items-center justify-between text-[11px] pt-1">
        <button
          type="button"
          onClick={() => {
            setStep('email');
            setCode('');
            setDevCode(null);
            setError(null);
            setInfo(null);
          }}
          className="font-medium text-[#64635E] hover:text-[#161614] cursor-pointer"
        >
          Cambiar correo
        </button>
        <button
          type="button"
          disabled={resending}
          onClick={() => void sendCode(email.trim(), true)}
          className="inline-flex items-center gap-1 font-medium text-[#0F766E] hover:underline cursor-pointer disabled:opacity-50"
        >
          <RefreshCw className={`h-3 w-3 ${resending ? 'animate-spin' : ''}`} />
          Reenviar código
        </button>
      </div>
    </form>
  );
}
