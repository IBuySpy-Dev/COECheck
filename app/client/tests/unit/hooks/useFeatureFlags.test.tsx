import { renderHook, act } from '@testing-library/react';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { type ReactNode } from 'react';

const mockGetFlags = vi.fn();

vi.mock('../../../src/api/feature-flags', () => ({
  featureFlagApi: {
    getFlags: (...args: unknown[]) => mockGetFlags(...args),
    getAdminFlags: vi.fn(),
    updateFlag: vi.fn(),
  },
}));

import { FeatureFlagProvider, useFeatureFlagContext } from '../../../src/contexts/FeatureFlagContext';

const MOCK_FLAGS = [
  { name: 'user-management', enabled: true, status: 'experimental', label: 'User Management', degradeMode: 'hard-block' },
  { name: 'authoring-toolkit', enabled: true, status: 'preview', label: 'Authoring Toolkit', degradeMode: 'hide' },
  { name: 'excel-import', enabled: false, status: 'hidden', label: 'Excel/CSV Import', degradeMode: 'hide' },
  { name: 'system-config', enabled: true, status: 'ga', label: 'System Configuration', degradeMode: 'hide' },
];

function wrapper({ children }: { children: ReactNode }) {
  return <FeatureFlagProvider>{children}</FeatureFlagProvider>;
}

describe('useFeatureFlags', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockGetFlags.mockResolvedValue(MOCK_FLAGS);
  });

  it('returns flags after loading', async () => {
    const { result } = renderHook(() => useFeatureFlagContext(), { wrapper });

    expect(result.current.loading).toBe(true);

    await act(async () => {
      await new Promise(resolve => setTimeout(resolve, 0));
    });

    expect(result.current.loading).toBe(false);
    expect(result.current.flags).toHaveLength(4);
  });

  it('isEnabled returns true for enabled flags', async () => {
    const { result } = renderHook(() => useFeatureFlagContext(), { wrapper });

    await act(async () => {
      await new Promise(resolve => setTimeout(resolve, 0));
    });

    expect(result.current.isEnabled('user-management')).toBe(true);
    expect(result.current.isEnabled('authoring-toolkit')).toBe(true);
    expect(result.current.isEnabled('system-config')).toBe(true);
  });

  it('isEnabled returns false for disabled flags', async () => {
    const { result } = renderHook(() => useFeatureFlagContext(), { wrapper });

    await act(async () => {
      await new Promise(resolve => setTimeout(resolve, 0));
    });

    expect(result.current.isEnabled('excel-import')).toBe(false);
  });

  it('isEnabled defaults to false for unknown flags (fail closed)', async () => {
    const { result } = renderHook(() => useFeatureFlagContext(), { wrapper });

    await act(async () => {
      await new Promise(resolve => setTimeout(resolve, 0));
    });

    expect(result.current.isEnabled('unknown-flag')).toBe(false);
  });

  it('getStatus returns correct status', async () => {
    const { result } = renderHook(() => useFeatureFlagContext(), { wrapper });

    await act(async () => {
      await new Promise(resolve => setTimeout(resolve, 0));
    });

    expect(result.current.getStatus('user-management')).toBe('experimental');
    expect(result.current.getStatus('authoring-toolkit')).toBe('preview');
    expect(result.current.getStatus('system-config')).toBe('ga');
  });

  it('getStatus defaults to hidden for unknown flags', async () => {
    const { result } = renderHook(() => useFeatureFlagContext(), { wrapper });

    await act(async () => {
      await new Promise(resolve => setTimeout(resolve, 0));
    });

    expect(result.current.getStatus('unknown-flag')).toBe('hidden');
  });

  it('getDegradeMode returns catalog mode', async () => {
    const { result } = renderHook(() => useFeatureFlagContext(), { wrapper });

    await act(async () => {
      await new Promise(resolve => setTimeout(resolve, 0));
    });

    expect(result.current.getDegradeMode('user-management')).toBe('hard-block');
    expect(result.current.getDegradeMode('unknown-flag')).toBe('hide');
  });

  it('handles API failure with fail-closed defaults', async () => {
    mockGetFlags.mockRejectedValue(new Error('Network error'));

    const { result } = renderHook(() => useFeatureFlagContext(), { wrapper });

    await act(async () => {
      await new Promise(resolve => setTimeout(resolve, 0));
    });

    expect(result.current.loading).toBe(false);
    expect(result.current.flags).toHaveLength(0);
    expect(result.current.isEnabled('any-flag')).toBe(false);
  });
});
