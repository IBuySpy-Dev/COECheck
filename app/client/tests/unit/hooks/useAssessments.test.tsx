import { renderHook, act } from '@testing-library/react';
import { describe, it, expect, vi, beforeEach } from 'vitest';

const mockGetMy = vi.fn();
const mockGetAll = vi.fn();

vi.mock('../../../src/api/assessments', () => ({
  assessmentApi: {
    getMy: (...args: unknown[]) => mockGetMy(...args),
  },
  assessmentInstanceApi: {
    getAll: (...args: unknown[]) => mockGetAll(...args),
  },
}));

const mockAuthContext = {
  isAuthenticated: true,
  isInitialized: true,
  isDevelopment: true,
  userInfo: {
    profile: { name: 'Test User', email: 'test@example.com', upn: 'test@example.com' },
    roles: ['Assessment.Admin'],
  },
  environmentConfig: null,
  login: vi.fn(),
  logout: vi.fn(),
  getAccessToken: vi.fn(),
  switchUser: vi.fn(),
};

let currentAuth = { ...mockAuthContext };

vi.mock('../../../src/auth/AuthProvider', () => ({
  useAuthContext: () => currentAuth,
}));

import { useMyAssessments } from '../../../src/hooks/useAssessments';
import type { Assessment, AssessmentInstance } from '../../../src/types/assessment';

const MOCK_ASSESSMENTS: Assessment[] = [
  {
    id: 'a1',
    title: 'Cloud Assessment',
    category: 'cloud',
    status: 'in-progress',
    author: 'test@example.com',
    authorEmail: 'test@example.com',
    created: '2024-01-01T00:00:00Z',
    lastUpdated: '2024-01-02T00:00:00Z',
    sections: {},
  },
  {
    id: 'a2',
    title: 'Security Assessment',
    category: 'security',
    status: 'completed',
    author: 'test@example.com',
    authorEmail: 'test@example.com',
    created: '2024-01-03T00:00:00Z',
    lastUpdated: '2024-01-04T00:00:00Z',
    sections: {},
  },
];

const MOCK_INSTANCES: AssessmentInstance[] = [
  {
    id: 'i1',
    userId: 'test@example.com',
    userDisplayName: 'Test User',
    assessmentTypeId: 'type1',
    assessmentTypeKey: 'cloud',
    assessmentVersion: '1.0',
    groupId: null,
    groupName: null,
    status: 'in-progress',
    startedDate: '2024-01-01T00:00:00Z',
    lastSavedDate: '2024-01-02T00:00:00Z',
    completedDate: null,
    submittedDate: null,
    responses: {},
    scores: { overall: 2.5, sections: {} },
    progress: {
      currentSection: 'section1',
      completedSections: [],
      totalSections: 3,
      percentComplete: 33,
    },
    metadata: {
      timeSpent: 300,
      ipAddress: '127.0.0.1',
      userAgent: 'test',
      sessionId: 'sess1',
    },
  },
];

describe('useMyAssessments', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    currentAuth = { ...mockAuthContext };
    mockGetMy.mockResolvedValue(MOCK_ASSESSMENTS);
    mockGetAll.mockResolvedValue(MOCK_INSTANCES);
  });

  it('starts in loading state', () => {
    const { result } = renderHook(() => useMyAssessments());
    expect(result.current.loading).toBe(true);
    expect(result.current.assessments).toEqual([]);
    expect(result.current.instances).toEqual([]);
    expect(result.current.error).toBeNull();
  });

  it('fetches assessments and instances on mount', async () => {
    const { result } = renderHook(() => useMyAssessments());

    await act(async () => {
      await new Promise(resolve => setTimeout(resolve, 0));
    });

    expect(result.current.loading).toBe(false);
    expect(result.current.assessments).toEqual(MOCK_ASSESSMENTS);
    expect(result.current.instances).toEqual(MOCK_INSTANCES);
    expect(result.current.error).toBeNull();
  });

  it('calls getMy with user UPN', async () => {
    renderHook(() => useMyAssessments());

    await act(async () => {
      await new Promise(resolve => setTimeout(resolve, 0));
    });

    expect(mockGetMy).toHaveBeenCalledWith('test@example.com');
    expect(mockGetAll).toHaveBeenCalled();
  });

  it('does not fetch when userInfo is null', async () => {
    currentAuth = { ...mockAuthContext, userInfo: null as never };

    const { result } = renderHook(() => useMyAssessments());

    await act(async () => {
      await new Promise(resolve => setTimeout(resolve, 0));
    });

    expect(mockGetMy).not.toHaveBeenCalled();
    expect(mockGetAll).not.toHaveBeenCalled();
    expect(result.current.assessments).toEqual([]);
    expect(result.current.instances).toEqual([]);
  });

  it('handles API error with Error instance', async () => {
    mockGetMy.mockRejectedValue(new Error('Network failure'));

    const { result } = renderHook(() => useMyAssessments());

    await act(async () => {
      await new Promise(resolve => setTimeout(resolve, 0));
    });

    expect(result.current.loading).toBe(false);
    expect(result.current.error).toBe('Network failure');
    expect(result.current.assessments).toEqual([]);
  });

  it('handles API error with non-Error value', async () => {
    mockGetMy.mockRejectedValue('something went wrong');

    const { result } = renderHook(() => useMyAssessments());

    await act(async () => {
      await new Promise(resolve => setTimeout(resolve, 0));
    });

    expect(result.current.loading).toBe(false);
    expect(result.current.error).toBe('Failed to load assessments');
  });

  it('handles instance API failure', async () => {
    mockGetAll.mockRejectedValue(new Error('Instance fetch failed'));

    const { result } = renderHook(() => useMyAssessments());

    await act(async () => {
      await new Promise(resolve => setTimeout(resolve, 0));
    });

    expect(result.current.loading).toBe(false);
    expect(result.current.error).toBe('Instance fetch failed');
  });

  it('refresh reloads data', async () => {
    const { result } = renderHook(() => useMyAssessments());

    await act(async () => {
      await new Promise(resolve => setTimeout(resolve, 0));
    });

    expect(result.current.assessments).toHaveLength(2);

    const updatedAssessments = [MOCK_ASSESSMENTS[0]];
    mockGetMy.mockResolvedValue(updatedAssessments);

    await act(async () => {
      await result.current.refresh();
    });

    expect(result.current.assessments).toHaveLength(1);
    expect(mockGetMy).toHaveBeenCalledTimes(2);
  });

  it('clears error on successful refresh', async () => {
    mockGetMy.mockRejectedValueOnce(new Error('Temporary error'));

    const { result } = renderHook(() => useMyAssessments());

    await act(async () => {
      await new Promise(resolve => setTimeout(resolve, 0));
    });

    expect(result.current.error).toBe('Temporary error');

    mockGetMy.mockResolvedValue(MOCK_ASSESSMENTS);

    await act(async () => {
      await result.current.refresh();
    });

    expect(result.current.error).toBeNull();
    expect(result.current.assessments).toEqual(MOCK_ASSESSMENTS);
  });
});
