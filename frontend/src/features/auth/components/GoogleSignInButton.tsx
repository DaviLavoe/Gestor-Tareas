import { useEffect, useRef, useState } from 'react';
import { ExternalLink, Info } from 'lucide-react';
import { authService } from '../services/auth.service';

const DEFAULT_GOOGLE_CLIENT_ID =
  '949987505281-gsmc7icv7r71b5599m09cof9gg6q3731.apps.googleusercontent.com';

interface GoogleCredentialResponse {
  credential?: string;
}

interface GoogleAccountsId {
  initialize: (config: {
    client_id: string;
    callback: (response: GoogleCredentialResponse) => void;
    auto_select?: boolean;
  }) => void;
  renderButton: (
    parent: HTMLElement,
    options: {
      theme?: 'outline' | 'filled_blue' | 'filled_black';
      size?: 'large' | 'medium' | 'small';
      text?: 'signin_with' | 'signup_with' | 'continue_with' | 'signin';
      shape?: 'rectangular' | 'pill' | 'circle' | 'square';
      locale?: string;
      width?: number;
    }
  ) => void;
}

declare global {
  interface Window {
    google?: {
      accounts?: {
        id?: GoogleAccountsId;
      };
    };
  }
}

const GSI_SCRIPT_ID = 'google-identity-services-script';

interface GoogleSignInButtonProps {
  disabled?: boolean;
  onCredential: (credential: string) => Promise<boolean>;
}

function GoogleIcon() {
  return (
    <svg className="h-4 w-4 shrink-0" viewBox="0 0 24 24" aria-hidden="true">
      <path
        fill="#4285F4"
        d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92a5.06 5.06 0 0 1-2.2 3.32v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.1z"
      />
      <path
        fill="#34A853"
        d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
      />
      <path
        fill="#FBBC05"
        d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"
      />
      <path
        fill="#EA4335"
        d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"
      />
    </svg>
  );
}

export function GoogleSignInButton({ disabled, onCredential }: GoogleSignInButtonProps) {
  const [clientId, setClientId] = useState<string | null>(
    (import.meta.env.VITE_GOOGLE_CLIENT_ID as string | undefined)?.trim() ||
      DEFAULT_GOOGLE_CLIENT_ID
  );
  const [showSetupHelp, setShowSetupHelp] = useState(false);
  const [sdkReady, setSdkReady] = useState(false);
  const [sdkError, setSdkError] = useState(false);
  const buttonContainerRef = useRef<HTMLDivElement | null>(null);
  const onCredentialRef = useRef(onCredential);

  useEffect(() => {
    onCredentialRef.current = onCredential;
  }, [onCredential]);

  useEffect(() => {
    let active = true;
    authService
      .getProviders()
      .then((res) => {
        if (active && res.googleClientId && res.googleClientId !== clientId) {
          setClientId(res.googleClientId);
        }
      })
      .catch(() => {
        // Keep fallback clientId
      });
    return () => {
      active = false;
    };
  }, [clientId]);

  useEffect(() => {
    if (!clientId) return;
    setSdkError(false);

    const initialize = () => {
      const gsi = window.google?.accounts?.id;
      const container = buttonContainerRef.current;
      if (!gsi || !container) return;

      gsi.initialize({
        client_id: clientId,
        callback: (response) => {
          if (response.credential) {
            void onCredentialRef.current(response.credential);
          }
        },
      });
      container.innerHTML = '';
      gsi.renderButton(container, {
        theme: 'outline',
        size: 'large',
        text: 'continue_with',
        shape: 'rectangular',
        locale: 'es',
        width: Math.min(360, container.clientWidth || 320),
      });
      setSdkReady(true);
    };

    const handleError = () => {
      setSdkError(true);
      setSdkReady(false);
    };

    if (window.google?.accounts?.id) {
      initialize();
      return;
    }

    let script = document.getElementById(GSI_SCRIPT_ID) as HTMLScriptElement | null;
    if (!script) {
      script = document.createElement('script');
      script.id = GSI_SCRIPT_ID;
      script.src = 'https://accounts.google.com/gsi/client';
      script.async = true;
      script.defer = true;
      document.head.appendChild(script);
    }

    script.addEventListener('load', initialize);
    script.addEventListener('error', handleError);
    return () => {
      script?.removeEventListener('load', initialize);
      script?.removeEventListener('error', handleError);
    };
  }, [clientId]);

  return (
    <div data-testid="google-signin-section" className="space-y-3">
      <div className="flex items-center gap-3">
        <span className="h-px flex-1 bg-[#E6E4DF]" />
        <span className="text-[11px] font-medium text-[#7D7B75] whitespace-nowrap">
          o continúa con
        </span>
        <span className="h-px flex-1 bg-[#E6E4DF]" />
      </div>

      {clientId && !sdkError ? (
        <div className="flex flex-col items-center justify-center min-h-[42px]">
          <div ref={buttonContainerRef} className="w-full flex justify-center" />
          {!sdkReady ? (
            <span className="text-xs text-[#7D7B75] py-2">Cargando botón de Google…</span>
          ) : null}
        </div>
      ) : (
        <div className="space-y-2.5">
          <button
            type="button"
            disabled={disabled}
            onClick={() => setShowSetupHelp((v) => !v)}
            className="w-full h-10 px-4 rounded-xl border border-[#E6E4DF] bg-white hover:bg-[#F7F6F3] text-sm font-medium text-[#161614] flex items-center justify-center gap-2.5 transition-colors cursor-pointer disabled:opacity-50"
          >
            <GoogleIcon />
            <span>Continuar con Google</span>
          </button>

          {showSetupHelp ? (
            <div className="p-3.5 rounded-xl bg-[#F7F6F3] border border-[#E6E4DF] text-xs text-[#52514C] space-y-2 animate-pop-in">
              <div className="flex items-start gap-2">
                <Info className="h-4 w-4 text-[#0F766E] shrink-0 mt-0.5" />
                <div className="space-y-1.5">
                  <p className="font-semibold text-[#161614]">
                    {sdkError
                      ? 'No se pudo cargar Google Identity Services'
                      : 'Activa el inicio de sesión con Google en 3 pasos'}
                  </p>
                  {sdkError ? (
                    <p className="text-[11px] leading-relaxed">
                      Verifica tu conexión a internet o desactiva bloqueadores de scripts para{' '}
                      <code className="px-1 rounded bg-[#F0EFEA]">accounts.google.com</code>.
                    </p>
                  ) : (
                    <>
                      <ol className="list-decimal list-inside space-y-1 text-[11px] leading-relaxed">
                        <li>
                          Crea un <strong>ID de cliente OAuth 2.0 (Aplicación web)</strong> en
                          Google Cloud Console.
                        </li>
                        <li>
                          Agrega{' '}
                          <code className="px-1 rounded bg-[#F0EFEA]">http://localhost:5173</code> y
                          tu dominio de Vercel en <em>Orígenes autorizados de JavaScript</em>.
                        </li>
                        <li>
                          Pega tu Client ID en{' '}
                          <code className="px-1 rounded bg-[#F0EFEA]">GOOGLE_CLIENT_ID</code> (en{' '}
                          <code className="px-1 rounded bg-[#F0EFEA]">.env</code> y en Vercel) y
                          reinicia el servidor.
                        </li>
                      </ol>
                      <a
                        href="https://console.cloud.google.com/apis/credentials"
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#0F766E] hover:underline"
                      >
                        Abrir Google Cloud Console
                        <ExternalLink className="h-3 w-3" />
                      </a>
                    </>
                  )}
                </div>
              </div>
            </div>
          ) : null}
        </div>
      )}
    </div>
  );
}
