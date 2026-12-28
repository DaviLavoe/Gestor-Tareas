import { useState, type FormEvent } from 'react';
import { Button } from '../../../shared/components/Button';
import { Input } from '../../../shared/components/Input';

interface LoginFormProps {
  submitting: boolean;
  error: string | null;
  onSubmit: (values: { email: string; password: string }) => Promise<boolean>;
}

export function LoginForm({ submitting, error, onSubmit }: LoginFormProps) {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    await onSubmit({ email: email.trim(), password });
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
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
      <Input
        id="login-password"
        type="password"
        label="Contraseña"
        placeholder="••••••••"
        value={password}
        onChange={(e) => setPassword(e.target.value)}
        autoComplete="current-password"
        required
      />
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
