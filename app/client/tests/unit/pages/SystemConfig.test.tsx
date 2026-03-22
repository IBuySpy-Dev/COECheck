import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { MemoryRouter } from 'react-router-dom';
import SystemConfig from '../../../src/pages/SystemConfig';

const mockGetConfig = vi.fn();
const mockUpdateConfig = vi.fn();
const mockUpdateSection = vi.fn();

vi.mock('../../../src/api/admin-config', () => ({
  adminConfigApi: {
    getConfig: (...args: unknown[]) => mockGetConfig(...args),
    updateConfig: (...args: unknown[]) => mockUpdateConfig(...args),
    getSection: vi.fn(),
    updateSection: (...args: unknown[]) => mockUpdateSection(...args),
  },
}));

const configResponse = {
  display: {
    appName: 'NextRung',
    tagline: 'Maturity Assessment Platform',
    logoUrl: '',
    primaryColor: '#1976d2',
    defaultViewMode: 'card',
  },
  features: {
    enableAIAssistant: false,
    enableGroupAssessments: false,
    enableExport: true,
    enablePrintPreview: true,
    maxAssessmentsPerUser: 0,
  },
  assessment: {
    defaultLevelDisplay: 'descriptive',
    showScoreNumbers: true,
    allowSelfAssessment: true,
    requireApproval: false,
  },
};

function renderPage() {
  return render(
    <MemoryRouter>
      <SystemConfig />
    </MemoryRouter>,
  );
}

describe('SystemConfig', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockGetConfig.mockResolvedValue(configResponse);
    mockUpdateConfig.mockResolvedValue({ message: 'Configuration updated', config: configResponse });
    mockUpdateSection.mockResolvedValue({ message: 'Section updated', section: {} });
  });

  it('renders the System Configuration heading', async () => {
    renderPage();
    await waitFor(() => {
      expect(screen.getByText('System Configuration')).toBeInTheDocument();
    });
  });

  it('renders all three tabs', async () => {
    renderPage();
    await waitFor(() => {
      expect(screen.getByRole('tab', { name: /Display/i })).toBeInTheDocument();
      expect(screen.getByRole('tab', { name: /Features/i })).toBeInTheDocument();
      expect(screen.getByRole('tab', { name: /Assessment/i })).toBeInTheDocument();
    });
  });

  it('shows display settings by default', async () => {
    renderPage();
    await waitFor(() => {
      expect(screen.getByLabelText('Application Name')).toBeInTheDocument();
      expect(screen.getByLabelText('Tagline')).toBeInTheDocument();
    });
  });

  it('switches to Features tab and shows toggles', async () => {
    const user = userEvent.setup();
    renderPage();

    await waitFor(() => {
      expect(screen.getByRole('tab', { name: /Features/i })).toBeInTheDocument();
    });

    await user.click(screen.getByRole('tab', { name: /Features/i }));

    await waitFor(() => {
      expect(screen.getByLabelText('Enable AI Assistant')).toBeInTheDocument();
      expect(screen.getByLabelText('Enable Export')).toBeInTheDocument();
    });
  });

  it('toggles a feature flag', async () => {
    const user = userEvent.setup();
    renderPage();

    await waitFor(() => {
      expect(screen.getByRole('tab', { name: /Features/i })).toBeInTheDocument();
    });

    await user.click(screen.getByRole('tab', { name: /Features/i }));

    await waitFor(() => {
      expect(screen.getByLabelText('Enable AI Assistant')).toBeInTheDocument();
    });

    const toggle = screen.getByLabelText('Enable AI Assistant');
    await user.click(toggle);

    // The checkbox within the switch should now be checked
    const checkbox = toggle.querySelector('input[type="checkbox"]') || toggle;
    expect(checkbox).toBeChecked();
  });

  it('saves configuration for current section', async () => {
    const user = userEvent.setup();
    renderPage();

    await waitFor(() => {
      expect(screen.getByRole('button', { name: /Save Display/i })).toBeInTheDocument();
    });

    await user.click(screen.getByRole('button', { name: /Save Display/i }));

    await waitFor(() => {
      expect(mockUpdateSection).toHaveBeenCalledWith('display', expect.objectContaining({
        appName: 'NextRung',
      }));
    });
  });

  it('shows success message after saving', async () => {
    const user = userEvent.setup();
    renderPage();

    await waitFor(() => {
      expect(screen.getByRole('button', { name: /Save Display/i })).toBeInTheDocument();
    });

    await user.click(screen.getByRole('button', { name: /Save Display/i }));

    await waitFor(() => {
      expect(screen.getByText(/Display settings saved successfully/i)).toBeInTheDocument();
    });
  });

  it('shows reset confirmation dialog', async () => {
    const user = userEvent.setup();
    renderPage();

    await waitFor(() => {
      expect(screen.getByRole('button', { name: /Reset to Defaults/i })).toBeInTheDocument();
    });

    await user.click(screen.getByRole('button', { name: /Reset to Defaults/i }));

    await waitFor(() => {
      expect(screen.getByText(/This will reset all configuration sections/i)).toBeInTheDocument();
    });
  });

  it('resets config to defaults after confirmation', async () => {
    const user = userEvent.setup();
    renderPage();

    await waitFor(() => {
      expect(screen.getByRole('button', { name: /Reset to Defaults/i })).toBeInTheDocument();
    });

    await user.click(screen.getByRole('button', { name: /Reset to Defaults/i }));

    await waitFor(() => {
      expect(screen.getByRole('dialog')).toBeInTheDocument();
    });

    await user.click(screen.getByRole('button', { name: /Reset All Settings/i }));

    await waitFor(() => {
      expect(mockUpdateConfig).toHaveBeenCalled();
    });
  });

  it('displays error when config load fails', async () => {
    mockGetConfig.mockRejectedValue(new Error('Network error'));
    renderPage();

    await waitFor(() => {
      expect(screen.getByText('Network error')).toBeInTheDocument();
    });
  });

  it('switches to Assessment tab and shows settings', async () => {
    const user = userEvent.setup();
    renderPage();

    await waitFor(() => {
      expect(screen.getByRole('tab', { name: /Assessment/i })).toBeInTheDocument();
    });

    await user.click(screen.getByRole('tab', { name: /Assessment/i }));

    await waitFor(() => {
      expect(screen.getByLabelText('Show Score Numbers')).toBeInTheDocument();
      expect(screen.getByLabelText('Allow Self Assessment')).toBeInTheDocument();
      expect(screen.getByLabelText('Require Approval')).toBeInTheDocument();
    });
  });
});
