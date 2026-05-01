import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import AssessmentTypeEditor from '../../../src/pages/AssessmentTypeEditor';

const mockGetDraft = vi.fn();
const mockCreate = vi.fn();
const mockUpdate = vi.fn();
const mockPublish = vi.fn();

vi.mock('../../../src/api/types', () => ({
  assessmentTypeAuthoringApi: {
    getDraft: (...args: unknown[]) => mockGetDraft(...args),
    create: (...args: unknown[]) => mockCreate(...args),
    update: (...args: unknown[]) => mockUpdate(...args),
    publish: (...args: unknown[]) => mockPublish(...args),
    delete: vi.fn(),
    addSection: vi.fn(),
    updateSection: vi.fn(),
    deleteSection: vi.fn(),
    addQuestion: vi.fn(),
    updateQuestion: vi.fn(),
    deleteQuestion: vi.fn(),
  },
  assessmentTypeApi: {
    getAll: vi.fn().mockResolvedValue([]),
  },
}));

vi.mock('../../../src/hooks/useRbac', () => ({
  useRbac: () => ({
    canManageUsers: true,
    canDeleteAssessment: true,
    canCreateAssessment: true,
    privilegeLevel: 'admin' as const,
    isInitialized: true,
  }),
}));

const MOCK_DRAFT = {
  id: 'test-type',
  title: 'Test Assessment',
  description: 'A test assessment type',
  icon: '',
  isActive: false,
  isDefault: false,
  status: 'draft',
  sections: [
    {
      key: 'section_one',
      title: 'Section One',
      description: 'First section',
      questionKeys: ['q1'],
    },
  ],
  schema: {
    version: 1,
    scoring: {
      scale: { min: 100, max: 400, divideBy: 1 },
      labels: {
        '100': 'Ad Hoc (L100)',
        '200': 'Establishing (L200)',
        '300': 'Optimizing (L300)',
        '400': 'Leading (L400)',
      },
    },
    values: {
      q1: {
        name: 'Question One',
        description: 'First question',
        level_100: { value: 100, description: 'Basic', suggestedActions: [], resources: [] },
        level_200: { value: 200, description: 'Intermediate', suggestedActions: [], resources: [] },
        level_300: { value: 300, description: 'Advanced', suggestedActions: [], resources: [] },
        level_400: { value: 400, description: 'Expert', suggestedActions: [], resources: [] },
      },
    },
  },
};

function renderEditor(id?: string) {
  const path = id ? `/admin/assessment-types/${id}/edit` : '/admin/assessment-types/new';
  const routePath = id ? '/admin/assessment-types/:id/edit' : '/admin/assessment-types/new';
  return render(
    <MemoryRouter initialEntries={[path]}>
      <Routes>
        <Route path={routePath} element={<AssessmentTypeEditor />} />
        <Route path="/admin/types" element={<div>Types List</div>} />
      </Routes>
    </MemoryRouter>
  );
}

describe('AssessmentTypeEditor', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockGetDraft.mockResolvedValue({ ...MOCK_DRAFT });
    mockCreate.mockResolvedValue({ id: 'new-type', title: 'New Type' });
    mockUpdate.mockResolvedValue({ ...MOCK_DRAFT });
    mockPublish.mockResolvedValue({ ...MOCK_DRAFT, isActive: true, status: 'active', versionHistory: [] });
  });

  // --- Rendering ---

  it('renders new assessment type form', async () => {
    renderEditor();
    expect(screen.getByText('New Assessment Type')).toBeInTheDocument();
    expect(screen.getByText('Save Draft')).toBeInTheDocument();
  });

  it('renders edit form with loaded data', async () => {
    renderEditor('test-type');
    await waitFor(() => {
      expect(screen.getByText(/Edit: Test Assessment/)).toBeInTheDocument();
    });
    expect(mockGetDraft).toHaveBeenCalledWith('test-type');
  });

  it('shows loading spinner while fetching', () => {
    mockGetDraft.mockReturnValue(new Promise(() => {}));
    renderEditor('test-type');
    expect(screen.getByText('Loading assessment type...')).toBeInTheDocument();
  });

  it('shows error when load fails', async () => {
    mockGetDraft.mockRejectedValue(new Error('Not found'));
    renderEditor('test-type');
    await waitFor(() => {
      expect(screen.getByText('Not found')).toBeInTheDocument();
    });
  });

  it('shows draft status chip', async () => {
    renderEditor('test-type');
    await waitFor(() => {
      expect(screen.getByText('Draft')).toBeInTheDocument();
    });
  });

  it('shows section and question counts', async () => {
    renderEditor('test-type');
    await waitFor(() => {
      expect(screen.getByText(/1 section\(s\) · 1 question\(s\)/)).toBeInTheDocument();
    });
  });

  // --- Section Management ---

  it('adds a section via dialog', async () => {
    const user = userEvent.setup();
    renderEditor();
    // Switch to Sections tab
    await user.click(screen.getByText('Sections & Questions'));
    await user.click(screen.getByText('Add your first section'));
    await user.type(screen.getByLabelText('Section Title *'), 'My Section');
    await user.click(screen.getByRole('button', { name: 'Add' }));
    await waitFor(() => {
      expect(screen.getByText('My Section')).toBeInTheDocument();
    });
  });

  it('displays existing sections in edit mode', async () => {
    renderEditor('test-type');
    await waitFor(() => screen.getByText(/Edit: Test Assessment/));
    await userEvent.setup().click(screen.getByText('Sections & Questions'));
    await waitFor(() => {
      expect(screen.getByText('Section One')).toBeInTheDocument();
    });
  });

  // --- Question Management ---

  it('adds a question to a section', async () => {
    const user = userEvent.setup();
    renderEditor('test-type');
    await waitFor(() => screen.getByText(/Edit: Test Assessment/));
    await user.click(screen.getByText('Sections & Questions'));
    // Wait for section content including Add Question button
    const addQuestionBtn = await screen.findByRole('button', { name: /Add Question/i });
    await user.click(addQuestionBtn);
    // Wait for dialog to open
    const dialog = await screen.findByRole('dialog', { name: /Add Question/i });
    const nameInput = within(dialog).getByLabelText(/Question Name/i);
    await user.type(nameInput, 'New Question');
    // Find the dialog's Add button (distinct from the Add Section dialog button)
    const dialogAddButton = within(dialog).getByRole('button', { name: /^Add$/ });
    await user.click(dialogAddButton);
    // Verify new question appears in the section
    await waitFor(() => {
      expect(screen.getByText('New Question')).toBeInTheDocument();
    });
  }, 20000);

  it('displays existing questions with rubric levels', async () => {
    renderEditor('test-type');
    await waitFor(() => screen.getByText(/Edit: Test Assessment/));
    await userEvent.setup().click(screen.getByText('Sections & Questions'));
    await waitFor(() => {
      expect(screen.getByText('Question One')).toBeInTheDocument();
      expect(screen.getByText('Rubric Levels')).toBeInTheDocument();
    });
  });

  // --- Save Draft ---

  it('saves draft on Save Draft click', async () => {
    const user = userEvent.setup();
    renderEditor('test-type');
    await waitFor(() => screen.getByText(/Edit: Test Assessment/));
    await user.click(screen.getByText('Save Draft'));
    await waitFor(() => {
      expect(mockUpdate).toHaveBeenCalledWith('test-type', expect.objectContaining({
        title: 'Test Assessment',
      }));
    });
  });

  it('shows success message after saving', async () => {
    const user = userEvent.setup();
    renderEditor('test-type');
    await waitFor(() => screen.getByText(/Edit: Test Assessment/));
    await user.click(screen.getByText('Save Draft'));
    await waitFor(() => {
      expect(screen.getByText('Draft saved')).toBeInTheDocument();
    });
  });

  it('disables save button when title is empty', async () => {
    const user = userEvent.setup();
    renderEditor('test-type');
    await waitFor(() => screen.getByText(/Edit: Test Assessment/));
    // Clear the title - find the Title input in the Metadata tab
    const titleInput = screen.getByDisplayValue('Test Assessment');
    await user.clear(titleInput);
    expect(screen.getByText('Save Draft').closest('button')).toBeDisabled();
  });

  // --- Publish ---

  it('publishes assessment type', async () => {
    const user = userEvent.setup();
    renderEditor('test-type');
    await waitFor(() => screen.getByText(/Edit: Test Assessment/));
    // Click toolbar Publish button to open the confirmation dialog
    await user.click(screen.getByText('Publish'));
    // Wait for the dialog to appear, then click the dialog's Publish button
    const dialog = await screen.findByRole('dialog');
    const dialogPublishBtn = dialog.querySelector('button[class*="contained"]') as HTMLElement;
    await user.click(dialogPublishBtn);
    await waitFor(() => {
      expect(mockUpdate).toHaveBeenCalled();
      expect(mockPublish).toHaveBeenCalledWith('test-type', undefined);
    });
  });

  it('shows success message after publishing', async () => {
    const user = userEvent.setup();
    renderEditor('test-type');
    await waitFor(() => screen.getByText(/Edit: Test Assessment/));
    // Click toolbar Publish button to open the confirmation dialog
    await user.click(screen.getByText('Publish'));
    // Wait for the dialog to appear, then click the dialog's Publish button
    const dialog = await screen.findByRole('dialog');
    const dialogPublishBtn = dialog.querySelector('button[class*="contained"]') as HTMLElement;
    await user.click(dialogPublishBtn);
    await waitFor(() => {
      expect(screen.getByText('Assessment type published')).toBeInTheDocument();
    });
  });

  // --- Preview ---

  it('opens preview dialog', async () => {
    const user = userEvent.setup();
    renderEditor('test-type');
    await waitFor(() => screen.getByText(/Edit: Test Assessment/));
    await user.click(screen.getByRole('button', { name: /Preview/i }));
    await waitFor(() => {
      expect(screen.getByText(/Preview: Test Assessment/)).toBeInTheDocument();
    });
  });

  // --- Negative Tests ---

  it('shows error when save fails', async () => {
    mockUpdate.mockRejectedValue(new Error('Save failed'));
    const user = userEvent.setup();
    renderEditor('test-type');
    await waitFor(() => screen.getByText(/Edit: Test Assessment/));
    await user.click(screen.getByText('Save Draft'));
    await waitFor(() => {
      expect(screen.getByText('Save failed')).toBeInTheDocument();
    });
  });

  it('prevents adding duplicate section', async () => {
    const user = userEvent.setup();
    renderEditor('test-type');
    await waitFor(() => screen.getByText(/Edit: Test Assessment/));
    await user.click(screen.getByText('Sections & Questions'));
    // Wait for sections to render
    await screen.findByText('Section One');
    // Click "Add Section" button in the header
    const addSectionBtns = screen.getAllByRole('button', { name: /Add Section/i });
    await user.click(addSectionBtns[0]);
    // Wait for dialog to open
    const titleInput = await screen.findByLabelText('Section Title *');
    await user.type(titleInput, 'Section One');
    // Click Add button in the dialog
    const dialogAddBtn = screen.getByRole('button', { name: /^Add$/ });
    await user.click(dialogAddBtn);
    await waitFor(() => {
      expect(screen.getByText(/already exists/)).toBeInTheDocument();
    });
  }, 10000);

  // --- Tab Navigation ---

  it('switches between Metadata and Sections tabs', async () => {
    const user = userEvent.setup();
    renderEditor('test-type');
    await waitFor(() => screen.getByText(/Edit: Test Assessment/));
    // Should show Metadata tab by default
    expect(screen.getByText('Assessment Type Details')).toBeInTheDocument();
    // Switch to Sections tab
    await user.click(screen.getByText('Sections & Questions'));
    await waitFor(() => {
      expect(screen.getByText('Section One')).toBeInTheDocument();
    });
  });
});
