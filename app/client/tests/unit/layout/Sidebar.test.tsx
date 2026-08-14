import { render, screen } from '@testing-library/react';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { MemoryRouter } from 'react-router-dom';
import Sidebar from '../../../src/components/layout/Sidebar';

// Mutable mock return value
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

vi.mock('../../../src/hooks/useFeatureFlags', () => ({
  useFeatureFlags: () => ({
    isEnabled: () => true,
    getStatus: (name: string) => {
      const statuses: Record<string, string> = {
        'authoring-toolkit': 'preview',
        'user-management': 'experimental',
        'activity-log': 'preview',
        'system-setup': 'ga',
        'system-config': 'ga',
      };
      return statuses[name] || 'ga';
    },
    flags: [],
    loading: false,
    getDegradeMode: () => 'hide',
  }),
}));

describe('Sidebar', () => {
  const defaultProps = {
    open: true,
    collapsed: false,
    isMobile: false,
    onClose: vi.fn(),
  };

  beforeEach(() => {
    mockRbac = {
      canManageUsers: true,
      canCreateAssessment: true,
      canViewAssessment: true,
      privilegeLevel: 'admin' as const,
      isInitialized: true,
    };
  });

  it('renders navigation items', () => {
    render(
      <MemoryRouter>
        <Sidebar {...defaultProps} />
      </MemoryRouter>
    );
    expect(screen.getByText('Home')).toBeInTheDocument();
    expect(screen.getByText('Dashboard')).toBeInTheDocument();
    expect(screen.getByText('New Assessment')).toBeInTheDocument();
    expect(screen.getByText('Help Center')).toBeInTheDocument();
  });

  it('shows Admin link when user has admin role', () => {
    render(
      <MemoryRouter>
        <Sidebar {...defaultProps} />
      </MemoryRouter>
    );
    expect(screen.getByText('Admin')).toBeInTheDocument();
  });

  it('hides labels when collapsed', () => {
    render(
      <MemoryRouter>
        <Sidebar {...defaultProps} collapsed={true} />
      </MemoryRouter>
    );
    expect(screen.queryByText('Home')).not.toBeInTheDocument();
  });

  it('hides Admin and New Assessment for Reader role', () => {
    mockRbac = {
      canManageUsers: false,
      canCreateAssessment: false,
      canViewAssessment: true,
      privilegeLevel: 'reader' as const,
      isInitialized: true,
    };
    render(
      <MemoryRouter>
        <Sidebar {...defaultProps} />
      </MemoryRouter>
    );
    expect(screen.queryByText('Admin')).not.toBeInTheDocument();
    expect(screen.queryByText('New Assessment')).not.toBeInTheDocument();
    expect(screen.getByText('Home')).toBeInTheDocument();
    expect(screen.getByText('Dashboard')).toBeInTheDocument();
    expect(screen.getByText('Help Center')).toBeInTheDocument();
  });

  it('shows New Assessment but hides Admin for Contributor role', () => {
    mockRbac = {
      canManageUsers: false,
      canCreateAssessment: true,
      canViewAssessment: true,
      privilegeLevel: 'contributor' as const,
      isInitialized: true,
    };
    render(
      <MemoryRouter>
        <Sidebar {...defaultProps} />
      </MemoryRouter>
    );
    expect(screen.getByText('New Assessment')).toBeInTheDocument();
    expect(screen.queryByText('Admin')).not.toBeInTheDocument();
  });
});
