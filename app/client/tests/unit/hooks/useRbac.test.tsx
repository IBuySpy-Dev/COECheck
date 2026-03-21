import { renderHook } from '@testing-library/react';
import { describe, it, expect, vi, beforeEach } from 'vitest';

// Mock the auth context — role is set per test via mockRoles
let mockRoles: string[] = ['Assessment.Admin'];

const mockAuthContext = {
  isAuthenticated: true,
  isInitialized: true,
  isDevelopment: true,
  userInfo: {
    profile: { name: 'Test', email: 'test@test.com', upn: 'test@test.com' },
    get roles() { return mockRoles; },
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
  beforeEach(() => {
    mockRoles = ['Assessment.Admin'];
  });

  it('returns admin permissions for admin role', () => {
    const { result } = renderHook(() => useRbac());
    expect(result.current.canManageUsers).toBe(true);
    expect(result.current.canDeleteAssessment).toBe(true);
    expect(result.current.canCreateAssessment).toBe(true);
    expect(result.current.canEditAssessment).toBe(true);
    expect(result.current.canExportData).toBe(true);
    expect(result.current.canViewAssessment).toBe(true);
    expect(result.current.privilegeLevel).toBe('admin');
  });

  it('returns initialized true when auth is ready', () => {
    const { result } = renderHook(() => useRbac());
    expect(result.current.isInitialized).toBe(true);
  });

  it('returns contributor permissions for contributor role', () => {
    mockRoles = ['Assessment.Contributor'];
    const { result } = renderHook(() => useRbac());
    expect(result.current.canCreateAssessment).toBe(true);
    expect(result.current.canEditAssessment).toBe(true);
    expect(result.current.canExportData).toBe(true);
    expect(result.current.canViewAssessment).toBe(true);
    expect(result.current.canDeleteAssessment).toBe(false);
    expect(result.current.canManageUsers).toBe(false);
    expect(result.current.privilegeLevel).toBe('contributor');
  });

  it('returns reader permissions — all actions false, only view true', () => {
    mockRoles = ['Assessment.Reader'];
    const { result } = renderHook(() => useRbac());
    expect(result.current.canViewAssessment).toBe(true);
    expect(result.current.canCreateAssessment).toBe(false);
    expect(result.current.canEditAssessment).toBe(false);
    expect(result.current.canDeleteAssessment).toBe(false);
    expect(result.current.canExportData).toBe(false);
    expect(result.current.canManageUsers).toBe(false);
    expect(result.current.privilegeLevel).toBe('reader');
  });

  it('defaults to reader when no roles assigned', () => {
    mockRoles = [];
    const { result } = renderHook(() => useRbac());
    expect(result.current.canCreateAssessment).toBe(false);
    expect(result.current.canManageUsers).toBe(false);
    expect(result.current.privilegeLevel).toBe('reader');
  });
});
