import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { MemoryRouter } from 'react-router-dom';
import GroupMappings from '../../../src/pages/GroupMappings';

const mockMappings = [
  { groupId: '00000000-0000-0000-0000-000000000001', groupName: 'Milepost Admins', role: 'Assessment.Admin', description: 'Admin group' },
  { groupId: '00000000-0000-0000-0000-000000000002', groupName: 'Milepost Contributors', role: 'Assessment.Contributor', description: '' },
  { groupId: '00000000-0000-0000-0000-000000000003', groupName: 'Milepost Readers', role: 'Assessment.Reader', description: 'Read-only access' },
];

const mockSettings = {
  enabled: true,
  source: 'groups' as const,
  fallbackToDirectRoles: true,
};

const mockGetAll = vi.fn();
const mockCreate = vi.fn();
const mockUpdate = vi.fn();
const mockRemove = vi.fn();
const mockGetSettings = vi.fn();
const mockUpdateSettings = vi.fn();

vi.mock('../../../src/api/group-mappings', () => ({
  groupMappingsApi: {
    getAll: (...args: unknown[]) => mockGetAll(...args),
    create: (...args: unknown[]) => mockCreate(...args),
    update: (...args: unknown[]) => mockUpdate(...args),
    remove: (...args: unknown[]) => mockRemove(...args),
    getSettings: (...args: unknown[]) => mockGetSettings(...args),
    updateSettings: (...args: unknown[]) => mockUpdateSettings(...args),
  },
}));

function renderPage() {
  return render(
    <MemoryRouter>
      <GroupMappings />
    </MemoryRouter>,
  );
}

describe('GroupMappings', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockGetAll.mockResolvedValue({ mappings: mockMappings, settings: mockSettings });
    mockCreate.mockResolvedValue(mockMappings[0]);
    mockUpdateSettings.mockResolvedValue(mockSettings);
    mockRemove.mockResolvedValue({});
  });

  it('renders the page heading and status badge', async () => {
    renderPage();
    await waitFor(() => {
      expect(screen.getByRole('heading', { name: 'Group-Role Mappings' })).toBeInTheDocument();
      expect(screen.getByText('Experimental')).toBeInTheDocument();
    });
  });

  it('renders mapping table with data from API', async () => {
    renderPage();
    await waitFor(() => {
      expect(screen.getByText('Milepost Admins')).toBeInTheDocument();
      expect(screen.getByText('Milepost Contributors')).toBeInTheDocument();
      expect(screen.getByText('Milepost Readers')).toBeInTheDocument();
    });

    // Check roles are displayed (use getAllByText since "Admin" appears in breadcrumb too)
    const table = screen.getByRole('table');
    expect(within(table).getByText('Admin')).toBeInTheDocument();
    expect(within(table).getByText('Contributor')).toBeInTheDocument();
    expect(within(table).getByText('Reader')).toBeInTheDocument();
  });

  it('shows empty state when no mappings exist', async () => {
    mockGetAll.mockResolvedValue({ mappings: [], settings: mockSettings });
    renderPage();
    await waitFor(() => {
      expect(screen.getByText(/No group mappings configured/)).toBeInTheDocument();
    });
  });

  it('shows add mapping dialog on button click', async () => {
    const user = userEvent.setup();
    renderPage();
    await waitFor(() => {
      expect(screen.getByText('Milepost Admins')).toBeInTheDocument();
    });

    await user.click(screen.getByRole('button', { name: /Add Mapping/i }));

    await waitFor(() => {
      expect(screen.getByText('Add Group Mapping')).toBeInTheDocument();
      expect(screen.getByLabelText(/Group ID/i)).toBeInTheDocument();
      expect(screen.getByLabelText(/Group Name/i)).toBeInTheDocument();
    });
  });

  it('validates group ID format (UUID)', async () => {
    const user = userEvent.setup();
    renderPage();
    await waitFor(() => {
      expect(screen.getByText('Milepost Admins')).toBeInTheDocument();
    });

    await user.click(screen.getByRole('button', { name: /Add Mapping/i }));
    await waitFor(() => {
      expect(screen.getByText('Add Group Mapping')).toBeInTheDocument();
    });

    // Fill in invalid UUID and group name using the input elements directly
    const dialog = screen.getByRole('dialog');
    const inputs = within(dialog).getAllByRole('textbox');
    // inputs[0] = Group ID, inputs[1] = Group Name
    await user.type(inputs[0], 'not-a-uuid');
    await user.type(inputs[1], 'Test Group');

    // Click save
    const addButton = within(dialog).getByRole('button', { name: 'Add' });
    await user.click(addButton);

    await waitFor(() => {
      expect(screen.getByText('Must be a valid UUID format')).toBeInTheDocument();
    });
  }, 15000);

  it('settings toggle updates via API', async () => {
    const user = userEvent.setup();
    renderPage();
    await waitFor(() => {
      expect(screen.getByText('Milepost Admins')).toBeInTheDocument();
    });

    // Toggle fallback switch (MUI Switch uses role="switch")
    const switches = screen.getAllByRole('switch');
    await user.click(switches[0]);

    await waitFor(() => {
      expect(mockUpdateSettings).toHaveBeenCalledWith(
        expect.objectContaining({ fallbackToDirectRoles: false }),
      );
    });
  });

  it('delete shows confirmation dialog', async () => {
    const user = userEvent.setup();
    renderPage();
    await waitFor(() => {
      expect(screen.getByText('Milepost Admins')).toBeInTheDocument();
    });

    const deleteButtons = screen.getAllByLabelText('Delete mapping');
    await user.click(deleteButtons[0]);

    await waitFor(() => {
      expect(screen.getByText('Delete Group Mapping')).toBeInTheDocument();
      expect(screen.getByText(/Are you sure you want to delete/)).toBeInTheDocument();
    });
  });

  it('handles API errors with snackbar', async () => {
    mockGetAll.mockRejectedValue(new Error('Network error'));
    renderPage();
    await waitFor(() => {
      expect(screen.getByText('Network error')).toBeInTheDocument();
    });
  });

  it('renders table column headers', async () => {
    renderPage();
    await waitFor(() => {
      const table = screen.getByRole('table');
      expect(within(table).getByText('Group ID')).toBeInTheDocument();
      expect(within(table).getByText('Group Name')).toBeInTheDocument();
      expect(within(table).getByText('Role')).toBeInTheDocument();
      expect(within(table).getByText('Description')).toBeInTheDocument();
      expect(within(table).getByText('Actions')).toBeInTheDocument();
    });
  });

  it('renders settings section with radio buttons', async () => {
    renderPage();
    await waitFor(() => {
      expect(screen.getByText('Settings')).toBeInTheDocument();
      expect(screen.getByLabelText('Entra Groups')).toBeInTheDocument();
      expect(screen.getByLabelText('Direct App Roles')).toBeInTheDocument();
    });
  });

  it('renders info banner about Entra ID', async () => {
    renderPage();
    await waitFor(() => {
      expect(screen.getByText(/Roles are derived from Entra ID security group membership/)).toBeInTheDocument();
    });
  });
});
