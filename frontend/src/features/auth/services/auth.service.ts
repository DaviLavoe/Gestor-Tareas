import { apiRequest } from '../../../shared/api/httpClient';
import type {
  AuthProvidersResponse,
  AuthResponse,
  LoginPayload,
  PublicUser,
  RegisterPayload,
  RequestCodeResponse,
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

  forgotPassword(email: string) {
    return apiRequest<RequestCodeResponse>('/auth/forgot-password', {
      method: 'POST',
      body: { email },
    });
  },

  resetPassword(payload: { email: string; code: string; newPassword: string }) {
    return apiRequest<{ updated: boolean }>('/auth/reset-password', {
      method: 'POST',
      body: payload,
    });
  },

  requestPasswordUpdateCode() {
    return apiRequest<RequestCodeResponse>('/auth/password/request-code', {
      method: 'POST',
    });
  },

  updatePasswordWithCode(payload: { code: string; newPassword: string }) {
    return apiRequest<{ updated: boolean }>('/auth/password/update', {
      method: 'POST',
      body: payload,
    });
  },

  me() {
    return apiRequest<PublicUser>('/auth/me');
  },
};
