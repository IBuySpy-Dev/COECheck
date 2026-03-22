import { render, screen, waitFor } from '@testing-library/react';
import { describe, it, expect, vi } from 'vitest';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import AssessmentReview from '../../../src/pages/AssessmentReview';

vi.mock('../../../src/api/assessments', () => ({
  assessmentApi: {
    getById: vi.fn().mockResolvedValue({
      id: '123',
      title: 'Test Assessment',
      status: 'completed',
      category: 'coecheck',
      assessmentType: 'coecheck',
      author: 'Test User',
      authorEmail: 'test@test.com',
      sections: { readiness: { title: 'Readiness', scores: { q1: 3, q2: 4 } } },
      created: '2025-01-01',
      lastUpdated: '2025-01-01',
    }),
  },
}));

vi.mock('../../../src/api/schema', () => ({
  schemaApi: { getByType: vi.fn().mockRejectedValue(new Error('not found')) },
}));

vi.mock('../../../src/api/admin-config', () => ({
  adminConfigApi: {
    getConfig: vi.fn().mockResolvedValue({
      assessment: { defaultLevelDisplay: 'both', allowEditCompleted: false },
      display: {},
      features: {},
    }),
  },
}));

vi.mock('../../../src/hooks/useScoring', () => ({
  useScoring: () => ({
    getScoringConfig: vi.fn().mockReturnValue({
      type: 'traditional',
      scale: { min: 1, max: 4, normalizeTo: 4, divideBy: 1 },
      labels: { '1': 'Beginning' },
    }),
    normalizeScore: vi.fn((v: number) => v),
    getScoreLabel: vi.fn().mockReturnValue('Good'),
    calculateSectionAverage: vi.fn().mockReturnValue(3.5),
  }),
}));

describe('AssessmentReview', () => {
  it('renders assessment title', async () => {
    render(
      <MemoryRouter initialEntries={['/assessment/review/123']}>
        <Routes>
          <Route path="/assessment/review/:id" element={<AssessmentReview />} />
        </Routes>
      </MemoryRouter>,
    );
    await waitFor(() => {
      expect(screen.getByText('Test Assessment')).toBeInTheDocument();
    });
  });

  it('shows section scores', async () => {
    render(
      <MemoryRouter initialEntries={['/assessment/review/123']}>
        <Routes>
          <Route path="/assessment/review/:id" element={<AssessmentReview />} />
        </Routes>
      </MemoryRouter>,
    );
    await waitFor(() => {
      expect(screen.getByText('Readiness')).toBeInTheDocument();
      expect(screen.getAllByText('4').length).toBeGreaterThanOrEqual(1);
    });
  });
});
