import { render, screen } from '@testing-library/react';
import { describe, it, expect, vi } from 'vitest';
import { MemoryRouter } from 'react-router-dom';
import Dashboard from '../../../src/pages/Dashboard';

vi.mock('../../../src/auth/AuthProvider', () => ({
  useAuthContext: () => ({
    isAuthenticated: true,
    isInitialized: true,
    isDevelopment: true,
    userInfo: { profile: { name: 'Test', email: 'test@test.com', upn: 'test@test.com' }, roles: ['Assessment.Admin'] },
    login: vi.fn(),
    logout: vi.fn(),
    getAccessToken: vi.fn(),
    environmentConfig: null,
  }),
}));

vi.mock('../../../src/hooks/useRbac', () => ({
  useRbac: () => ({
    canCreateAssessment: true,
    canDeleteAssessment: true,
    canManageUsers: true,
    privilegeLevel: 'admin',
    isInitialized: true,
  }),
}));

vi.mock('../../../src/hooks/useAssessments', () => ({
  useMyAssessments: () => ({
    assessments: [],
    instances: [],
    loading: false,
    error: null,
    refresh: vi.fn(),
  }),
}));

describe('Dashboard', () => {
  it('renders dashboard title', () => {
    render(<MemoryRouter><Dashboard /></MemoryRouter>);
    expect(screen.getByText('Dashboard')).toBeInTheDocument();
  });

  it('shows empty state when no assessments', () => {
    render(<MemoryRouter><Dashboard /></MemoryRouter>);
    expect(screen.getByText(/No assessments in progress/)).toBeInTheDocument();
  });

  it('shows New Assessment button', () => {
    render(<MemoryRouter><Dashboard /></MemoryRouter>);
    expect(screen.getByText('New Assessment')).toBeInTheDocument();
  });
});
