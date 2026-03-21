import { render, screen } from '@testing-library/react';
import { describe, it, expect, vi, beforeEach } from 'vitest';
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

let mockRbac = {
  canCreateAssessment: true,
  canEditAssessment: true,
  canDeleteAssessment: true,
  canManageUsers: true,
  privilegeLevel: 'admin' as const,
  isInitialized: true,
};

vi.mock('../../../src/hooks/useRbac', () => ({
  useRbac: () => mockRbac,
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
  beforeEach(() => {
    mockRbac = {
      canCreateAssessment: true,
      canEditAssessment: true,
      canDeleteAssessment: true,
      canManageUsers: true,
      privilegeLevel: 'admin' as const,
      isInitialized: true,
    };
  });

  it('renders dashboard title', () => {
    render(<MemoryRouter><Dashboard /></MemoryRouter>);
    expect(screen.getByText('Dashboard')).toBeInTheDocument();
  });

  it('shows empty state when no assessments', () => {
    render(<MemoryRouter><Dashboard /></MemoryRouter>);
    expect(screen.getByText(/No assessments in progress/)).toBeInTheDocument();
  });

  it('shows New Assessment button for admin', () => {
    render(<MemoryRouter><Dashboard /></MemoryRouter>);
    expect(screen.getByText('New Assessment')).toBeInTheDocument();
  });

  it('hides New Assessment button for Reader role', () => {
    mockRbac = {
      canCreateAssessment: false,
      canEditAssessment: false,
      canDeleteAssessment: false,
      canManageUsers: false,
      privilegeLevel: 'reader' as const,
      isInitialized: true,
    };
    render(<MemoryRouter><Dashboard /></MemoryRouter>);
    expect(screen.queryByText('New Assessment')).not.toBeInTheDocument();
    expect(screen.queryByText('Start Your First Assessment')).not.toBeInTheDocument();
  });
});
