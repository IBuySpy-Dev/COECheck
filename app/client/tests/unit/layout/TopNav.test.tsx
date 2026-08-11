import { render, screen, fireEvent } from '@testing-library/react';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { MemoryRouter } from 'react-router-dom';
import TopNav from '../../../src/components/layout/TopNav';

const mockNavigate = vi.fn();
vi.mock('react-router-dom', async () => {
  const actual = await vi.importActual<typeof import('react-router-dom')>('react-router-dom');
  return { ...actual, useNavigate: () => mockNavigate };
});

let mockAuth = {
  isAuthenticated: true,
  isInitialized: true,
  isDevelopment: false,
  userInfo: {
    profile: { name: 'Jane Doe', email: 'jane@example.com', upn: 'jane@example.com' },
    roles: ['Assessment.Admin'],
  },
  login: vi.fn(),
  logout: vi.fn().mockResolvedValue(undefined),
  getAccessToken: vi.fn(),
  switchUser: vi.fn().mockResolvedValue(undefined),
  environmentConfig: null,
};

vi.mock('../../../src/auth/AuthProvider', () => ({
  useAuthContext: () => mockAuth,
}));

let mockRbac = {
  canManageUsers: true,
  canCreateAssessment: true,
  canViewAssessment: true,
  privilegeLevel: 'admin' as const,
  isInitialized: true,
};

vi.mock('../../../src/hooks/useRbac', () => ({
  useRbac: () => mockRbac,
}));

describe('TopNav', () => {
  const onToggleSidebar = vi.fn();

  beforeEach(() => {
    vi.clearAllMocks();
    mockAuth = {
      isAuthenticated: true,
      isInitialized: true,
      isDevelopment: false,
      userInfo: {
        profile: { name: 'Jane Doe', email: 'jane@example.com', upn: 'jane@example.com' },
        roles: ['Assessment.Admin'],
      },
      login: vi.fn(),
      logout: vi.fn().mockResolvedValue(undefined),
      getAccessToken: vi.fn(),
      switchUser: vi.fn().mockResolvedValue(undefined),
      environmentConfig: null,
    };
    mockRbac = {
      canManageUsers: true,
      canCreateAssessment: true,
      canViewAssessment: true,
      privilegeLevel: 'admin' as const,
      isInitialized: true,
    };
  });

  it('renders the app name', () => {
    render(
      <MemoryRouter>
        <TopNav onToggleSidebar={onToggleSidebar} />
      </MemoryRouter>
    );
    expect(screen.getByText('NextRung')).toBeInTheDocument();
  });

  it('renders toggle sidebar button', () => {
    render(
      <MemoryRouter>
        <TopNav onToggleSidebar={onToggleSidebar} />
      </MemoryRouter>
    );
    const toggleBtn = screen.getByLabelText('Toggle sidebar');
    fireEvent.click(toggleBtn);
    expect(onToggleSidebar).toHaveBeenCalledOnce();
  });

  it('renders user avatar with initials', () => {
    render(
      <MemoryRouter>
        <TopNav onToggleSidebar={onToggleSidebar} />
      </MemoryRouter>
    );
    expect(screen.getByText('JD')).toBeInTheDocument();
  });

  it('opens user menu on avatar click', () => {
    render(
      <MemoryRouter>
        <TopNav onToggleSidebar={onToggleSidebar} />
      </MemoryRouter>
    );
    fireEvent.click(screen.getByLabelText('User menu'));
    expect(screen.getByText('Jane Doe')).toBeInTheDocument();
    expect(screen.getByText('jane@example.com')).toBeInTheDocument();
  });

  it('shows Admin menu item for admin users', () => {
    render(
      <MemoryRouter>
        <TopNav onToggleSidebar={onToggleSidebar} />
      </MemoryRouter>
    );
    fireEvent.click(screen.getByLabelText('User menu'));
    expect(screen.getByText('Admin Console')).toBeInTheDocument();
  });

  it('shows production role-access links for admin (no silent omission) #664', () => {
    mockAuth = { ...mockAuth, isDevelopment: false };
    render(
      <MemoryRouter>
        <TopNav onToggleSidebar={onToggleSidebar} />
      </MemoryRouter>
    );
    fireEvent.click(screen.getByLabelText('User menu'));
    expect(screen.getByText('Role access')).toBeInTheDocument();
    expect(screen.getByText('Group role mappings')).toBeInTheDocument();
    expect(screen.getByText('User management')).toBeInTheDocument();
    fireEvent.click(screen.getByLabelText('Open group role mappings'));
    expect(mockNavigate).toHaveBeenCalledWith('/admin/group-mappings');
  });

  it('hides production role-access links for non-admin users #664', () => {
    mockRbac = { ...mockRbac, canManageUsers: false };
    mockAuth = { ...mockAuth, isDevelopment: false };
    render(
      <MemoryRouter>
        <TopNav onToggleSidebar={onToggleSidebar} />
      </MemoryRouter>
    );
    fireEvent.click(screen.getByLabelText('User menu'));
    expect(screen.queryByText('Role access')).not.toBeInTheDocument();
    expect(screen.queryByText('Group role mappings')).not.toBeInTheDocument();
  });

  it('hides Admin menu item for non-admin users', () => {
    mockRbac = { ...mockRbac, canManageUsers: false };
    render(
      <MemoryRouter>
        <TopNav onToggleSidebar={onToggleSidebar} />
      </MemoryRouter>
    );
    fireEvent.click(screen.getByLabelText('User menu'));
    expect(screen.queryByText('Admin Console')).not.toBeInTheDocument();
  });

  it('calls logout and navigates to /login on Sign Out', async () => {
    render(
      <MemoryRouter>
        <TopNav onToggleSidebar={onToggleSidebar} />
      </MemoryRouter>
    );
    fireEvent.click(screen.getByLabelText('User menu'));
    fireEvent.click(screen.getByText('Sign Out'));
    expect(mockAuth.logout).toHaveBeenCalled();
  });

  it('shows DEV chip when in development mode', () => {
    mockAuth = { ...mockAuth, isDevelopment: true };
    render(
      <MemoryRouter>
        <TopNav onToggleSidebar={onToggleSidebar} />
      </MemoryRouter>
    );
    expect(screen.getByText('DEV')).toBeInTheDocument();
  });

  it('does not show DEV chip in production mode', () => {
    mockAuth = { ...mockAuth, isDevelopment: false };
    render(
      <MemoryRouter>
        <TopNav onToggleSidebar={onToggleSidebar} />
      </MemoryRouter>
    );
    expect(screen.queryByText('DEV')).not.toBeInTheDocument();
  });

  it('navigates home when app name is clicked', () => {
    render(
      <MemoryRouter>
        <TopNav onToggleSidebar={onToggleSidebar} />
      </MemoryRouter>
    );
    fireEvent.click(screen.getByText('NextRung'));
    expect(mockNavigate).toHaveBeenCalledWith('/');
  });
});
