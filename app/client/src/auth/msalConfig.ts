import { Configuration, LogLevel } from '@azure/msal-browser';
import type { EnvironmentConfig } from '@/types/user';

export function createMsalConfig(envConfig: EnvironmentConfig): Configuration {
  return {
    auth: {
      clientId: envConfig.aad_client_id,
      authority: `https://login.microsoftonline.com/${envConfig.aad_tenant_id}`,
      redirectUri: window.location.origin,
      postLogoutRedirectUri: window.location.origin,
      navigateToLoginRequestUrl: true,
    },
    cache: {
      cacheLocation: 'localStorage',
      storeAuthStateInCookie: false,
    },
    system: {
      loggerOptions: {
        loggerCallback: (level, message) => {
          if (level === LogLevel.Error) console.error('[MSAL]', message);
          if (level === LogLevel.Warning) console.warn('[MSAL]', message);
        },
        logLevel: LogLevel.Warning,
      },
    },
  };
}

export function getLoginRequest(clientId: string) {
  return {
    scopes: [`api://${clientId}/access_as_user`],
  };
}

export function getTokenRequest(clientId: string) {
  return {
    scopes: [`api://${clientId}/access_as_user`],
  };
}
