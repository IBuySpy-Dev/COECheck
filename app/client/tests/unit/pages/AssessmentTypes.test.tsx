import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, it, expect, vi } from 'vitest';
import { MemoryRouter } from 'react-router-dom';
import AssessmentTypes from '../../../src/pages/AssessmentTypes';

const mockGetAll = vi.fn();
const mockCreate = vi.fn();
const mockUpdate = vi.fn();
const mockPublish = vi.fn();
const mockUnpublish = vi.fn();
const mockDelete = vi.fn();
const mockSetDefault = vi.fn();

vi.mock('../../../src/api/types', () => ({
  assessmentTypeApi: {
    getAll: (...args: unknown[]) => mockGetAll(...args),
    create: (...args: unknown[]) => mockCreate(...args),
    update: (...args: unknown[]) => mockUpdate(...args),
    publish: (...args: unknown[]) => mockPublish(...args),
    unpublish: (...args: unknown[]) => mockUnpublish(...args),
    delete: (...args: unknown[]) => mockDelete(...args),
    setDefault: (...args: unknown[]) => mockSetDefault(...args),
  },
}));

let mockRbac = {
  canManageUsers: true,
  canDeleteAssessment: true,
  canCreateAssessment: true,
  privilegeLevel: 'admin' as const,
  isInitialized: true,
};

vi.mock('../../../src/hooks/useRbac', () => ({
  useRbac: () => mockRbac,
}));

const MOCK_TYPES = [
  { id: 'coecheck', title: 'COE Readiness', description: 'Test', isDefault: true, isActive: true, sections: [{ key: 'readiness', title: 'Readiness', description: '' }] },
  { id: 'draft-type', title: 'Draft Type', description: 'A draft', isDefault: false, isActive: false, sections: [] },
];

describe('AssessmentTypes', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockGetAll.mockResolvedValue(MOCK_TYPES);
    mockRbac = {
      canManageUsers: true,
      canDeleteAssessment: true,
      canCreateAssessment: true,
      privilegeLevel: 'admin' as const,
      isInitialized: true,
    };
  });

  // --- Positive Tests ---

  it('renders assessment types title and count', async () => {
    render(<MemoryRouter><AssessmentTypes /></MemoryRouter>);
    await waitFor(() => {
      expect(screen.getByText('Assessment Types')).toBeInTheDocument();
      expect(screen.getByText('2 assessment type(s) configured')).toBeInTheDocument();
    });
  });

  it('shows types in table', async () => {
    render(<MemoryRouter><AssessmentTypes /></MemoryRouter>);
    await waitFor(() => {
      expect(screen.getByText('COE Readiness')).toBeInTheDocument();
      expect(screen.getByText('Draft Type')).toBeInTheDocument();
    });
  });

  it('shows Published chip for active types', async () => {
    render(<MemoryRouter><AssessmentTypes /></MemoryRouter>);
    await waitFor(() => {
      expect(screen.getByText('Published')).toBeInTheDocument();
    });
  });

  it('shows Draft chip for inactive types', async () => {
    render(<MemoryRouter><AssessmentTypes /></MemoryRouter>);
    await waitFor(() => {
      expect(screen.getByText('Draft')).toBeInTheDocument();
    });
  });

  it('shows New Assessment Type button', async () => {
    render(<MemoryRouter><AssessmentTypes /></MemoryRouter>);
    await waitFor(() => {
      expect(screen.getByText('New Assessment Type')).toBeInTheDocument();
    });
  });

  it('opens create dialog on New button click', async () => {
    const user = userEvent.setup();
    render(<MemoryRouter><AssessmentTypes /></MemoryRouter>);
    await waitFor(() => screen.getByText('New Assessment Type'));
    await user.click(screen.getByText('New Assessment Type'));
    expect(screen.getByText('New Assessment Type', { selector: 'h2' })).toBeInTheDocument();
    expect(screen.getByLabelText('Title *')).toBeInTheDocument();
  });

  it('create button is disabled when title is empty', async () => {
    const user = userEvent.setup();
    render(<MemoryRouter><AssessmentTypes /></MemoryRouter>);
    await waitFor(() => screen.getByText('New Assessment Type'));
    await user.click(screen.getByText('New Assessment Type'));
    const createBtn = screen.getByRole('button', { name: 'Create' });
    expect(createBtn).toBeDisabled();
  });

  it('calls create API with form data', async () => {
    mockCreate.mockResolvedValue({ id: 'new-type', title: 'New Type' });
    const user = userEvent.setup();
    render(<MemoryRouter><AssessmentTypes /></MemoryRouter>);
    await waitFor(() => screen.getByText('New Assessment Type'));
    await user.click(screen.getByText('New Assessment Type'));
    await user.type(screen.getByLabelText('Title *'), 'New Type');
    await user.click(screen.getByRole('button', { name: 'Create' }));
    await waitFor(() => {
      expect(mockCreate).toHaveBeenCalledWith(expect.objectContaining({ title: 'New Type' }));
    });
  });

  it('shows default star icon for default type', async () => {
    render(<MemoryRouter><AssessmentTypes /></MemoryRouter>);
    await waitFor(() => {
      expect(screen.getByText('COE Readiness')).toBeInTheDocument();
    });
    // The star tooltip is "Default assessment type"
    expect(screen.getByLabelText('Default assessment type')).toBeInTheDocument();
  });

  it('shows empty state with CTA when no types', async () => {
    mockGetAll.mockResolvedValue([]);
    render(<MemoryRouter><AssessmentTypes /></MemoryRouter>);
    await waitFor(() => {
      expect(screen.getByText('No assessment types found.')).toBeInTheDocument();
      expect(screen.getByText('Create your first assessment type')).toBeInTheDocument();
    });
  });

  // --- Negative Tests ---

  it('shows error alert when API fails to load', async () => {
    mockGetAll.mockRejectedValue(new Error('Network error'));
    render(<MemoryRouter><AssessmentTypes /></MemoryRouter>);
    await waitFor(() => {
      expect(screen.getByText('Network error')).toBeInTheDocument();
    });
  });

  it('shows error when create fails', async () => {
    mockCreate.mockRejectedValue(new Error('Duplicate ID'));
    const user = userEvent.setup();
    render(<MemoryRouter><AssessmentTypes /></MemoryRouter>);
    await waitFor(() => screen.getByText('New Assessment Type'));
    await user.click(screen.getByText('New Assessment Type'));
    await user.type(screen.getByLabelText('Title *'), 'Test');
    await user.click(screen.getByRole('button', { name: 'Create' }));
    await waitFor(() => {
      expect(screen.getByText('Duplicate ID')).toBeInTheDocument();
    });
  });

  it('shows loading spinner while fetching', () => {
    mockGetAll.mockReturnValue(new Promise(() => {})); // never resolves
    render(<MemoryRouter><AssessmentTypes /></MemoryRouter>);
    expect(screen.getByText('Loading assessment types...')).toBeInTheDocument();
  });

  // --- RBAC Tests ---

  it('hides admin actions when user lacks manage permission', async () => {
    mockRbac = {
      canManageUsers: false,
      canDeleteAssessment: false,
      canCreateAssessment: false,
      privilegeLevel: 'reader' as const,
      isInitialized: true,
    };
    render(<MemoryRouter><AssessmentTypes /></MemoryRouter>);
    await waitFor(() => {
      expect(screen.getByText('COE Readiness')).toBeInTheDocument();
    });
    // New Assessment Type button should be hidden
    expect(screen.queryByRole('button', { name: /New Assessment Type/i })).not.toBeInTheDocument();
    // Actions column header should be hidden
    expect(screen.queryByText('Actions')).not.toBeInTheDocument();
  });
});
