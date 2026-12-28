import { ApiClientError, type ApiErrorResponse, type ApiSuccessResponse } from '../types/api.types';

const API_BASE = (import.meta.env.VITE_API_URL ?? '/api').replace(/\/+$/, '');
const TOKEN_KEY = 'kinetik_auth_token';

export function getStoredToken(): string | null {
  return localStorage.getItem(TOKEN_KEY);
}

export function setStoredToken(token: string | null): void {
  if (token) {
    localStorage.setItem(TOKEN_KEY, token);
  } else {
    localStorage.removeItem(TOKEN_KEY);
  }
}

interface RequestOptions extends Omit<RequestInit, 'body'> {
  body?: unknown;
  query?: Record<string, string | undefined>;
}

export async function apiRequest<T>(path: string, options: RequestOptions = {}): Promise<T> {
  const { body, query, headers, ...rest } = options;
  const url = new URL(`${API_BASE}${path}`, window.location.origin);

  if (query) {
    for (const [key, value] of Object.entries(query)) {
      if (value !== undefined && value !== '') {
        url.searchParams.set(key, value);
      }
    }
  }

  const token = getStoredToken();
  const response = await fetch(url.toString(), {
    ...rest,
    headers: {
      'Content-Type': 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...headers,
    },
    ...(body !== undefined ? { body: JSON.stringify(body) } : {}),
  });

  const payload = (await response.json().catch(() => null)) as
    | ApiSuccessResponse<T>
    | ApiErrorResponse
    | null;

  if (!response.ok || !payload || !payload.success) {
    const err = payload && !payload.success ? payload.error : null;
    throw new ApiClientError(
      response.status,
      err?.code ?? 'NETWORK_ERROR',
      err?.message ?? 'Error al comunicarse con el servidor',
      err?.details
    );
  }

  return payload.data;
}
