import { render, screen, waitFor } from '@testing-library/react';
import { describe, it, expect, vi } from 'vitest';
import { MemoryRouter } from 'react-router-dom';
import NewAssessment from '../../../src/pages/NewAssessment';

vi.mock('../../../src/auth/AuthProvider', () => ({
  useAuthContext: () => ({
    isAuthenticated: true,
    isInitialized: true,
    isDevelopment: true,
    userInfo: {
      profile: { name: 'Test User', email: 'test@test.com', upn: 'test@test.com' },
      roles: ['Assessment.Admin'],
    },
    login: vi.fn(),
    logout: vi.fn(),
    getAccessToken: vi.fn(),
    environmentConfig: null,
  }),
}));

vi.mock('../../../src/api/types', () => ({
  assessmentTypeApi: {
    getAvailable: vi.fn().mockResolvedValue([
      {
        id: 'coecheck',
        title: 'COE Readiness',
        description: 'Test assessment',
        isDefault: true,
        isActive: true,
        sections: [],
        schema: 'coecheck',
        created: '2025-01-01',
        creator: 'admin',
      },
    ]),
  },
}));

vi.mock('../../../src/api/schema', () => ({
  schemaApi: {
    getByType: vi.fn().mockResolvedValue({
      version: 1,
      scoring: { type: 'traditional', scale: { min: 1, max: 4, normalizeTo: 4, divideBy: 1 }, labels: {} },
      values: {},
    }),
  },
}));

vi.mock('../../../src/api/assessments', () => ({
  assessmentApi: { create: vi.fn().mockResolvedValue({}) },
}));

describe('NewAssessment', () => {
  it('renders type selection step', async () => {
    render(
      <MemoryRouter>
        <NewAssessment />
      </MemoryRouter>,
    );
    await waitFor(() => {
      expect(screen.getByText('Choose an Assessment Type')).toBeInTheDocument();
    });
  });

  it('shows available assessment types', async () => {
    render(
      <MemoryRouter>
        <NewAssessment />
      </MemoryRouter>,
    );
    await waitFor(() => {
      expect(screen.getByText('COE Readiness')).toBeInTheDocument();
    });
  });
});
