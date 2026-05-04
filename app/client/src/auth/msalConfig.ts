import { Configuration, LogLevel } from '@azure/msal-browser';
import type { EnvironmentConfig } from '@/types/user';
import { trackError } from '@/telemetry/telemetry';

export function createMsalConfig(envConfig: EnvironmentConfig): Configuration {
  // Ensure trailing slash for redirect URIs to match Entra SPA configuration
  const redirectUri = window.location.origin.endsWith('/') ? window.location.origin : `${window.location.origin}/`;
  
  return {
    auth: {
      clientId: envConfig.aad_client_id,
      authority: `https://login.microsoftonline.com/${envConfig.aad_tenant_id}`,
      redirectUri,
      postLogoutRedirectUri: redirectUri,
    },
    cache: {
      cacheLocation: 'localStorage',
    },
    system: {
      loggerOptions: {
        loggerCallback: (level, message) => {
          if (level === LogLevel.Error) trackError(new Error(message), { context: 'msal', level: 'error' });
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
