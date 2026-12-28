import { useState, type FormEvent } from 'react';
import { Button } from '../../../shared/components/Button';
import { Input } from '../../../shared/components/Input';

interface RegisterFormProps {
  submitting: boolean;
  error: string | null;
  onSubmit: (values: { name: string; email: string; password: string }) => Promise<boolean>;
}

export function RegisterForm({ submitting, error, onSubmit }: RegisterFormProps) {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    await onSubmit({ name: name.trim(), email: email.trim(), password });
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <Input
        id="register-name"
        type="text"
        label="Nombre completo"
        placeholder="Ana Morales"
        value={name}
        onChange={(e) => setName(e.target.value)}
        autoComplete="name"
        minLength={2}
        required
      />
      <Input
        id="register-email"
        type="email"
        label="Correo electrónico"
        placeholder="ana@equipo.com"
        value={email}
        onChange={(e) => setEmail(e.target.value)}
        autoComplete="email"
        required
      />
      <Input
        id="register-password"
        type="password"
        label="Contraseña (mínimo 8 caracteres)"
        placeholder="Crea una contraseña segura"
        value={password}
        onChange={(e) => setPassword(e.target.value)}
        autoComplete="new-password"
        minLength={8}
        required
      />
      {error ? (
        <div className="px-3 py-2 rounded-lg bg-[#DC2626]/8 border border-[#DC2626]/20 text-xs text-[#B91C1C]">
          {error}
        </div>
      ) : null}
      <Button type="submit" size="lg" loading={submitting} className="w-full">
        Crear cuenta gratis
      </Button>
    </form>
  );
}
