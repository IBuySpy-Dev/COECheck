import { render, screen } from '@testing-library/react';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { MemoryRouter } from 'react-router-dom';
import Home from '../../../src/pages/Home';

vi.mock('../../../src/auth/AuthProvider', () => ({
  useAuthContext: () => ({
    isAuthenticated: true,
    isInitialized: true,
    isDevelopment: true,
    userInfo: { profile: { name: 'Test User', email: 'test@test.com', upn: 'test@test.com' }, roles: ['Assessment.Admin'] },
    login: vi.fn(),
    logout: vi.fn(),
    getAccessToken: vi.fn(),
    environmentConfig: null,
  }),
}));

let mockRbac = {
  canManageUsers: true,
  canCreateAssessment: true,
  privilegeLevel: 'admin' as const,
  isInitialized: true,
};

vi.mock('../../../src/hooks/useRbac', () => ({
  useRbac: () => mockRbac,
}));

describe('Home', () => {
  beforeEach(() => {
    mockRbac = {
      canManageUsers: true,
      canCreateAssessment: true,
      privilegeLevel: 'admin' as const,
      isInitialized: true,
    };
  });

  it('renders greeting with user name', () => {
    render(<MemoryRouter><Home /></MemoryRouter>);
    expect(screen.getByText(/Test/)).toBeInTheDocument();
  });

  it('renders feature cards', () => {
    render(<MemoryRouter><Home /></MemoryRouter>);
    expect(screen.getByText('Start Assessment')).toBeInTheDocument();
    expect(screen.getAllByText('View Dashboard').length).toBeGreaterThanOrEqual(1);
    expect(screen.getByText('Help Center')).toBeInTheDocument();
  });

  it('shows admin card for admins', () => {
    render(<MemoryRouter><Home /></MemoryRouter>);
    expect(screen.getByText('Admin Panel')).toBeInTheDocument();
  });

  it('hides New Assessment button and Start Assessment card for Reader', () => {
    mockRbac = {
      canManageUsers: false,
      canCreateAssessment: false,
      privilegeLevel: 'reader' as const,
      isInitialized: true,
    };
    render(<MemoryRouter><Home /></MemoryRouter>);
    expect(screen.queryByText('New Assessment')).not.toBeInTheDocument();
    expect(screen.queryByText('Start Assessment')).not.toBeInTheDocument();
    expect(screen.queryByText('Admin Panel')).not.toBeInTheDocument();
    // View Dashboard and Help should still be visible
    expect(screen.getAllByText('View Dashboard').length).toBeGreaterThanOrEqual(1);
    expect(screen.getByText('Help Center')).toBeInTheDocument();
  });

  it('shows New Assessment but hides Admin for Contributor', () => {
    mockRbac = {
      canManageUsers: false,
      canCreateAssessment: true,
      privilegeLevel: 'contributor' as const,
      isInitialized: true,
    };
    render(<MemoryRouter><Home /></MemoryRouter>);
    expect(screen.getByText('New Assessment')).toBeInTheDocument();
    expect(screen.getByText('Start Assessment')).toBeInTheDocument();
    expect(screen.queryByText('Admin Panel')).not.toBeInTheDocument();
  });
});
