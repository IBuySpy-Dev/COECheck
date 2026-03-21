import { render, screen } from '@testing-library/react';
import { describe, it, expect, vi } from 'vitest';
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

vi.mock('../../../src/hooks/useRbac', () => ({
  useRbac: () => ({
    canManageUsers: true,
    canCreateAssessment: true,
    privilegeLevel: 'admin',
    isInitialized: true,
  }),
}));

describe('Home', () => {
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
});
