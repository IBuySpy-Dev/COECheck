import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { MemoryRouter } from 'react-router-dom';
import UserManagement from '../../../src/pages/UserManagement';

const mockUsers = [
  { id: '1', displayName: 'Admin User', email: 'admin@test.com', role: 'Assessment.Admin', status: 'active', firstLogin: '2024-01-01T00:00:00Z', lastLogin: '2024-06-01T12:00:00Z', created: '2024-01-01T00:00:00Z' },
  { id: '2', displayName: 'Reader User', email: 'reader@test.com', role: 'Assessment.Reader', status: 'active', firstLogin: '2024-02-01T00:00:00Z', lastLogin: '2024-05-15T09:00:00Z', created: '2024-02-01T00:00:00Z' },
  { id: '3', displayName: 'Inactive User', email: 'inactive@test.com', role: 'Assessment.Reader', status: 'inactive', firstLogin: '2024-03-01T00:00:00Z', lastLogin: '2024-04-01T10:00:00Z', created: '2024-03-01T00:00:00Z' },
];

const mockGetUsers = vi.fn().mockResolvedValue({ items: mockUsers, total: 3, page: 1, pageSize: 25, totalPages: 1 });
const mockUpdateRole = vi.fn().mockResolvedValue(mockUsers[1]);
const mockUpdateStatus = vi.fn().mockResolvedValue(mockUsers[2]);

vi.mock('../../../src/api/admin-users', () => ({
  adminUsersApi: {
    getUsers: (...args: unknown[]) => mockGetUsers(...args),
    updateRole: (...args: unknown[]) => mockUpdateRole(...args),
    updateStatus: (...args: unknown[]) => mockUpdateStatus(...args),
    getActivity: vi.fn().mockResolvedValue({ items: [], total: 0, page: 1, pageSize: 50, totalPages: 0 }),
  },
}));

describe('UserManagement', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockGetUsers.mockResolvedValue({ items: mockUsers, total: 3, page: 1, pageSize: 25, totalPages: 1 });
  });

  it('renders the page title', async () => {
    render(<MemoryRouter><UserManagement /></MemoryRouter>);
    await waitFor(() => {
      expect(screen.getByRole('heading', { name: 'User Management' })).toBeInTheDocument();
    });
  });

  it('renders user table with data', async () => {
    render(<MemoryRouter><UserManagement /></MemoryRouter>);
    await waitFor(() => {
      expect(screen.getByText('Admin User')).toBeInTheDocument();
      expect(screen.getByText('admin@test.com')).toBeInTheDocument();
      expect(screen.getByText('Reader User')).toBeInTheDocument();
      expect(screen.getByText('reader@test.com')).toBeInTheDocument();
    });
  });

  it('shows empty state when no users', async () => {
    mockGetUsers.mockResolvedValue({ items: [], total: 0, page: 1, pageSize: 25, totalPages: 0 });
    render(<MemoryRouter><UserManagement /></MemoryRouter>);
    await waitFor(() => {
      expect(screen.getByText('No users found')).toBeInTheDocument();
    });
  });

  it('renders search input', async () => {
    render(<MemoryRouter><UserManagement /></MemoryRouter>);
    await waitFor(() => {
      expect(screen.getByPlaceholderText('Search users by name or email...')).toBeInTheDocument();
    });
  });

  it('calls API with search parameter when searching', async () => {
    const user = userEvent.setup();
    render(<MemoryRouter><UserManagement /></MemoryRouter>);

    await waitFor(() => {
      expect(screen.getByText('Admin User')).toBeInTheDocument();
    });

    const searchInput = screen.getByPlaceholderText('Search users by name or email...');
    await user.type(searchInput, 'admin');

    await waitFor(() => {
      expect(mockGetUsers).toHaveBeenCalledWith(
        expect.objectContaining({ search: 'admin' })
      );
    });
  });

  it('displays user status chips', async () => {
    render(<MemoryRouter><UserManagement /></MemoryRouter>);
    await waitFor(() => {
      const activeChips = screen.getAllByText('active');
      expect(activeChips.length).toBeGreaterThanOrEqual(1);
      expect(screen.getByText('inactive')).toBeInTheDocument();
    });
  });

  it('renders table column headers', async () => {
    render(<MemoryRouter><UserManagement /></MemoryRouter>);
    await waitFor(() => {
      const table = screen.getByRole('table');
      expect(within(table).getByText('Name')).toBeInTheDocument();
      expect(within(table).getByText('Email')).toBeInTheDocument();
      expect(within(table).getByText('Role')).toBeInTheDocument();
      expect(within(table).getByText('Status')).toBeInTheDocument();
      expect(within(table).getByText('Last Login')).toBeInTheDocument();
    });
  });

  it('shows error state', async () => {
    mockGetUsers.mockRejectedValue(new Error('Network error'));
    render(<MemoryRouter><UserManagement /></MemoryRouter>);
    await waitFor(() => {
      expect(screen.getByText('Network error')).toBeInTheDocument();
    });
  });
});
