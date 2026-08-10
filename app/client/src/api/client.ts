import { API_BASE } from '@/config/api';

export interface RequestConfig {
  params?: Record<string, string | number | boolean | undefined | null>;
  headers?: Record<string, string>;
  /** axios-compatible: json (default), text, or blob */
  responseType?: 'json' | 'text' | 'blob';
}

export interface ApiResponse<T = any> {
  data: T;
  status: number;
}

export class ApiError extends Error {
  status: number;
  response: { status: number; data: unknown };

  constructor(status: number, data: unknown, message?: string) {
    super(message || `Request failed with status ${status}`);
    this.name = 'ApiError';
    this.status = status;
    this.response = { status, data };
  }
}

let tokenGetter: (() => Promise<string | null>) | null = null;

export function setTokenGetter(getter: () => Promise<string | null>) {
  tokenGetter = getter;
}

function buildUrl(path: string, params?: RequestConfig['params']): string {
  const base = path.startsWith('http') ? path : `${API_BASE.replace(/\/$/, '')}/${path.replace(/^\//, '')}`;
  if (!params) return base;
  const qs = new URLSearchParams();
  for (const [key, value] of Object.entries(params)) {
    if (value === undefined || value === null) continue;
    qs.set(key, String(value));
  }
  const query = qs.toString();
  return query ? `${base}?${query}` : base;
}

async function request<T = any>(
  method: string,
  path: string,
  body?: unknown,
  config: RequestConfig = {},
): Promise<ApiResponse<T>> {
  const headers: Record<string, string> = {
    ...config.headers,
  };

  if (config.responseType !== 'blob' && !headers['Content-Type']) {
    headers['Content-Type'] = 'application/json';
  }

  const skipAuth = path.includes('/environment');
  if (!skipAuth && tokenGetter) {
    const token = await tokenGetter();
    if (token) {
      headers.Authorization = `Bearer ${token}`;
    }
  }

  const response = await fetch(buildUrl(path, config.params), {
    method,
    headers,
    body: body === undefined ? undefined : JSON.stringify(body),
  });

  let data: unknown = null;
  if (config.responseType === 'blob') {
    data = await response.blob();
  } else {
    const text = await response.text();
    if (text) {
      if (config.responseType === 'text') {
        data = text;
      } else {
        try {
          data = JSON.parse(text);
        } catch {
          data = text;
        }
      }
    }
  }

  if (!response.ok) {
    if (response.status === 401) {
      console.warn('Unauthorized — token may be expired');
    }
    throw new ApiError(response.status, data);
  }

  return { data: data as T, status: response.status };
}

const apiClient = {
  get: <T = any>(path: string, config?: RequestConfig) =>
    request<T>('GET', path, undefined, config),
  post: <T = any>(path: string, body?: unknown, config?: RequestConfig) =>
    request<T>('POST', path, body, config),
  put: <T = any>(path: string, body?: unknown, config?: RequestConfig) =>
    request<T>('PUT', path, body, config),
  delete: <T = any>(path: string, config?: RequestConfig) =>
    request<T>('DELETE', path, undefined, config),
  patch: <T = any>(path: string, body?: unknown, config?: RequestConfig) =>
    request<T>('PATCH', path, body, config),
};

export default apiClient;
