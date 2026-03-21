import { render, screen, waitFor } from '@testing-library/react';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import AssessmentPrint, {
  scoreToProficiency,
  formatTitle,
  getSectionRecommendation,
} from '../../../src/pages/AssessmentPrint';
import type { Assessment, AssessmentSchema } from '../../../src/types/assessment';

// ---------------------------------------------------------------------------
// Mocks
// ---------------------------------------------------------------------------

const levelsSchema: AssessmentSchema = {
  version: 1,
  scoring: {
    type: 'L0-L400',
    scale: { min: 0, max: 400, normalizeTo: 4, divideBy: 100 },
    labels: {
      '0': 'No Experience (L0)',
      '100': 'Foundational (L100)',
      '200': 'Intermediate (L200)',
      '300': 'Advanced (L300)',
      '400': 'Expert (L400)',
    },
  },
  values: {
    networking: {
      name: 'Azure Networking',
      level_0: {
        value: 0,
        description: 'No experience',
        suggestedActions: ['Learn basics'],
        resources: ['https://learn.microsoft.com/networking'],
      },
      level_100: {
        value: 100,
        description: 'Foundational knowledge',
        suggestedActions: ['Practice subnetting', 'Study NSG rules'],
        resources: [
          { title: 'VNet docs', url: 'https://learn.microsoft.com/vnet' },
        ],
      },
      level_200: {
        value: 200,
        description: 'Can deliver with guidance',
        suggestedActions: ['Design hub-spoke topology'],
        resources: ['https://learn.microsoft.com/hub-spoke'],
      },
    } as unknown as Record<string, unknown>,
    compute: {
      name: 'Compute',
      level_100: {
        value: 100,
        description: 'Foundational',
        suggestedActions: ['Learn VM sizing'],
        resources: ['https://learn.microsoft.com/vms'],
      },
      level_200: {
        value: 200,
        description: 'Intermediate',
        suggestedActions: ['Use IaC for VMs'],
        resources: [],
      },
    } as unknown as Record<string, unknown>,
  },
};

const optionsSchema: AssessmentSchema = {
  version: 1,
  scoring: {
    type: 'traditional',
    scale: { min: 1, max: 4, normalizeTo: 4, divideBy: 1 },
    labels: { '1': 'Beginning', '2': 'Developing', '3': 'Defined', '4': 'Optimized' },
  },
  values: {
    readiness: {
      organizational_support: [
        {
          value: 1,
          title: 'No COE exists',
          suggested: [{ title: 'Become familiar with COE concepts' }],
          resources: [
            { title: 'COE Guide', url: 'https://example.com/coe-guide' },
          ],
        },
        {
          value: 2,
          title: 'COE loosely defined',
          suggested: [{ title: 'Define COE charter' }],
          resources: [],
        },
      ],
    } as unknown as Record<string, unknown>,
  },
};

const levelsAssessment: Assessment = {
  id: 'a1',
  title: 'Azure Skills Assessment',
  status: 'completed',
  category: 'azureseskills',
  assessmentType: 'azureseskills',
  author: 'Jane Doe',
  authorEmail: 'jane@example.com',
  created: '2025-06-01T00:00:00Z',
  lastUpdated: '2025-06-01T00:00:00Z',
  sections: {
    networking: { title: 'Azure Networking', scores: { q1: 100 } },
    compute: { title: 'Compute', scores: { q1: 100, q2: 200 } },
  },
};

const optionsAssessment: Assessment = {
  id: 'a2',
  title: 'COE Maturity Check',
  status: 'completed',
  category: 'coecheck',
  assessmentType: 'coecheck',
  author: 'Test User',
  authorEmail: 'test@example.com',
  created: '2025-02-15T00:00:00Z',
  lastUpdated: '2025-02-15T00:00:00Z',
  sections: {
    readiness: { title: 'Readiness', scores: { q1: 2, q2: 3 } },
  },
};

let mockGetById: ReturnType<typeof vi.fn>;
let mockGetByType: ReturnType<typeof vi.fn>;

vi.mock('../../../src/api/assessments', () => ({
  assessmentApi: {
    getById: (...args: unknown[]) => mockGetById(...args),
  },
}));

vi.mock('../../../src/api/schema', () => ({
  schemaApi: {
    getByType: (...args: unknown[]) => mockGetByType(...args),
  },
}));

vi.mock('../../../src/hooks/useScoring', () => ({
  useScoring: () => ({
    getScoringConfig: vi.fn(),
    normalizeScore: vi.fn((v: number) => v),
    getScoreLabel: vi.fn().mockReturnValue('Good'),
    calculateSectionAverage: vi.fn((scores: Record<string, number>) => {
      const vals = Object.values(scores);
      return vals.length ? vals.reduce((a, b) => a + b, 0) / vals.length : 0;
    }),
  }),
}));

function renderPrint(routeId = '123') {
  return render(
    <MemoryRouter initialEntries={[`/assessment/print/${routeId}`]}>
      <Routes>
        <Route path="/assessment/print/:id" element={<AssessmentPrint />} />
      </Routes>
    </MemoryRouter>,
  );
}

// ---------------------------------------------------------------------------
// Tests
// ---------------------------------------------------------------------------

describe('scoreToProficiency', () => {
  it('returns label from schema scoring labels', () => {
    expect(scoreToProficiency(200, levelsSchema)).toBe('Intermediate (L200)');
    expect(scoreToProficiency(400, levelsSchema)).toBe('Expert (L400)');
  });

  it('normalizes with divideBy for schema labels', () => {
    expect(scoreToProficiency(100, levelsSchema)).toBe('Foundational (L100)');
  });

  it('falls back to hardcoded L-levels when no schema', () => {
    expect(scoreToProficiency(400, null)).toBe('Expert (L400)');
    expect(scoreToProficiency(300, null)).toBe('Advanced (L300)');
    expect(scoreToProficiency(200, null)).toBe('Intermediate (L200)');
    expect(scoreToProficiency(100, null)).toBe('Foundational (L100)');
  });

  it('falls back to 1-4 labels when score is ≤ 4', () => {
    expect(scoreToProficiency(1, null)).toBe('Beginning');
    expect(scoreToProficiency(2, null)).toBe('Developing');
    expect(scoreToProficiency(3, null)).toBe('Defined');
    expect(scoreToProficiency(4, null)).toBe('Optimized');
  });

  it('returns raw score string for unmatched values', () => {
    expect(scoreToProficiency(55, null)).toBe('Score: 55.0');
  });

  it('uses traditional schema labels (options-based)', () => {
    expect(scoreToProficiency(2, optionsSchema)).toBe('Developing');
    expect(scoreToProficiency(4, optionsSchema)).toBe('Optimized');
  });
});

describe('formatTitle', () => {
  it('replaces underscores and capitalises', () => {
    expect(formatTitle('azure_networking')).toBe('Azure Networking');
    expect(formatTitle('general_purpose_compute_linux')).toBe('General Purpose Compute Linux');
  });
});

describe('getSectionRecommendation', () => {
  it('returns next-level actions for levels-based schema', () => {
    const rec = getSectionRecommendation('networking', levelsAssessment, levelsSchema);
    // user score is 100 → next level is 200
    expect(rec.actions).toContain('Design hub-spoke topology');
    expect(rec.resources.length).toBeGreaterThan(0);
    expect(rec.nextLevelName).toBe('Intermediate (L200)');
  });

  it('returns actions for options-based schema', () => {
    const rec = getSectionRecommendation('readiness', optionsAssessment, optionsSchema);
    expect(rec.actions.length).toBeGreaterThan(0);
    expect(rec.actions).toContain('Become familiar with COE concepts');
  });

  it('returns empty when schema is null', () => {
    const rec = getSectionRecommendation('networking', levelsAssessment, null);
    expect(rec.actions).toEqual([]);
    expect(rec.resources).toEqual([]);
  });

  it('returns empty when section key is missing from schema', () => {
    const rec = getSectionRecommendation('nonexistent', levelsAssessment, levelsSchema);
    expect(rec.actions).toEqual([]);
    expect(rec.resources).toEqual([]);
  });
});

describe('AssessmentPrint — levels-based rendering', () => {
  beforeEach(() => {
    mockGetById = vi.fn().mockResolvedValue(levelsAssessment);
    mockGetByType = vi.fn().mockResolvedValue(levelsSchema);
  });

  it('renders assessment title and author', async () => {
    renderPrint('a1');
    await waitFor(() => {
      expect(screen.getByText('Azure Skills Assessment')).toBeInTheDocument();
      expect(screen.getByText(/Jane Doe/)).toBeInTheDocument();
    });
  });

  it('renders date in print header', async () => {
    renderPrint('a1');
    await waitFor(() => {
      const header = screen.getByTestId('print-header');
      expect(header).toBeInTheDocument();
      // The date text exists somewhere in the header metadata
      expect(screen.getByText(/Date:/)).toBeInTheDocument();
    });
  });

  it('renders inline next steps for each section', async () => {
    renderPrint('a1');
    await waitFor(() => {
      // Networking section should exist with its own next steps
      const netSection = screen.getByTestId('section-networking');
      expect(netSection).toBeInTheDocument();
      expect(netSection.textContent).toContain('Design hub-spoke topology');

      // Compute section should also have inline recommendations
      const compSection = screen.getByTestId('section-compute');
      expect(compSection).toBeInTheDocument();
    });
  });

  it('shows proficiency level per section', async () => {
    renderPrint('a1');
    await waitFor(() => {
      // Section shows "Your Level:" label
      const labels = screen.getAllByText(/Your Level:/);
      expect(labels.length).toBeGreaterThanOrEqual(2);
    });
  });

  it('renders overall score', async () => {
    renderPrint('a1');
    await waitFor(() => {
      expect(screen.getByText(/Overall Score/)).toBeInTheDocument();
    });
  });
});

describe('AssessmentPrint — options-based rendering', () => {
  beforeEach(() => {
    mockGetById = vi.fn().mockResolvedValue(optionsAssessment);
    mockGetByType = vi.fn().mockResolvedValue(optionsSchema);
  });

  it('renders section with options-based suggested actions', async () => {
    renderPrint('a2');
    await waitFor(() => {
      expect(screen.getByText('COE Maturity Check')).toBeInTheDocument();
      expect(screen.getByText(/Readiness/)).toBeInTheDocument();
      // Options-based actions are shown inline
      expect(screen.getByText('Become familiar with COE concepts')).toBeInTheDocument();
    });
  });
});

describe('AssessmentPrint — no suggested actions fallback', () => {
  beforeEach(() => {
    const emptySchema: AssessmentSchema = {
      version: 1,
      scoring: {
        type: 'traditional',
        scale: { min: 1, max: 4, normalizeTo: 4, divideBy: 1 },
        labels: { '1': 'Beginning', '2': 'Developing', '3': 'Defined', '4': 'Optimized' },
      },
      values: {
        readiness: {
          name: 'Readiness',
        } as unknown as Record<string, unknown>,
      },
    };
    mockGetById = vi.fn().mockResolvedValue(optionsAssessment);
    mockGetByType = vi.fn().mockResolvedValue(emptySchema);
  });

  it('shows fallback text when no next steps are available', async () => {
    renderPrint('a2');
    await waitFor(() => {
      expect(screen.getByText(/No additional next steps/i)).toBeInTheDocument();
    });
  });
});

describe('AssessmentPrint — no schema available', () => {
  beforeEach(() => {
    mockGetById = vi.fn().mockResolvedValue(levelsAssessment);
    mockGetByType = vi.fn().mockRejectedValue(new Error('not found'));
  });

  it('renders sections with fallback proficiency labels', async () => {
    renderPrint('a1');
    await waitFor(() => {
      expect(screen.getByText('Azure Skills Assessment')).toBeInTheDocument();
      // Sections still render
      expect(screen.getByText('Azure Networking')).toBeInTheDocument();
      // With no schema, fallback text shown for each section
      const fallbacks = screen.getAllByText(/No additional next steps/i);
      expect(fallbacks.length).toBeGreaterThanOrEqual(1);
    });
  });
});

describe('AssessmentPrint — multi-section rendering', () => {
  beforeEach(() => {
    const multiAssessment: Assessment = {
      ...levelsAssessment,
      sections: {
        networking: { title: 'Azure Networking', scores: { q1: 0 } },
        compute: { title: 'Compute', scores: { q1: 200 } },
      },
    };
    mockGetById = vi.fn().mockResolvedValue(multiAssessment);
    mockGetByType = vi.fn().mockResolvedValue(levelsSchema);
  });

  it('renders all sections with their own recommendations', async () => {
    renderPrint('a1');
    await waitFor(() => {
      const sections = screen.getAllByTestId(/^section-/);
      expect(sections.length).toBe(2);

      // Networking at L0 should get L100 next steps (the next level up)
      const netSection = screen.getByTestId('section-networking');
      expect(netSection.textContent).toContain('Practice subnetting');

      // Compute at L200 should get different next steps
      const compSection = screen.getByTestId('section-compute');
      expect(compSection).toBeInTheDocument();
    });
  });
});
