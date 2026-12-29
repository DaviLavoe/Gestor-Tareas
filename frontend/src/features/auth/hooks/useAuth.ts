import { useState } from 'react';
import { ApiClientError } from '../../../shared/types/api.types';
import { authService } from '../services/auth.service';
import { useAuthStore } from '../store/auth.store';
import type { LoginPayload, RegisterPayload } from '../types/auth.types';

export function useAuth() {
  const { user, token, initialized, setSession, clearSession } = useAuthStore();
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const login = async (payload: LoginPayload) => {
    setSubmitting(true);
    setError(null);
    try {
      const res = await authService.login(payload);
      setSession(res.token, res.user);
      return true;
    } catch (err) {
      setError(err instanceof ApiClientError ? err.message : 'No se pudo iniciar sesión');
      return false;
    } finally {
      setSubmitting(false);
    }
  };

  const register = async (payload: RegisterPayload) => {
    setSubmitting(true);
    setError(null);
    try {
      const res = await authService.register(payload);
      setSession(res.token, res.user);
      return true;
    } catch (err) {
      if (err instanceof ApiClientError && err.details?.length) {
        setError(err.details[0].message);
      } else {
        setError(err instanceof ApiClientError ? err.message : 'No se pudo crear la cuenta');
      }
      return false;
    } finally {
      setSubmitting(false);
    }
  };

  const loginWithGoogle = async (credential: string) => {
    setSubmitting(true);
    setError(null);
    try {
      const res = await authService.loginWithGoogle(credential);
      setSession(res.token, res.user);
      return true;
    } catch (err) {
      setError(
        err instanceof ApiClientError ? err.message : 'No se pudo iniciar sesión con Google'
      );
      return false;
    } finally {
      setSubmitting(false);
    }
  };

  return {
    user,
    token,
    initialized,
    isAuthenticated: Boolean(user && token),
    submitting,
    error,
    setError,
    login,
    register,
    loginWithGoogle,
    logout: clearSession,
  };
}
