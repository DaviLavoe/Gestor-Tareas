export interface PublicUser {
  id: string;
  name: string;
  email: string;
  avatarColor: string;
  avatarUrl?: string | null;
  createdAt: string;
}

export interface AuthResponse {
  token: string;
  user: PublicUser;
}

export interface AuthProvidersResponse {
  googleEnabled: boolean;
  googleClientId: string | null;
}

export interface RequestCodeResponse {
  sent: boolean;
  email: string;
  expiresInMinutes: number;
  devCode?: string;
}

export interface LoginPayload {
  email: string;
  password: string;
}

export interface RegisterPayload {
  name: string;
  email: string;
  password: string;
}
