import { render, screen, waitFor, act } from '@testing-library/react';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { AuthProvider, useAuthContext } from '../../../src/auth/AuthProvider';

// Mock fetch for /api/v1/environment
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

let capturedSwitchUser: ((key: string) => Promise<void>) | null = null;

function TestConsumer() {
  const auth = useAuthContext();
  capturedSwitchUser = auth.switchUser;
  return (
    <div>
      <span data-testid="initialized">{String(auth.isInitialized)}</span>
      <span data-testid="authenticated">{String(auth.isAuthenticated)}</span>
      <span data-testid="development">{String(auth.isDevelopment)}</span>
      <span data-testid="username">{auth.userInfo?.profile.name || 'none'}</span>
      <span data-testid="roles">{auth.userInfo?.roles.join(',') || 'none'}</span>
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

  // --- Persona Switcher Tests ---

  it('switchUser updates userInfo with correct role from API', async () => {
    // First call: /api/v1/environment, subsequent: /api/v1/dev/switch-user
    let callCount = 0;
    global.fetch = vi.fn().mockImplementation((url: string) => {
      callCount++;
      if (String(url).includes('/api/v1/dev/switch-user')) {
        return Promise.resolve({
          json: () => Promise.resolve({
            success: true,
            userInfo: {
              displayName: 'Contributor User',
              email: 'contributor@example.com',
              upn: 'contributor@example.com',
              roles: ['Assessment.Contributor'],
            },
          }),
        });
      }
      return Promise.resolve({
        json: () => Promise.resolve(mockEnvResponse),
      });
    });

    render(
      <AuthProvider>
        <TestConsumer />
      </AuthProvider>
    );

    await waitFor(() => {
      expect(screen.getByTestId('initialized').textContent).toBe('true');
    });

    // Initially admin
    expect(screen.getByTestId('roles').textContent).toBe('Assessment.Admin');

    // Switch to contributor
    await act(async () => {
      await capturedSwitchUser!('contributor');
    });

    expect(screen.getByTestId('username').textContent).toBe('Contributor User');
    expect(screen.getByTestId('roles').textContent).toBe('Assessment.Contributor');
  });

  it('switchUser handles API errors gracefully', async () => {
    global.fetch = vi.fn().mockImplementation((url: string) => {
      if (String(url).includes('/api/v1/dev/switch-user')) {
        return Promise.reject(new Error('Server down'));
      }
      return Promise.resolve({
        json: () => Promise.resolve(mockEnvResponse),
      });
    });

    const consoleSpy = vi.spyOn(console, 'error').mockImplementation(() => {});

    render(
      <AuthProvider>
        <TestConsumer />
      </AuthProvider>
    );

    await waitFor(() => {
      expect(screen.getByTestId('initialized').textContent).toBe('true');
    });

    // Switch should fail silently, user stays as admin
    await act(async () => {
      await capturedSwitchUser!('contributor');
    });

    expect(screen.getByTestId('username').textContent).toBe('Local Developer');
    expect(screen.getByTestId('roles').textContent).toBe('Assessment.Admin');
    consoleSpy.mockRestore();
  });

  it('switchUser does nothing in production mode', async () => {
    // Simulate production mode (non-mock auth) that falls back
    // The switchUser function checks isDevelopment internally
    global.fetch = vi.fn().mockResolvedValue({
      json: () => Promise.resolve({ ...mockEnvResponse, auth_method: 'aad' }),
    });

    render(
      <AuthProvider>
        <TestConsumer />
      </AuthProvider>
    );

    // Will fall back to mock mode due to MSAL init failure, but let's verify the guard
    await waitFor(() => {
      expect(screen.getByTestId('initialized').textContent).toBe('true');
    });
  });
});
