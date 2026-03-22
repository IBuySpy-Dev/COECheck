import { render, screen, waitFor } from '@testing-library/react';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import AssessmentDetail from '../../../src/pages/AssessmentDetail';

const mockNavigate = vi.fn();
vi.mock('react-router-dom', async () => {
  const actual = await vi.importActual('react-router-dom');
  return { ...actual, useNavigate: () => mockNavigate };
});

vi.mock('../../../src/api/assessments', () => ({
  assessmentApi: {
    getById: vi.fn().mockResolvedValue({
      id: 'detail-1',
      title: 'Completed Assessment',
      status: 'completed',
      category: 'coecheck',
      assessmentType: 'coecheck',
      author: 'Test User',
      authorEmail: 'test@test.com',
      sections: {
        readiness: { title: 'Readiness', scores: { q1: 3, q2: 4 } },
        delivery: { title: 'Delivery', scores: { q1: 2 } },
      },
      created: '2025-01-01',
      lastUpdated: '2025-01-15',
    }),
    duplicate: vi.fn().mockResolvedValue({ id: 'dup-1' }),
  },
}));

vi.mock('../../../src/api/admin-config', () => ({
  adminConfigApi: {
    getConfig: vi.fn().mockResolvedValue({
      assessment: { defaultLevelDisplay: 'both', allowEditCompleted: true },
      display: {},
      features: {},
    }),
  },
}));

vi.mock('../../../src/api/schema', () => ({
  schemaApi: { getByType: vi.fn().mockRejectedValue(new Error('not found')) },
}));

vi.mock('../../../src/hooks/useScoring', () => ({
  useScoring: () => ({
    getScoringConfig: vi.fn(),
    normalizeScore: vi.fn((v: number) => v),
    getScoreLabel: vi.fn().mockReturnValue('Good'),
    calculateSectionAverage: vi.fn((scores: Record<string, number>) => {
      const vals = Object.values(scores);
      return vals.length > 0 ? vals.reduce((s, v) => s + v, 0) / vals.length : 0;
    }),
  }),
}));

let mockRbac = {
  canViewAssessment: true,
  canCreateAssessment: true,
  canEditAssessment: true,
  canDeleteAssessment: true,
  canExportData: true,
  canManageUsers: true,
  privilegeLevel: 'admin' as const,
  isInitialized: true,
};

vi.mock('../../../src/hooks/useRbac', () => ({
  useRbac: () => mockRbac,
}));

describe('AssessmentDetail', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockRbac = {
      canViewAssessment: true,
      canCreateAssessment: true,
      canEditAssessment: true,
      canDeleteAssessment: true,
      canExportData: true,
      canManageUsers: true,
      privilegeLevel: 'admin' as const,
      isInitialized: true,
    };
  });

  function renderDetail() {
    return render(
      <MemoryRouter initialEntries={['/assessment/detail-1']}>
        <Routes>
          <Route path="/assessment/:id" element={<AssessmentDetail />} />
        </Routes>
      </MemoryRouter>,
    );
  }

  it('renders assessment title', async () => {
    renderDetail();
    await waitFor(() => {
      expect(screen.getByText('Completed Assessment')).toBeInTheDocument();
    });
  });

  it('shows section breakdown', async () => {
    renderDetail();
    await waitFor(() => {
      expect(screen.getAllByText('Readiness').length).toBeGreaterThanOrEqual(1);
      expect(screen.getAllByText('Delivery').length).toBeGreaterThanOrEqual(1);
    });
  });

  it('shows overall score', async () => {
    renderDetail();
    await waitFor(() => {
      expect(screen.getByText(/Overall Score/)).toBeInTheDocument();
    });
  });

  it('shows Edit button for contributor/admin', async () => {
    renderDetail();
    await waitFor(() => {
      expect(screen.getByText('Edit')).toBeInTheDocument();
    });
  });

  it('hides Edit button for reader', async () => {
    mockRbac = {
      ...mockRbac,
      canEditAssessment: false,
      privilegeLevel: 'reader' as const,
    };
    renderDetail();
    await waitFor(() => {
      expect(screen.getByText('Completed Assessment')).toBeInTheDocument();
    });
    expect(screen.queryByText('Edit')).not.toBeInTheDocument();
  });

  it('shows Duplicate button', async () => {
    renderDetail();
    await waitFor(() => {
      expect(screen.getByText('Duplicate')).toBeInTheDocument();
    });
  });

  it('shows Print button', async () => {
    renderDetail();
    await waitFor(() => {
      expect(screen.getByText('Print')).toBeInTheDocument();
    });
  });

  it('shows Score Breakdown section', async () => {
    renderDetail();
    await waitFor(() => {
      expect(screen.getByText('Score Breakdown')).toBeInTheDocument();
    });
  });

  it('shows back to dashboard link', async () => {
    renderDetail();
    await waitFor(() => {
      expect(screen.getByText('Back to Dashboard')).toBeInTheDocument();
    });
  });

  it('shows status chip', async () => {
    renderDetail();
    await waitFor(() => {
      expect(screen.getByText('completed')).toBeInTheDocument();
    });
  });

  it('hides Edit button for completed assessments when editing disabled', async () => {
    const { adminConfigApi } = await import('../../../src/api/admin-config');
    vi.mocked(adminConfigApi.getConfig).mockResolvedValueOnce({
      assessment: { defaultLevelDisplay: 'both', allowEditCompleted: false, showScoreNumbers: true, allowSelfAssessment: true, requireApproval: false },
      display: { appName: 'NextRung', tagline: '', logoUrl: '', defaultViewMode: 'card' },
      features: { enableAIAssistant: false, enableGroupAssessments: false, enableExport: true, enablePrintPreview: true, maxAssessmentsPerUser: 0 },
    });
    renderDetail();
    await waitFor(() => {
      expect(screen.getByText('Completed Assessment')).toBeInTheDocument();
    });
    expect(screen.queryByText('Edit')).not.toBeInTheDocument();
  });
});
