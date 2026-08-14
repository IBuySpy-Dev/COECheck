import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { ThemeProvider, createTheme } from '@mui/material/styles';
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { MemoryRouter } from 'react-router-dom';
import AIAssessmentCreator from '../../../src/pages/AIAssessmentCreator';

const theme = createTheme();
const mockNavigate = vi.fn();
const mockGenerate = vi.fn();
const mockImportType = vi.fn();

vi.mock('react-router-dom', async () => {
  const actual = await vi.importActual<typeof import('react-router-dom')>('react-router-dom');
  return {
    ...actual,
    useNavigate: () => mockNavigate,
  };
});

vi.mock('../../../src/api/ai-generate', () => ({
  aiGenerateApi: {
    generate: (...args: unknown[]) => mockGenerate(...args),
  },
}));

vi.mock('../../../src/api/types', () => ({
  assessmentTypeApi: {
    importType: (...args: unknown[]) => mockImportType(...args),
  },
}));

const generatedAssessment = {
  id: 'generated-1',
  typeKey: 'ai-generated-1',
  title: 'Security Assessment',
  name: 'Security Assessment',
  description: 'AI-generated security assessment',
  status: 'draft',
  version: '1.0.0',
  isActive: false,
  isDefault: false,
  metadata: {
    theme: 'security',
    generatedFrom: 'Create a security assessment',
  },
  settings: {
    allowPartialCompletion: true,
    showProgressBar: true,
    requireComments: false,
  },
  sections: [
    {
      id: 'section-1',
      key: 'identity',
      title: 'Identity Management',
      description: 'Assess identity controls',
      weight: 1,
      questions: [
        {
          id: 'question-1',
          key: 'q1',
          text: 'How is MFA enforced?',
          description: '',
          weight: 1,
          rubricLevels: [
            { level: 1, label: 'Initial', description: 'Manual' },
            { level: 2, label: 'Defined', description: 'Standardized' },
            { level: 3, label: 'Managed', description: 'Measured' },
          ],
        },
      ],
    },
  ],
  schemaDefinition: {
    sections: [
      {
        id: 'section-1',
        key: 'identity',
        title: 'Identity Management',
        description: 'Assess identity controls',
        weight: 1,
        questions: [
          {
            id: 'question-1',
            key: 'q1',
            text: 'How is MFA enforced?',
            description: '',
            weight: 1,
            rubricLevels: [
              { level: 1, label: 'Initial', description: 'Manual' },
              { level: 2, label: 'Defined', description: 'Standardized' },
              { level: 3, label: 'Managed', description: 'Measured' },
            ],
          },
        ],
      },
    ],
  },
};

const generateResponse = {
  assessment: generatedAssessment,
  generationTime: 420,
  tokensUsed: 1500,
  model: 'mock-generator',
  theme: 'security',
};

function renderPage() {
  return render(
    <MemoryRouter>
      <ThemeProvider theme={theme}>
        <AIAssessmentCreator />
      </ThemeProvider>
    </MemoryRouter>,
  );
}

describe('AIAssessmentCreator', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.useRealTimers();
    mockNavigate.mockReset();
    mockGenerate.mockResolvedValue(generateResponse);
    mockImportType.mockResolvedValue({ message: 'ok', assessmentType: { id: 'saved-1' } });
  });

  afterEach(() => {
    vi.useRealTimers();
    vi.restoreAllMocks();
  });

  it('renders the prompt step with generate disabled until prompt is valid', async () => {
    const user = userEvent.setup();
    renderPage();

    expect(screen.getByText('AI Assessment Creator')).toBeInTheDocument();
    expect(screen.getByText('Describe your assessment')).toBeInTheDocument();

    const promptField = screen.getByRole('textbox');
    const generateButton = screen.getByRole('button', { name: 'Generate Assessment' });

    expect(generateButton).toBeDisabled();

    await user.type(promptField, 'short');
    expect(generateButton).toBeDisabled();

    await user.clear(promptField);
    await user.type(promptField, 'Create a security assessment for enterprise teams');
    expect(generateButton).toBeEnabled();
  });

  it('shows the generating step while the request is in flight', async () => {
    let resolveGenerate: (value: typeof generateResponse) => void;
    const pendingGenerate = new Promise<typeof generateResponse>((resolve) => {
      resolveGenerate = resolve;
    });
    mockGenerate.mockReturnValueOnce(pendingGenerate);

    const user = userEvent.setup();
    renderPage();

    await user.type(screen.getByRole('textbox'), 'Create a security assessment for enterprise teams');
    await user.click(screen.getByRole('button', { name: 'Generate Assessment' }));

    expect(screen.getByText('Generating your assessment…')).toBeInTheDocument();
    expect(screen.getByText(/Analyzing your prompt/i)).toBeInTheDocument();

    resolveGenerate!(generateResponse);
    await waitFor(() => {
      expect(screen.getByRole('heading', { name: 'Preview' })).toBeInTheDocument();
    });
  });

  it('shows the preview step after a successful generation', async () => {
    const user = userEvent.setup();
    renderPage();

    await user.type(screen.getByRole('textbox'), 'Create a security assessment for enterprise teams');
    await user.click(screen.getByRole('button', { name: 'Generate Assessment' }));

    await waitFor(() => {
      expect(screen.getByRole('heading', { name: 'Preview' })).toBeInTheDocument();
    });

    expect(screen.getByText('Security Assessment')).toBeInTheDocument();
    expect(screen.getByText('Identity Management')).toBeInTheDocument();
    expect(screen.getByText('How is MFA enforced?')).toBeInTheDocument();
    expect(screen.getByText('1 sections')).toBeInTheDocument();
    expect(screen.getByText('mock-generator')).toBeInTheDocument();
  });

  it('returns to the prompt step and shows an error when generation fails', async () => {
    mockGenerate.mockRejectedValueOnce(new Error('Network Error'));
    const user = userEvent.setup();
    renderPage();

    await user.type(screen.getByRole('textbox'), 'Create a security assessment for enterprise teams');
    await user.click(screen.getByRole('button', { name: 'Generate Assessment' }));

    await waitFor(() => {
      expect(screen.getByText('Describe your assessment')).toBeInTheDocument();
    });
    expect(screen.getByText('Network Error')).toBeInTheDocument();
  });

  it('allows refining the generated assessment before saving', async () => {
    const user = userEvent.setup();
    renderPage();

    fireEvent.change(screen.getByRole('textbox'), {
      target: { value: 'Create a security assessment for enterprise teams' },
    });
    await user.click(screen.getByRole('button', { name: 'Generate Assessment' }));

    await waitFor(() => {
      expect(screen.getByRole('heading', { name: 'Preview' })).toBeInTheDocument();
    });

    await user.click(screen.getByRole('button', { name: 'Refine' }));
    expect(screen.getByText('Refine your assessment')).toBeInTheDocument();

    const titleField = screen.getByLabelText('Assessment Title');
    fireEvent.change(titleField, { target: { value: 'Updated Security Assessment' } });

    await user.click(screen.getByRole('button', { name: 'Continue to Save' }));
    expect(screen.getByText('Save as draft')).toBeInTheDocument();
  }, 10000);

  it('imports the refined assessment and shows save success', async () => {
    const user = userEvent.setup();
    renderPage();

    fireEvent.change(screen.getByRole('textbox'), {
      target: { value: 'Create a security assessment for enterprise teams' },
    });
    await user.click(screen.getByRole('button', { name: 'Generate Assessment' }));

    await waitFor(() => {
      expect(screen.getByRole('heading', { name: 'Preview' })).toBeInTheDocument();
    });

    await user.click(screen.getByRole('button', { name: 'Refine' }));
    const titleField = screen.getByLabelText('Assessment Title');
  fireEvent.change(titleField, { target: { value: 'Updated Security Assessment' } });
    await user.click(screen.getByRole('button', { name: 'Continue to Save' }));
    await user.click(screen.getByRole('button', { name: 'Save as Draft' }));

    await waitFor(() => {
      expect(mockImportType).toHaveBeenCalledWith(
        expect.objectContaining({
          assessmentType: expect.objectContaining({
            title: 'Updated Security Assessment',
          }),
        }),
      );
    });

    await waitFor(() => {
      expect(screen.getByText('Assessment saved!')).toBeInTheDocument();
    });
  }, 10000);

  it('shows a save error and stays on the save step when import fails', async () => {
    mockImportType.mockRejectedValueOnce(new Error('Save failed'));
    const user = userEvent.setup();
    renderPage();

    fireEvent.change(screen.getByRole('textbox'), {
      target: { value: 'Create a security assessment for enterprise teams' },
    });
    await user.click(screen.getByRole('button', { name: 'Generate Assessment' }));

    await waitFor(() => {
      expect(screen.getByRole('heading', { name: 'Preview' })).toBeInTheDocument();
    });

    await user.click(screen.getByRole('button', { name: 'Refine' }));
    await user.click(screen.getByRole('button', { name: 'Continue to Save' }));
    await user.click(screen.getByRole('button', { name: 'Save as Draft' }));

    await waitFor(() => {
      expect(screen.getByText('Save failed')).toBeInTheDocument();
    });
    expect(screen.getByText('Save as draft')).toBeInTheDocument();
  }, 10000);
});
