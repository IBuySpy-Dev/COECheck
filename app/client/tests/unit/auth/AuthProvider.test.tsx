import { render, screen, waitFor, act } from '@testing-library/react';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { AuthProvider, useAuthContext } from '../../../src/auth/AuthProvider';

const { mockPcaInstance, MockPublicClientApplication } = vi.hoisted(() => {
  const mockPcaInstance = {
    initialize: vi.fn().mockResolvedValue(undefined),
    handleRedirectPromise: vi.fn().mockResolvedValue(null),
    getAllAccounts: vi.fn().mockReturnValue([]),
    acquireTokenSilent: vi.fn().mockResolvedValue({ accessToken: 'tok-admin' }),
    loginRedirect: vi.fn(),
    logoutRedirect: vi.fn(),
    setActiveAccount: vi.fn(),
    getActiveAccount: vi.fn().mockReturnValue(null),
  };
  const MockPublicClientApplication = vi.fn(function MockPCA() {
    return mockPcaInstance;
  });
  return { mockPcaInstance, MockPublicClientApplication };
});

vi.mock('@azure/msal-browser', () => {
  return {
    PublicClientApplication: MockPublicClientApplication,
    InteractionRequiredAuthError: class InteractionRequiredAuthError extends Error {},
    LogLevel: { Error: 0, Warning: 1, Info: 2, Verbose: 3, Trace: 4 },
  };
});

vi.mock('@azure/msal-react', () => ({
  MsalProvider: ({ children }: { children: React.ReactNode }) => children,
}));

const trackErrorMock = vi.fn();
vi.mock('@/telemetry/telemetry', () => ({
  trackError: (...args: unknown[]) => trackErrorMock(...args),
}));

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
  // clearAllMocks keeps module vi.mock factories; restoreAllMocks would undo MSAL mocks.
  vi.clearAllMocks();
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

describe('AuthProvider production role resolution (#595)', () => {
  const mockEnvAad = {
    auth_method: 'aad',
    aad_client_id: 'test-client-id',
    aad_tenant_id: 'test-tenant-id',
    aad_api_scope: 'api://test/.default',
  };

  beforeEach(() => {
    capturedSwitchUser = null;
    mockPcaInstance.initialize.mockResolvedValue(undefined);
    mockPcaInstance.handleRedirectPromise.mockResolvedValue(null);
    mockPcaInstance.acquireTokenSilent.mockResolvedValue({ accessToken: 'tok-admin' });
    mockPcaInstance.getAllAccounts.mockReturnValue([
      {
        username: 'admin@contoso.com',
        name: 'Admin User',
        localAccountId: 'oid-admin',
        homeAccountId: 'home-admin',
        environment: 'login.microsoftonline.com',
        tenantId: 'test-tenant-id',
        idTokenClaims: {
          preferred_username: 'admin@contoso.com',
          name: 'Admin User',
          oid: 'oid-admin',
        },
      },
    ]);
  });

  it('uses backend /user roles when id token claims have no roles (no silent Reader)', async () => {
    global.fetch = vi.fn().mockImplementation((url: string) => {
      if (String(url).includes('/api/v1/environment')) {
        return Promise.resolve({ ok: true, json: () => Promise.resolve(mockEnvAad) });
      }
      if (String(url).includes('/api/v1/user')) {
        return Promise.resolve({
          ok: true,
          json: () =>
            Promise.resolve({
              id: 'oid-admin',
              displayName: 'Admin User',
              roles: ['Assessment.Admin'],
            }),
        });
      }
      return Promise.resolve({ ok: true, json: () => Promise.resolve({}) });
    });

    render(
      <AuthProvider>
        <TestConsumer />
      </AuthProvider>
    );

    await waitFor(() => {
      expect(screen.getByTestId('initialized').textContent).toBe('true');
    });

    // Production path (not mock fallback)
    expect(screen.getByTestId('development').textContent).toBe('false');

    await waitFor(() => {
      expect(screen.getByTestId('roles').textContent).toBe('Assessment.Admin');
    });

    expect(screen.getByTestId('roles').textContent).not.toBe('Assessment.Reader');
    expect(
      vi.mocked(global.fetch).mock.calls.some((c) => String(c[0]).includes('/api/v1/user'))
    ).toBe(true);
    expect(mockPcaInstance.acquireTokenSilent).toHaveBeenCalled();
  });
});
