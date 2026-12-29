import { useEffect, useState, type FormEvent } from 'react';
import { CheckCircle2 } from 'lucide-react';
import { Button } from '../../../shared/components/Button';
import { Input } from '../../../shared/components/Input';

interface LoginFormProps {
  submitting: boolean;
  error: string | null;
  defaultEmail?: string;
  successNotice?: string | null;
  onForgotPassword?: () => void;
  onSubmit: (values: { email: string; password: string }) => Promise<boolean>;
}

export function LoginForm({
  submitting,
  error,
  defaultEmail = '',
  successNotice,
  onForgotPassword,
  onSubmit,
}: LoginFormProps) {
  const [email, setEmail] = useState(defaultEmail);
  const [password, setPassword] = useState('');

  useEffect(() => {
    if (defaultEmail) setEmail(defaultEmail);
  }, [defaultEmail]);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    await onSubmit({ email: email.trim(), password });
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      {successNotice ? (
        <div className="px-3 py-2.5 rounded-lg bg-[#0F766E]/10 border border-[#0F766E]/25 text-xs text-[#0F766E] flex items-start gap-2">
          <CheckCircle2 className="h-4 w-4 shrink-0 mt-0.5" />
          <span>{successNotice}</span>
        </div>
      ) : null}

      <Input
        id="login-email"
        type="email"
        label="Correo electrónico"
        placeholder="tu@equipo.com"
        value={email}
        onChange={(e) => setEmail(e.target.value)}
        autoComplete="email"
        required
      />

      <div className="space-y-1.5">
        <div className="flex items-center justify-between gap-2">
          <label htmlFor="login-password" className="block text-xs font-medium text-[#161614]">
            Contraseña
          </label>
          {onForgotPassword ? (
            <button
              type="button"
              onClick={onForgotPassword}
              className="text-[11px] font-medium text-[#0F766E] hover:underline cursor-pointer"
            >
              ¿Olvidaste tu contraseña?
            </button>
          ) : null}
        </div>
        <Input
          id="login-password"
          type="password"
          placeholder="••••••••"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          autoComplete="current-password"
          required
        />
      </div>

      {error ? (
        <div className="px-3 py-2 rounded-lg bg-[#DC2626]/8 border border-[#DC2626]/20 text-xs text-[#B91C1C]">
          {error}
        </div>
      ) : null}
      <Button type="submit" size="lg" loading={submitting} className="w-full">
        Iniciar sesión
      </Button>
    </form>
  );
}
