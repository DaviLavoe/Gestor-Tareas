import { create } from 'zustand';
import { getStoredToken, setStoredToken } from '../../../shared/api/httpClient';
import { disconnectSocket } from '../../../shared/api/socketClient';
import { authService } from '../services/auth.service';
import type { PublicUser } from '../types/auth.types';

interface AuthState {
  user: PublicUser | null;
  token: string | null;
  initialized: boolean;
  setSession: (token: string, user: PublicUser) => void;
  clearSession: () => void;
  hydrate: () => Promise<void>;
}

export const useAuthStore = create<AuthState>((set) => ({
  user: null,
  token: getStoredToken(),
  initialized: false,

  setSession: (token, user) => {
    setStoredToken(token);
    set({ token, user, initialized: true });
  },

  clearSession: () => {
    setStoredToken(null);
    disconnectSocket();
    set({ token: null, user: null, initialized: true });
  },

  hydrate: async () => {
    const token = getStoredToken();
    if (!token) {
      set({ initialized: true, user: null, token: null });
      return;
    }
    try {
      const user = await authService.me();
      set({ user, token, initialized: true });
    } catch {
      setStoredToken(null);
      set({ user: null, token: null, initialized: true });
    }
  },
}));
