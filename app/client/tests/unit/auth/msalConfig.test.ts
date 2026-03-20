import { describe, it, expect } from 'vitest';
import { createMsalConfig, getLoginRequest, getTokenRequest } from '../../../src/auth/msalConfig';

describe('msalConfig', () => {
  const envConfig = {
    aad_client_id: 'test-client-id',
    aad_tenant_id: 'test-tenant-id',
    appinsights_instrumentationkey: '',
    version: '1.0.0',
    api_url: '',
    env: 'development' as const,
    timestamp: '',
    msal_ready: true,
    auth_method: 'azure_ad' as const,
  };

  it('creates valid MSAL configuration', () => {
    const config = createMsalConfig(envConfig);
    expect(config.auth.clientId).toBe('test-client-id');
    expect(config.auth.authority).toBe('https://login.microsoftonline.com/test-tenant-id');
    expect(config.auth.redirectUri).toBeDefined();
    expect(config.cache?.cacheLocation).toBe('localStorage');
  });

  it('creates login request with correct scope', () => {
    const request = getLoginRequest('my-client-id');
    expect(request.scopes).toContain('api://my-client-id/access_as_user');
  });

  it('creates token request with correct scope', () => {
    const request = getTokenRequest('my-client-id');
    expect(request.scopes).toContain('api://my-client-id/access_as_user');
  });
});
