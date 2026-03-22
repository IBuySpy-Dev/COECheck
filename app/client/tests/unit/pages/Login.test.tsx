import { render, screen } from '@testing-library/react';
import { describe, it, expect, vi } from 'vitest';
import { MemoryRouter } from 'react-router-dom';
import Login from '../../../src/pages/Login';

vi.mock('../../../src/auth/AuthProvider', () => ({
  useAuthContext: () => ({
    isAuthenticated: false,
    isInitialized: true,
    isDevelopment: true,
    userInfo: null,
    login: vi.fn(),
    logout: vi.fn(),
    getAccessToken: vi.fn(),
    environmentConfig: null,
  }),
}));

describe('Login', () => {
  it('renders NextRung branding', () => {
    render(<MemoryRouter><Login /></MemoryRouter>);
    expect(screen.getByText('NextRung')).toBeInTheDocument();
    expect(screen.getByText(/Organizational Maturity/)).toBeInTheDocument();
  });

  it('shows dev mode button in development', () => {
    render(<MemoryRouter><Login /></MemoryRouter>);
    expect(screen.getByText('Continue as Developer')).toBeInTheDocument();
  });

  it('shows dev mode warning', () => {
    render(<MemoryRouter><Login /></MemoryRouter>);
    expect(screen.getByText(/Development Mode/)).toBeInTheDocument();
  });
});
