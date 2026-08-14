import { createContext, useContext, useState, useEffect, useCallback, type ReactNode } from 'react';
import { PublicClientApplication, InteractionRequiredAuthError } from '@azure/msal-browser';
import { MsalProvider } from '@azure/msal-react';
import { createMsalConfig, getLoginRequest, getTokenRequest } from './msalConfig';
import { API_BASE } from '@/config/api';
import { setTokenGetter } from '@/api/client';
import { trackError } from '@/telemetry/telemetry';
import type { EnvironmentConfig, UserInfo, AppRole } from '@/types/user';

interface AuthContextType {
  isAuthenticated: boolean;
  isInitialized: boolean;
  isDevelopment: boolean;
  userInfo: UserInfo | null;
  environmentConfig: EnvironmentConfig | null;
  login: () => Promise<void>;
  logout: () => Promise<void>;
  getAccessToken: () => Promise<string | null>;
  switchUser: (userKey: string) => Promise<void>;
}

const AuthContext = createContext<AuthContextType | null>(null);

// Mock user for development
const MOCK_USER: UserInfo = {
  profile: {
    name: 'Local Developer',
    email: 'dev.user@example.com',
    upn: 'dev.user@example.com',
  },
  roles: ['Assessment.Admin'] as AppRole[],
};

export function AuthProvider({ children }: { children: ReactNode }) {
  const [msalInstance, setMsalInstance] = useState<PublicClientApplication | null>(null);
  const [envConfig, setEnvConfig] = useState<EnvironmentConfig | null>(null);
  const [userInfo, setUserInfo] = useState<UserInfo | null>(null);
  const [isInitialized, setIsInitialized] = useState(false);
  const [isDevelopment, setIsDevelopment] = useState(false);

  // Initialize: fetch environment config
  useEffect(() => {
    let cancelled = false;

    async function init() {
      try {
        const res = await fetch(`${API_BASE}/environment`);
        const config: EnvironmentConfig = await res.json();
        if (cancelled) return;

        setEnvConfig(config);

        if (config.auth_method === 'mock') {
          // Development mode — use mock user
          setIsDevelopment(true);
          setUserInfo(MOCK_USER);
          setIsInitialized(true);
        } else {
          // Production mode — initialize MSAL
          setIsDevelopment(false);
          const msalConfig = createMsalConfig(config);
          const instance = new PublicClientApplication(msalConfig);
          await instance.initialize();

          // Handle redirect response
          const redirectResponse = await instance.handleRedirectPromise();
          if (redirectResponse?.account) {
            instance.setActiveAccount(redirectResponse.account);
          }

          const accounts = instance.getAllAccounts();
          const firstAccount = accounts[0];
          if (firstAccount) {
            instance.setActiveAccount(firstAccount);

            // #595: prefer id-token roles; if absent, backend /user is authoritative.
            // Never invent Assessment.Reader before consulting the API.
            const claimRoles = (firstAccount.idTokenClaims?.roles as AppRole[] | undefined) || [];
            let roles: AppRole[] = Array.isArray(claimRoles) ? claimRoles.filter(Boolean) : [];

            if (roles.length === 0) {
              try {
                const tokenRequest = getTokenRequest(config.aad_client_id);
                const tokenResponse = await instance.acquireTokenSilent({
                  ...tokenRequest,
                  account: firstAccount,
                });
                const userRes = await fetch(`${API_BASE}/user`, {
                  headers: { Authorization: `Bearer ${tokenResponse.accessToken}` },
                });
                if (userRes.ok) {
                  const body = await userRes.json();
                  if (Array.isArray(body.roles) && body.roles.length > 0) {
                    roles = body.roles as AppRole[];
                  }
                }
              } catch (roleErr) {
                trackError(
                  roleErr instanceof Error ? roleErr : new Error(String(roleErr)),
                  { context: 'auth-resolve-roles' }
                );
              }
            }

            setUserInfo({
              profile: {
                name: firstAccount.name || firstAccount.username,
                email: firstAccount.username,
                upn: firstAccount.username,
              },
              roles,
            });
          }

          setMsalInstance(instance);
          setIsInitialized(true);
        }
      } catch (error) {
        trackError(error instanceof Error ? error : new Error(String(error)), { context: 'auth-init' });
        // Fallback to mock mode
        if (!cancelled) {
          setIsDevelopment(true);
          setUserInfo(MOCK_USER);
          setIsInitialized(true);
        }
      }
    }

    init();
    return () => { cancelled = true; };
  }, []);

  const login = useCallback(async () => {
    if (isDevelopment) {
      setUserInfo(MOCK_USER);
      return;
    }
    if (msalInstance && envConfig) {
      try {
        const loginRequest = getLoginRequest(envConfig.aad_client_id);
        await msalInstance.loginRedirect(loginRequest);
      } catch (error) {
        trackError(error instanceof Error ? error : new Error(String(error)), { context: 'login' });
      }
    }
  }, [isDevelopment, msalInstance, envConfig]);

  const logout = useCallback(async () => {
    if (isDevelopment) {
      setUserInfo(null);
      return;
    }
    if (msalInstance) {
      await msalInstance.logoutRedirect({ postLogoutRedirectUri: window.location.origin });
    }
  }, [isDevelopment, msalInstance]);

  const getAccessToken = useCallback(async (): Promise<string | null> => {
    if (isDevelopment) return 'mock-token-development';
    if (!msalInstance || !envConfig) return null;

    try {
      const tokenRequest = getTokenRequest(envConfig.aad_client_id);
      const account = msalInstance.getActiveAccount();
      if (!account) return null;

      const response = await msalInstance.acquireTokenSilent({
        ...tokenRequest,
        account,
      });
      return response.accessToken;
    } catch (error) {
      if (error instanceof InteractionRequiredAuthError) {
        try {
          const tokenRequest = getTokenRequest(envConfig.aad_client_id);
          await msalInstance.acquireTokenRedirect(tokenRequest);
        } catch (redirectError) {
          trackError(redirectError instanceof Error ? redirectError : new Error(String(redirectError)), { context: 'token-redirect' });
        }
      } else {
        // Unexpected failure (e.g. CSP-blocked iframe, network error) -- track for diagnostics
        trackError(error instanceof Error ? error : new Error(String(error)), { context: 'token-silent' });
      }
      return null;
    }
  }, [isDevelopment, msalInstance, envConfig]);

  const switchUser = useCallback(async (userKey: string) => {
    if (!isDevelopment) return;
    try {
      const res = await fetch(`${API_BASE}/dev/switch-user`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ userType: userKey }),
      });
      const data = await res.json();
      const u = data.userInfo || data.user;
      if (u) {
        const rawRoles: string[] = Array.isArray(u.roles) ? u.roles : [String(u.roles || 'Assessment.Reader')];
        const roles = rawRoles.map(r => {
          if (r === 'Assessment.Admin' || r === 'Assessment.Contributor' || r === 'Assessment.Reader') return r as AppRole;
          return 'Assessment.Reader' as AppRole;
        });
        setUserInfo({
          profile: {
            name: u.displayName || u.name || userKey,
            email: u.email || `${userKey}.user@example.com`,
            upn: u.upn || u.email || `${userKey}.user@example.com`,
          },
          roles,
        });
      }
    } catch (error) {
      trackError(error instanceof Error ? error : new Error(String(error)), { context: 'switch-user' });
    }
  }, [isDevelopment]);

  // Wire API client interceptor so protected calls send the MSAL access token (#579).
  useEffect(() => {
    setTokenGetter(getAccessToken);
    return () => {
      setTokenGetter(async () => null);
    };
  }, [getAccessToken]);

  const contextValue: AuthContextType = {
    isAuthenticated: !!userInfo,
    isInitialized,
    isDevelopment,
    userInfo,
    environmentConfig: envConfig,
    login,
    logout,
    getAccessToken,
    switchUser,
  };

  const content = (
    <AuthContext.Provider value={contextValue}>
      {children}
    </AuthContext.Provider>
  );

  // Wrap with MsalProvider only in production mode
  if (msalInstance) {
    return <MsalProvider instance={msalInstance}>{content}</MsalProvider>;
  }

  return content;
}

export function useAuthContext() {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuthContext must be used within an AuthProvider');
  }
  return context;
}
