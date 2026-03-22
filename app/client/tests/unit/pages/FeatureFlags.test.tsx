import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { MemoryRouter } from 'react-router-dom';
import { FeatureFlagProvider } from '../../../src/contexts/FeatureFlagContext';
import FeatureFlags from '../../../src/pages/FeatureFlags';

const mockGetFlags = vi.fn();
const mockGetAdminFlags = vi.fn();
const mockUpdateFlag = vi.fn();

vi.mock('../../../src/api/feature-flags', () => ({
  featureFlagApi: {
    getFlags: (...args: unknown[]) => mockGetFlags(...args),
    getAdminFlags: (...args: unknown[]) => mockGetAdminFlags(...args),
    updateFlag: (...args: unknown[]) => mockUpdateFlag(...args),
  },
}));

const MOCK_FLAGS_CONFIG = {
  flags: {
    'user-management': { enabled: true, status: 'experimental', label: 'User Management' },
    'authoring-toolkit': { enabled: true, status: 'preview', label: 'Authoring Toolkit' },
    'excel-import': { enabled: false, status: 'hidden', label: 'Excel/CSV Import' },
  },
};

function renderPage() {
  return render(
    <MemoryRouter>
      <FeatureFlagProvider>
        <FeatureFlags />
      </FeatureFlagProvider>
    </MemoryRouter>,
  );
}

describe('FeatureFlags', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockGetFlags.mockResolvedValue([]);
    mockGetAdminFlags.mockResolvedValue(MOCK_FLAGS_CONFIG);
    mockUpdateFlag.mockResolvedValue({ message: 'Updated', flag: {} });
  });

  it('renders the Feature Flags heading', async () => {
    renderPage();
    await waitFor(() => {
      expect(screen.getByRole('heading', { name: 'Feature Flags' })).toBeInTheDocument();
    });
  });

  it('renders flag table with all flags', async () => {
    renderPage();
    await waitFor(() => {
      expect(screen.getByText('user-management')).toBeInTheDocument();
      expect(screen.getByText('authoring-toolkit')).toBeInTheDocument();
      expect(screen.getByText('excel-import')).toBeInTheDocument();
    });
  });

  it('renders flag labels', async () => {
    renderPage();
    await waitFor(() => {
      expect(screen.getByText('User Management')).toBeInTheDocument();
      expect(screen.getByText('Authoring Toolkit')).toBeInTheDocument();
      expect(screen.getByText('Excel/CSV Import')).toBeInTheDocument();
    });
  });

  it('renders status chips for each flag', async () => {
    renderPage();
    await waitFor(() => {
      expect(screen.getByText('Experimental')).toBeInTheDocument();
    });
  });

  it('toggles a flag when switch is clicked', async () => {
    const user = userEvent.setup();
    renderPage();
    await waitFor(() => {
      expect(screen.getByText('user-management')).toBeInTheDocument();
    });

    // Find the MUI Switch inputs
    const switches = screen.getAllByRole('switch');
    await user.click(switches[0]);

    await waitFor(() => {
      expect(mockUpdateFlag).toHaveBeenCalledWith('user-management', { enabled: false });
    });
  });

  it('shows success snackbar after toggling', async () => {
    const user = userEvent.setup();
    renderPage();
    await waitFor(() => {
      expect(screen.getByText('user-management')).toBeInTheDocument();
    });

    const switches = screen.getAllByRole('switch');
    await user.click(switches[0]);

    await waitFor(() => {
      expect(screen.getByText(/Flag "user-management" disabled/)).toBeInTheDocument();
    });
  });

  it('shows error when load fails', async () => {
    mockGetAdminFlags.mockRejectedValue(new Error('Network error'));
    renderPage();
    await waitFor(() => {
      expect(screen.getByText('Network error')).toBeInTheDocument();
    });
  });

  it('renders description text', async () => {
    renderPage();
    await waitFor(() => {
      expect(screen.getByText(/Enable or disable features/)).toBeInTheDocument();
    });
  });
});
