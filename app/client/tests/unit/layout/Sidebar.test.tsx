import { render, screen } from '@testing-library/react';
import { describe, it, expect, vi } from 'vitest';
import { MemoryRouter } from 'react-router-dom';
import Sidebar from '../../../src/components/layout/Sidebar';

vi.mock('../../../src/hooks/useRbac', () => ({
  useRbac: () => ({
    canManageUsers: true,
    canViewAssessment: true,
    privilegeLevel: 'admin',
    isInitialized: true,
  }),
}));

describe('Sidebar', () => {
  const defaultProps = {
    open: true,
    collapsed: false,
    isMobile: false,
    onClose: vi.fn(),
  };

  it('renders navigation items', () => {
    render(
      <MemoryRouter>
        <Sidebar {...defaultProps} />
      </MemoryRouter>
    );
    expect(screen.getByText('Home')).toBeInTheDocument();
    expect(screen.getByText('Dashboard')).toBeInTheDocument();
    expect(screen.getByText('New Assessment')).toBeInTheDocument();
    expect(screen.getByText('Help')).toBeInTheDocument();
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
});
