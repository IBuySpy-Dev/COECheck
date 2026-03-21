import { render, screen, waitFor, within } from '@testing-library/react';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { MemoryRouter } from 'react-router-dom';
import ActivityLog from '../../../src/pages/ActivityLog';

const mockActivity = [
  { id: 'a1', userId: 'user-1', action: 'LOGIN', details: { displayName: 'Admin User' }, timestamp: '2024-06-01T14:30:00Z', correlationId: null, ip: null },
  { id: 'a2', userId: 'user-1', action: 'ROLE_CHANGE', details: { targetUserName: 'Reader', oldRole: 'Assessment.Reader', newRole: 'Assessment.Contributor' }, timestamp: '2024-05-15T10:00:00Z', correlationId: null, ip: null },
  { id: 'a3', userId: 'user-2', action: 'USER_REGISTER', details: { displayName: 'New User', email: 'new@test.com' }, timestamp: '2024-05-10T08:00:00Z', correlationId: null, ip: null },
];

const mockGetActivity = vi.fn().mockResolvedValue({ items: mockActivity, total: 3, page: 1, pageSize: 50, totalPages: 1 });

vi.mock('../../../src/api/admin-users', () => ({
  adminUsersApi: {
    getUsers: vi.fn().mockResolvedValue({ items: [], total: 0, page: 1, pageSize: 25, totalPages: 0 }),
    getActivity: (...args: unknown[]) => mockGetActivity(...args),
    updateRole: vi.fn(),
    updateStatus: vi.fn(),
  },
}));

describe('ActivityLog', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockGetActivity.mockResolvedValue({ items: mockActivity, total: 3, page: 1, pageSize: 50, totalPages: 1 });
  });

  it('renders the page title', async () => {
    render(<MemoryRouter><ActivityLog /></MemoryRouter>);
    await waitFor(() => {
      expect(screen.getByRole('heading', { name: 'Activity Log' })).toBeInTheDocument();
    });
  });

  it('renders activity records', async () => {
    render(<MemoryRouter><ActivityLog /></MemoryRouter>);
    await waitFor(() => {
      expect(screen.getByText('LOGIN')).toBeInTheDocument();
      expect(screen.getByText('ROLE CHANGE')).toBeInTheDocument();
      expect(screen.getByText('USER REGISTER')).toBeInTheDocument();
    });
  });

  it('renders table column headers', async () => {
    render(<MemoryRouter><ActivityLog /></MemoryRouter>);
    await waitFor(() => {
      const table = screen.getByRole('table');
      expect(within(table).getByText('Timestamp')).toBeInTheDocument();
      expect(within(table).getByText('Action')).toBeInTheDocument();
      expect(within(table).getByText('User ID')).toBeInTheDocument();
      expect(within(table).getByText('Details')).toBeInTheDocument();
    });
  });

  it('shows empty state when no activity', async () => {
    mockGetActivity.mockResolvedValue({ items: [], total: 0, page: 1, pageSize: 50, totalPages: 0 });
    render(<MemoryRouter><ActivityLog /></MemoryRouter>);
    await waitFor(() => {
      expect(screen.getByText('No activity records found')).toBeInTheDocument();
    });
  });

  it('renders filter controls', async () => {
    render(<MemoryRouter><ActivityLog /></MemoryRouter>);
    await waitFor(() => {
      expect(screen.getByPlaceholderText('Filter by user ID...')).toBeInTheDocument();
      expect(screen.getAllByText('Action Type').length).toBeGreaterThanOrEqual(1);
    });
  });

  it('displays activity details', async () => {
    render(<MemoryRouter><ActivityLog /></MemoryRouter>);
    await waitFor(() => {
      expect(screen.getByText(/Admin User logged in/)).toBeInTheDocument();
      expect(screen.getByText(/New User registered/)).toBeInTheDocument();
    });
  });

  it('shows error state', async () => {
    mockGetActivity.mockRejectedValue(new Error('Server error'));
    render(<MemoryRouter><ActivityLog /></MemoryRouter>);
    await waitFor(() => {
      expect(screen.getByText('Server error')).toBeInTheDocument();
    });
  });
});
