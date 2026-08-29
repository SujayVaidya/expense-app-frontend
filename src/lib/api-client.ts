import { env } from './env';
import { supabase } from './supabase';
import { ApiError, type ApiErrorCode } from './api-error';

interface ApiSuccessEnvelope<T> {
  data: T;
}

interface ApiErrorEnvelope {
  error: { code: ApiErrorCode; message: string; details?: unknown };
}

async function getAuthHeader(): Promise<Record<string, string>> {
  const { data } = await supabase.auth.getSession();
  const token = data.session?.access_token;
  return token ? { Authorization: `Bearer ${token}` } : {};
}

interface RequestOptions {
  method?: 'GET' | 'POST' | 'PATCH' | 'DELETE';
  body?: unknown;
  query?: Record<string, string | number | boolean | undefined>;
  signal?: AbortSignal;
}

function buildUrl(path: string, query?: RequestOptions['query']): string {
  const url = new URL(`${env.VITE_API_URL}${path}`);
  if (query) {
    for (const [key, value] of Object.entries(query)) {
      if (value !== undefined) url.searchParams.set(key, String(value));
    }
  }
  return url.toString();
}

/**
 * The single point every network call to the API goes through — centralizes
 * base URL, auth token injection, JSON parsing, and error translation.
 * Components/hooks never call fetch/axios directly (server state itself is
 * owned by TanStack Query, which wraps this client).
 */
export async function apiRequest<T>(path: string, options: RequestOptions = {}): Promise<T> {
  const authHeader = await getAuthHeader();

  let response: Response;
  try {
    response = await fetch(buildUrl(path, options.query), {
      method: options.method ?? 'GET',
      headers: {
        'Content-Type': 'application/json',
        ...authHeader,
      },
      body: options.body !== undefined ? JSON.stringify(options.body) : undefined,
      signal: options.signal,
    });
  } catch {
    throw new ApiError('NETWORK_ERROR', 0, 'Network request failed');
  }

  if (response.status === 204) {
    return undefined as T;
  }

  const payload = (await response.json().catch(() => null)) as
    ApiSuccessEnvelope<T> | ApiErrorEnvelope | null;

  if (!response.ok || !payload || 'error' in payload) {
    const errorPayload = payload && 'error' in payload ? payload.error : undefined;
    throw new ApiError(
      errorPayload?.code ?? 'INTERNAL_ERROR',
      response.status,
      errorPayload?.message ?? 'Request failed',
      errorPayload?.details,
    );
  }

  return payload.data;
}
