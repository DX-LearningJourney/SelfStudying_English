import { useAuthStore } from '../../stores/useAuthStore';
import { useThemeStore } from '../../stores/useThemeStore';
import type { User } from '../../types/entities';

export const API_BASE = (import.meta.env.VITE_API_URL as string | undefined) || '/api/v1';

export class ApiError extends Error {
  readonly status: number;
  readonly code: string;
  readonly details?: unknown;

  constructor(status: number, code: string, message: string, details?: unknown) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.code = code;
    this.details = details;
  }
}

interface Envelope<T> {
  data: T;
  meta?: Record<string, unknown>;
}

let refreshPromise: Promise<string | null> | null = null;

export async function refreshAccessToken(): Promise<string | null> {
  if (refreshPromise) return refreshPromise;
  refreshPromise = (async () => {
    try {
      const res = await fetch(`${API_BASE}/auth/refresh`, {
        method: 'POST',
        credentials: 'include',
        headers: { 'Content-Type': 'application/json' },
      });
      if (!res.ok) {
        useAuthStore.getState().clearSession();
        return null;
      }
      const json = (await res.json()) as Envelope<{ accessToken: string; user: User }>;
      useAuthStore.getState().setSession(json.data.accessToken, json.data.user);
      useThemeStore.getState().hydrateFromUserSettings(json.data.user.settings);
      return json.data.accessToken;
    } catch {
      useAuthStore.getState().clearSession();
      return null;
    } finally {
      refreshPromise = null;
    }
  })();
  return refreshPromise;
}

export async function apiFetch<T>(
  path: string,
  init: RequestInit & { skipAuthRetry?: boolean; rawEnvelope?: boolean } = {},
): Promise<T> {
  const { skipAuthRetry, rawEnvelope, ...fetchInit } = init;
  const token = useAuthStore.getState().accessToken;
  const headers = new Headers(fetchInit.headers);
  if (!headers.has('Content-Type') && fetchInit.body) {
    headers.set('Content-Type', 'application/json');
  }
  if (token) {
    headers.set('Authorization', `Bearer ${token}`);
  }

  let res = await fetch(`${API_BASE}${path}`, {
    ...fetchInit,
    headers,
    credentials: 'include',
  });

  if (res.status === 401 && !skipAuthRetry && !path.startsWith('/auth/')) {
    const newToken = await refreshAccessToken();
    if (newToken) {
      headers.set('Authorization', `Bearer ${newToken}`);
      res = await fetch(`${API_BASE}${path}`, {
        ...fetchInit,
        headers,
        credentials: 'include',
      });
    }
  }

  const text = await res.text();
  const parsed = text ? (JSON.parse(text) as Record<string, unknown>) : {};

  if (!res.ok) {
    const errObj = (parsed.error as { code?: string; message?: string; details?: unknown } | undefined) ?? {};
    throw new ApiError(
      res.status,
      errObj.code ?? 'HTTP_ERROR',
      errObj.message ?? `Yêu cầu thất bại (${res.status})`,
      errObj.details,
    );
  }

  if (rawEnvelope) return parsed as unknown as T;
  return (parsed.data as T) ?? (parsed as unknown as T);
}
