import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { MemoryRouter } from 'react-router-dom';
import SystemSetup from '../../../src/pages/SystemSetup';

const mockGetDatabaseStatus = vi.fn();
const mockSeedAll = vi.fn();
const mockSeedAssessmentTypes = vi.fn();
const mockSeedUIDefinitions = vi.fn();
const mockResetDefaults = vi.fn();

vi.mock('../../../src/api/admin', () => ({
  adminApi: {
    getDatabaseStatus: (...args: unknown[]) => mockGetDatabaseStatus(...args),
    seedAll: (...args: unknown[]) => mockSeedAll(...args),
    seedAssessmentTypes: (...args: unknown[]) => mockSeedAssessmentTypes(...args),
    seedUIDefinitions: (...args: unknown[]) => mockSeedUIDefinitions(...args),
    resetDefaults: (...args: unknown[]) => mockResetDefaults(...args),
  },
}));

const statusResponse = {
  mode: 'development',
  collections: {
    assessmentTypes: { count: 8 },
    assessments: { count: 12 },
    groups: { count: 3 },
    uiDefinitions: { count: 45 },
    schemas: { count: 10 },
  },
  discoveredTypes: ['coecheck', 'ghskills', 'appseskills'],
};

const seedResponse = {
  message: 'Seed completed',
  summary: { uiDefinitions: 45, schemas: 10, assessmentTypes: 8, mode: 'development' },
};

function renderPage() {
  return render(
    <MemoryRouter>
      <SystemSetup />
    </MemoryRouter>
  );
}

describe('SystemSetup', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockGetDatabaseStatus.mockResolvedValue(statusResponse);
    mockSeedAll.mockResolvedValue(seedResponse);
    mockSeedAssessmentTypes.mockResolvedValue(seedResponse);
    mockSeedUIDefinitions.mockResolvedValue(seedResponse);
    mockResetDefaults.mockResolvedValue(seedResponse);
  });

  it('renders the System Setup heading', async () => {
    renderPage();
    await waitFor(() => {
      expect(screen.getByText('System Setup')).toBeInTheDocument();
    });
  });

  it('displays database status with collection counts', async () => {
    renderPage();
    await waitFor(() => {
      expect(screen.getByText('8')).toBeInTheDocument();
      expect(screen.getByText('12')).toBeInTheDocument();
    });
  });

  it('shows discovered assessment types as chips', async () => {
    renderPage();
    await waitFor(() => {
      expect(screen.getByText('coecheck')).toBeInTheDocument();
      expect(screen.getByText('ghskills')).toBeInTheDocument();
    });
  });

  it('shows confirmation dialog when Seed Database is clicked', async () => {
    const user = userEvent.setup();
    renderPage();

    await waitFor(() => {
      expect(screen.getByText('Seed Database')).toBeInTheDocument();
    });

    await user.click(screen.getByRole('button', { name: /Seed Database/i }));

    await waitFor(() => {
      expect(screen.getByText(/This will seed all assessment types/)).toBeInTheDocument();
    });
  });

  it('calls seedAll API after confirmation', async () => {
    const user = userEvent.setup();
    renderPage();

    await waitFor(() => {
      expect(screen.getByText('Seed Database')).toBeInTheDocument();
    });

    await user.click(screen.getByRole('button', { name: /Seed Database/i }));

    await waitFor(() => {
      expect(screen.getByText(/This will seed all assessment types/)).toBeInTheDocument();
    });

    const dialog = screen.getByRole('dialog');
    const confirmBtn = within(dialog).getByRole('button', { name: /Confirm/i });
    await user.click(confirmBtn);

    await waitFor(() => {
      expect(mockSeedAll).toHaveBeenCalled();
    });
  });

  it('shows double confirmation for Reset to Defaults', async () => {
    const user = userEvent.setup();
    renderPage();

    await waitFor(() => {
      expect(screen.getByText('Reset to Defaults')).toBeInTheDocument();
    });

    await user.click(screen.getByRole('button', { name: /Reset to Defaults/i }));

    await waitFor(() => {
      expect(screen.getByText(/This will reset all data to default seed values/)).toBeInTheDocument();
    });

    const dialog = screen.getByRole('dialog');
    await user.click(within(dialog).getByRole('button', { name: /Confirm Reset/i }));

    await waitFor(() => {
      expect(screen.getByText(/This will reset ALL data to defaults/)).toBeInTheDocument();
    });
  });

  it('displays error message when database status fails', async () => {
    mockGetDatabaseStatus.mockRejectedValue(new Error('Connection failed'));
    renderPage();

    await waitFor(() => {
      expect(screen.getByText('Connection failed')).toBeInTheDocument();
    });
  });

  it('shows success alert after seed operation', async () => {
    const user = userEvent.setup();
    renderPage();

    await waitFor(() => {
      expect(screen.getByText('Seed Types')).toBeInTheDocument();
    });

    await user.click(screen.getByRole('button', { name: /Seed Types/i }));

    await waitFor(() => {
      expect(screen.getByRole('dialog')).toBeInTheDocument();
    });

    const dialog = screen.getByRole('dialog');
    await user.click(within(dialog).getByRole('button', { name: /Confirm/i }));

    await waitFor(() => {
      expect(screen.getByText(/Seed completed/)).toBeInTheDocument();
    });
  });
});
