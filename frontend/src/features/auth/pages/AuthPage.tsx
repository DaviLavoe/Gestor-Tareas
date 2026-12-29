import { useState } from 'react';
import { Navigate } from 'react-router-dom';
import { Activity, Layers3, Moon, Radio, ShieldCheck, Sun } from 'lucide-react';
import { useThemeStore } from '../../../shared/hooks/theme.store';
import { ForgotPasswordForm } from '../components/ForgotPasswordForm';
import { GoogleSignInButton } from '../components/GoogleSignInButton';
import { LoginForm } from '../components/LoginForm';
import { RegisterForm } from '../components/RegisterForm';
import { useAuth } from '../hooks/useAuth';

export function AuthPage() {
  const [mode, setMode] = useState<'login' | 'register' | 'forgot'>('login');
  const [prefilledEmail, setPrefilledEmail] = useState('');
  const [successNotice, setSuccessNotice] = useState<string | null>(null);
  const { isAuthenticated, submitting, error, setError, login, register, loginWithGoogle } =
    useAuth();
  const { theme, toggleTheme } = useThemeStore();

  if (isAuthenticated) {
    return <Navigate to="/" replace />;
  }

  const switchMode = (next: 'login' | 'register' | 'forgot') => {
    setError(null);
    setSuccessNotice(null);
    setMode(next);
  };

  return (
    <div className="min-h-dvh bg-[#F7F6F3] flex flex-col lg:flex-row relative">
      <button
        type="button"
        onClick={toggleTheme}
        aria-label={theme === 'dark' ? 'Cambiar a modo claro' : 'Cambiar a modo oscuro'}
        title={theme === 'dark' ? 'Modo claro' : 'Modo oscuro'}
        className="absolute top-4 right-4 z-10 h-9 w-9 rounded-xl bg-white border border-[#E6E4DF] text-[#52514C] hover:text-[#161614] hover:bg-[#F0EFEA] flex items-center justify-center shadow-xs transition-colors cursor-pointer"
      >
        {theme === 'dark' ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
      </button>

      <section className="hidden lg:flex lg:w-[48%] bg-[#161614] text-[#F7F6F3] p-12 flex-col justify-between relative overflow-hidden">
        <div
          className="absolute inset-0 opacity-20 pointer-events-none"
          style={{
            backgroundImage:
              'radial-gradient(circle at 20% 25%, #0F766E 0%, transparent 45%), radial-gradient(circle at 80% 80%, #134E4A 0%, transparent 42%)',
          }}
        />
        <div className="relative flex items-center gap-2.5">
          <div className="h-9 w-9 rounded-xl bg-[#0F766E] flex items-center justify-center shadow-sm">
            <Layers3 className="h-5 w-5 text-white" />
          </div>
          <span className="font-display font-bold text-lg tracking-tight">Kinetik</span>
        </div>

        <div className="relative max-w-md space-y-6">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full border border-white/15 bg-white/5 text-xs text-[#A7F3D0]">
            <Radio className="h-3.5 w-3.5" />
            Live Focus Capsule & Flow Radar
          </div>
          <h1 className="text-4xl font-bold leading-[1.1] tracking-tight text-white">
            Kanban en tiempo real pensado para proteger tu enfoque.
          </h1>
          <p className="text-sm text-[#B8B6AF] leading-relaxed prose-cap">
            Organiza tableros, asigna tareas y detecta cuellos de botella antes de que frenen a tu
            equipo. Con sesiones de enfoque sincronizadas en vivo y radar automático de estancamiento.
          </p>

          <div className="grid grid-cols-2 gap-3 pt-2">
            <div className="p-3.5 rounded-xl bg-white/5 border border-white/10">
              <Activity className="h-4 w-4 text-[#5EEAD4] mb-2" />
              <p className="text-xs font-semibold text-white">Flow Aging & WIP Guard</p>
              <p className="text-[11px] text-[#A6A49E] mt-0.5">
                Límites por columna y alertas de tarjetas detenidas.
              </p>
            </div>
            <div className="p-3.5 rounded-xl bg-white/5 border border-white/10">
              <ShieldCheck className="h-4 w-4 text-[#5EEAD4] mb-2" />
              <p className="text-xs font-semibold text-white">Aislamiento por tablero</p>
              <p className="text-[11px] text-[#A6A49E] mt-0.5">
                Roles y validación estricta en PostgreSQL (Neon).
              </p>
            </div>
          </div>
        </div>

        <p className="relative text-xs text-[#7D7B75]">
          Arquitectura modular · Express + Prisma + Neon + Socket.IO
        </p>
      </section>

      <main className="flex-1 flex items-center justify-center p-6 lg:p-12">
        <div className="w-full max-w-md space-y-6">
          <div className="lg:hidden text-center space-y-1.5">
            <div className="inline-flex items-center gap-2.5 justify-center">
              <div className="h-9 w-9 rounded-xl bg-[#0F766E] flex items-center justify-center shadow-xs">
                <Layers3 className="h-5 w-5 text-white" />
              </div>
              <span className="font-display font-bold text-xl tracking-tight">Kinetik</span>
            </div>
            <p className="text-xs text-[#64635E]">
              Kanban en tiempo real con Live Focus Capsule & Flow Radar
            </p>
          </div>

          <div className="bg-white border border-[#E6E4DF] rounded-2xl p-7 shadow-xs space-y-6">
            <div>
              <h2 className="text-2xl font-bold text-[#161614]">
                {mode === 'login'
                  ? 'Bienvenido de vuelta'
                  : mode === 'register'
                    ? 'Crea tu espacio'
                    : 'Recuperar contraseña'}
              </h2>
              <p className="text-sm text-[#64635E] mt-1">
                {mode === 'login'
                  ? 'Ingresa para continuar gestionando tus tableros.'
                  : mode === 'register'
                    ? 'Empieza a colaborar en tiempo real en segundos.'
                    : 'Verifica tu correo con un código de 6 dígitos.'}
              </p>
            </div>

            {mode !== 'forgot' ? (
              <div className="grid grid-cols-2 p-1 rounded-xl bg-[#F1F0EC] border border-[#E6E4DF]">
                <button
                  type="button"
                  onClick={() => switchMode('login')}
                  className={`h-8 rounded-lg text-xs font-semibold transition-all duration-150 cursor-pointer ${
                    mode === 'login'
                      ? 'bg-white text-[#161614] shadow-xs'
                      : 'text-[#64635E] hover:text-[#161614]'
                  }`}
                >
                  Iniciar sesión
                </button>
                <button
                  type="button"
                  onClick={() => switchMode('register')}
                  className={`h-8 rounded-lg text-xs font-semibold transition-all duration-150 cursor-pointer ${
                    mode === 'register'
                      ? 'bg-white text-[#161614] shadow-xs'
                      : 'text-[#64635E] hover:text-[#161614]'
                  }`}
                >
                  Registrarse
                </button>
              </div>
            ) : null}

            {mode === 'login' ? (
              <LoginForm
                submitting={submitting}
                error={error}
                defaultEmail={prefilledEmail}
                successNotice={successNotice}
                onForgotPassword={() => switchMode('forgot')}
                onSubmit={login}
              />
            ) : mode === 'register' ? (
              <RegisterForm submitting={submitting} error={error} onSubmit={register} />
            ) : (
              <ForgotPasswordForm
                onBackToLogin={() => switchMode('login')}
                onSuccess={(updatedEmail) => {
                  setPrefilledEmail(updatedEmail);
                  setError(null);
                  setSuccessNotice(
                    'Contraseña actualizada correctamente. Ya puedes iniciar sesión.'
                  );
                  setMode('login');
                }}
              />
            )}

            {mode !== 'forgot' ? (
              <GoogleSignInButton disabled={submitting} onCredential={loginWithGoogle} />
            ) : null}
          </div>
        </div>
      </main>
    </div>
  );
}
