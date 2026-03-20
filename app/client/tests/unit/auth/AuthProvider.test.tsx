import { render, screen, waitFor } from '@testing-library/react';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { AuthProvider, useAuthContext } from '../../../src/auth/AuthProvider';

// Mock fetch for /api/environment
const mockEnvResponse = {
  aad_client_id: 'test-client-id',
  aad_tenant_id: 'test-tenant-id',
  appinsights_instrumentationkey: '',
  version: '1.0.0',
  api_url: '',
  env: 'development',
  timestamp: new Date().toISOString(),
  msal_ready: false,
  auth_method: 'mock',
};

beforeEach(() => {
  vi.restoreAllMocks();
  global.fetch = vi.fn().mockResolvedValue({
    json: () => Promise.resolve(mockEnvResponse),
  });
});

function TestConsumer() {
  const auth = useAuthContext();
  return (
    <div>
      <span data-testid="initialized">{String(auth.isInitialized)}</span>
      <span data-testid="authenticated">{String(auth.isAuthenticated)}</span>
      <span data-testid="development">{String(auth.isDevelopment)}</span>
      <span data-testid="username">{auth.userInfo?.profile.name || 'none'}</span>
    </div>
  );
}

describe('AuthProvider', () => {
  it('initializes in mock mode with development environment', async () => {
    render(
      <AuthProvider>
        <TestConsumer />
      </AuthProvider>
    );

    await waitFor(() => {
      expect(screen.getByTestId('initialized').textContent).toBe('true');
    });

    expect(screen.getByTestId('authenticated').textContent).toBe('true');
    expect(screen.getByTestId('development').textContent).toBe('true');
    expect(screen.getByTestId('username').textContent).toBe('Local Developer');
  });

  it('falls back to mock mode on fetch error', async () => {
    global.fetch = vi.fn().mockRejectedValue(new Error('Network error'));

    render(
      <AuthProvider>
        <TestConsumer />
      </AuthProvider>
    );

    await waitFor(() => {
      expect(screen.getByTestId('initialized').textContent).toBe('true');
    });

    expect(screen.getByTestId('development').textContent).toBe('true');
    expect(screen.getByTestId('authenticated').textContent).toBe('true');
  });

  it('throws error when useAuthContext is used outside provider', () => {
    const consoleSpy = vi.spyOn(console, 'error').mockImplementation(() => {});
    expect(() => render(<TestConsumer />)).toThrow('useAuthContext must be used within an AuthProvider');
    consoleSpy.mockRestore();
  });
});
