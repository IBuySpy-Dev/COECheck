import { describe, it, expect, vi, beforeEach } from 'vitest';
import apiClient, { setTokenGetter } from '../../../src/api/client';

// Mock axios
vi.mock('axios', () => {
  const instance = {
    get: vi.fn(),
    post: vi.fn(),
    put: vi.fn(),
    delete: vi.fn(),
    interceptors: {
      request: { use: vi.fn() },
      response: { use: vi.fn() },
    },
  };
  return {
    default: {
      create: vi.fn(() => instance),
    },
  };
});

describe('API Client', () => {
  it('exports apiClient', () => {
    expect(apiClient).toBeDefined();
  });

  it('exports setTokenGetter function', () => {
    expect(typeof setTokenGetter).toBe('function');
  });

  it('setTokenGetter accepts a function', () => {
    const getter = async () => 'test-token';
    expect(() => setTokenGetter(getter)).not.toThrow();
  });
});
