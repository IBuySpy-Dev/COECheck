import { renderHook } from '@testing-library/react';
import { describe, it, expect, vi, beforeEach } from 'vitest';

// Mock the auth context
const mockAuthContext = {
  isAuthenticated: true,
  isInitialized: true,
  isDevelopment: true,
  userInfo: {
    profile: { name: 'Test', email: 'test@test.com', upn: 'test@test.com' },
    roles: ['Assessment.Admin'] as const,
  },
  environmentConfig: null,
  login: vi.fn(),
  logout: vi.fn(),
  getAccessToken: vi.fn(),
};

vi.mock('../../../src/auth/AuthProvider', () => ({
  useAuthContext: () => mockAuthContext,
}));

import { useRbac } from '../../../src/hooks/useRbac';

describe('useRbac', () => {
  it('returns admin permissions for admin role', () => {
    const { result } = renderHook(() => useRbac());
    expect(result.current.canManageUsers).toBe(true);
    expect(result.current.canDeleteAssessment).toBe(true);
    expect(result.current.canCreateAssessment).toBe(true);
    expect(result.current.privilegeLevel).toBe('admin');
  });

  it('returns initialized true when auth is ready', () => {
    const { result } = renderHook(() => useRbac());
    expect(result.current.isInitialized).toBe(true);
  });
});
