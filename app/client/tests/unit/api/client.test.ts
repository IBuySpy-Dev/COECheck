import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import apiClient, { setTokenGetter, ApiError } from '../../../src/api/client';

describe('API Client (fetch)', () => {
  const originalFetch = globalThis.fetch;

  beforeEach(() => {
    globalThis.fetch = vi.fn();
    setTokenGetter(async () => null);
  });

  afterEach(() => {
    globalThis.fetch = originalFetch;
    vi.restoreAllMocks();
  });

  it('exports apiClient methods', () => {
    expect(apiClient.get).toBeTypeOf('function');
    expect(apiClient.post).toBeTypeOf('function');
    expect(apiClient.put).toBeTypeOf('function');
    expect(apiClient.delete).toBeTypeOf('function');
  });

  it('setTokenGetter accepts a function', () => {
    expect(() => setTokenGetter(async () => 'test-token')).not.toThrow();
  });

  it('GET returns data payload', async () => {
    vi.mocked(globalThis.fetch).mockResolvedValue(
      new Response(JSON.stringify({ ok: true }), { status: 200 }),
    );
    const res = await apiClient.get<{ ok: boolean }>('assessments');
    expect(res.data).toEqual({ ok: true });
    expect(res.status).toBe(200);
  });

  it('attaches Bearer token when getter returns one', async () => {
    setTokenGetter(async () => 'tok-123');
    vi.mocked(globalThis.fetch).mockResolvedValue(new Response('{}', { status: 200 }));
    await apiClient.get('assessments');
    const init = vi.mocked(globalThis.fetch).mock.calls[0][1] as RequestInit;
    const headers = init.headers as Record<string, string>;
    expect(headers.Authorization).toBe('Bearer tok-123');
  });

  it('skips auth header for environment endpoint', async () => {
    setTokenGetter(async () => 'tok-123');
    vi.mocked(globalThis.fetch).mockResolvedValue(new Response('{}', { status: 200 }));
    await apiClient.get('/environment');
    const init = vi.mocked(globalThis.fetch).mock.calls[0][1] as RequestInit;
    const headers = init.headers as Record<string, string>;
    expect(headers.Authorization).toBeUndefined();
  });

  it('throws ApiError with status on non-OK response', async () => {
    vi.mocked(globalThis.fetch).mockResolvedValue(
      new Response(JSON.stringify({ error: 'nope' }), { status: 403 }),
    );
    await expect(apiClient.get('admin')).rejects.toMatchObject({
      name: 'ApiError',
      status: 403,
    });
  });
});
