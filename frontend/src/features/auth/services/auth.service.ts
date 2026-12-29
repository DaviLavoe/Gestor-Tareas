import { apiRequest } from '../../../shared/api/httpClient';
import type {
  AuthProvidersResponse,
  AuthResponse,
  LoginPayload,
  PublicUser,
  RegisterPayload,
} from '../types/auth.types';

export const authService = {
  getProviders() {
    return apiRequest<AuthProvidersResponse>('/auth/providers');
  },

  register(payload: RegisterPayload) {
    return apiRequest<AuthResponse>('/auth/register', { method: 'POST', body: payload });
  },

  login(payload: LoginPayload) {
    return apiRequest<AuthResponse>('/auth/login', { method: 'POST', body: payload });
  },

  loginWithGoogle(credential: string) {
    return apiRequest<AuthResponse>('/auth/google', { method: 'POST', body: { credential } });
  },

  me() {
    return apiRequest<PublicUser>('/auth/me');
  },
};
