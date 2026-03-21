import { render, screen, waitFor, fireEvent } from '@testing-library/react';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import AssessmentEditor from '../../../src/pages/AssessmentEditor';

const mockNavigate = vi.fn();
vi.mock('react-router-dom', async () => {
  const actual = await vi.importActual('react-router-dom');
  return { ...actual, useNavigate: () => mockNavigate };
});

const mockSaveResponses = vi.fn().mockResolvedValue({});
const mockUpdateStatus = vi.fn().mockResolvedValue({});

vi.mock('../../../src/api/assessments', () => ({
  assessmentApi: {
    getById: vi.fn().mockResolvedValue({
      id: 'edit-1',
      title: 'Test Edit Assessment',
      status: 'draft',
      category: 'coecheck',
      assessmentType: 'coecheck',
      author: 'Test User',
      authorEmail: 'test@test.com',
      sections: {},
      created: '2025-01-01',
      lastUpdated: '2025-01-01',
    }),
    saveResponses: (...args: unknown[]) => mockSaveResponses(...args),
    updateStatus: (...args: unknown[]) => mockUpdateStatus(...args),
  },
}));

vi.mock('../../../src/api/schema', () => ({
  schemaApi: {
    getByType: vi.fn().mockResolvedValue({
      version: 1,
      scoring: {
        type: 'traditional',
        scale: { min: 1, max: 4, normalizeTo: 4, divideBy: 1 },
        labels: { '1': 'Beginning', '2': 'Developing', '3': 'Defined', '4': 'Optimized' },
      },
      values: {
        readiness: {
          organizational_support: [
            { value: 1, title: 'No COE exists', suggested: [], resources: [] },
            { value: 2, title: 'COE loosely defined', suggested: [], resources: [] },
            { value: 3, title: 'COE formally defined', suggested: [], resources: [] },
            { value: 4, title: 'COE funded', suggested: [], resources: [] },
          ],
          training: [
            { value: 1, title: 'No training', suggested: [], resources: [] },
            { value: 2, title: 'Basic training', suggested: [], resources: [] },
          ],
        },
        delivery: {
          best_practices: [
            { value: 1, title: 'No practices', suggested: [], resources: [] },
            { value: 2, title: 'Some practices', suggested: [], resources: [] },
          ],
        },
      },
    }),
  },
}));

vi.mock('../../../src/hooks/useScoring', () => ({
  useScoring: () => ({
    getScoringConfig: vi.fn(),
    normalizeScore: vi.fn((v: number) => v),
    getScoreLabel: vi.fn().mockReturnValue('Good'),
    calculateSectionAverage: vi.fn().mockReturnValue(0),
  }),
}));

describe('AssessmentEditor', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  function renderEditor() {
    return render(
      <MemoryRouter initialEntries={['/assessment/edit-1/edit']}>
        <Routes>
          <Route path="/assessment/:id/edit" element={<AssessmentEditor />} />
        </Routes>
      </MemoryRouter>,
    );
  }

  it('renders assessment title and sections', async () => {
    renderEditor();
    await waitFor(() => {
      expect(screen.getByText('Test Edit Assessment')).toBeInTheDocument();
    });
    // Section sidebar should show section names (may appear multiple times due to heading + sidebar)
    expect(screen.getAllByText('Readiness').length).toBeGreaterThanOrEqual(1);
    expect(screen.getAllByText('Delivery').length).toBeGreaterThanOrEqual(1);
  });

  it('shows progress bar starting at 0%', async () => {
    renderEditor();
    await waitFor(() => {
      expect(screen.getByText('0%')).toBeInTheDocument();
    });
  });

  it('renders rubric levels as selectable options', async () => {
    renderEditor();
    await waitFor(() => {
      expect(screen.getByText('No COE exists')).toBeInTheDocument();
      expect(screen.getByText('COE loosely defined')).toBeInTheDocument();
    });
  });

  it('selects a rubric level via radio button', async () => {
    renderEditor();
    await waitFor(() => {
      expect(screen.getByText('No COE exists')).toBeInTheDocument();
    });

    // Click the first radio for organizational_support
    const radios = screen.getAllByRole('radio');
    fireEvent.click(radios[0]);

    // Verify it's selected
    expect(radios[0]).toBeChecked();
  });

  it('shows Save Draft button', async () => {
    renderEditor();
    await waitFor(() => {
      expect(screen.getByText('Save Draft')).toBeInTheDocument();
    });
  });

  it('shows Submit button disabled when progress < 100%', async () => {
    renderEditor();
    await waitFor(() => {
      const submitBtn = screen.getByRole('button', { name: /submit/i });
      expect(submitBtn).toBeDisabled();
    });
  });

  it('shows section navigation sidebar', async () => {
    renderEditor();
    await waitFor(() => {
      expect(screen.getByText('Sections')).toBeInTheDocument();
    });
  });

  it('navigates between sections', async () => {
    renderEditor();
    await waitFor(() => {
      expect(screen.getAllByText('Readiness').length).toBeGreaterThanOrEqual(1);
    });

    // Click "Next Section" button
    const nextBtn = screen.getByRole('button', { name: /next section/i });
    fireEvent.click(nextBtn);

    // Should now show delivery section content
    await waitFor(() => {
      expect(screen.getByText('Best Practices')).toBeInTheDocument();
    });
  });

  it('shows back to dashboard button', async () => {
    renderEditor();
    await waitFor(() => {
      expect(screen.getByText('Back to Dashboard')).toBeInTheDocument();
    });
  });
});
