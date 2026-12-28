import { apiRequest } from '../../../shared/api/httpClient';
import type { AuthResponse, LoginPayload, PublicUser, RegisterPayload } from '../types/auth.types';

export const authService = {
  register(payload: RegisterPayload) {
    return apiRequest<AuthResponse>('/auth/register', { method: 'POST', body: payload });
  },

  login(payload: LoginPayload) {
    return apiRequest<AuthResponse>('/auth/login', { method: 'POST', body: payload });
  },

  me() {
    return apiRequest<PublicUser>('/auth/me');
  },
};
