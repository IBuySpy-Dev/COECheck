import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import ImportExportToolbar from '../../../src/components/authoring/ImportExportToolbar';
import { createAssessment } from '../../../src/components/authoring/types';
import type { AuthoringAssessment } from '../../../src/components/authoring/types';

const mockImportType = vi.hoisted(() => vi.fn());
const mockExportType = vi.hoisted(() => vi.fn());

vi.mock('@/api/types', () => ({
  assessmentTypeApi: {
    importType: mockImportType,
    exportType: mockExportType,
  },
}));

describe('ImportExportToolbar', () => {
  const mockAssessment: AuthoringAssessment = {
    ...createAssessment(),
    title: 'Test Assessment',
    sections: [
      {
        id: 's1',
        title: 'Section 1',
        description: '',
        weight: 100,
        questions: [],
      },
    ],
  };

  const defaultProps = {
    assessment: mockAssessment,
    onImport: vi.fn(),
  };

  beforeEach(() => {
    vi.clearAllMocks();
    mockImportType.mockImplementation(async data => ({ assessmentType: data }));
    mockExportType.mockRejectedValue(new Error('Use local export fallback'));
  });

  it('renders export, import, and copy buttons', () => {
    render(<ImportExportToolbar {...defaultProps} />);
    expect(screen.getByText('Export')).toBeInTheDocument();
    expect(screen.getByText('Import')).toBeInTheDocument();
    expect(screen.getByText('Copy')).toBeInTheDocument();
  });

  it('exports assessment as JSON download', async () => {
    const user = userEvent.setup();
    const mockRevokeObjectURL = vi.fn();
    const mockCreateObjectURL = vi.fn(() => 'blob:test');
    global.URL.createObjectURL = mockCreateObjectURL;
    global.URL.revokeObjectURL = mockRevokeObjectURL;

    render(<ImportExportToolbar {...defaultProps} />);
    await user.click(screen.getByText('Export'));

    expect(mockCreateObjectURL).toHaveBeenCalled();
    expect(mockRevokeObjectURL).toHaveBeenCalled();
  });

  it('copies assessment JSON to clipboard', async () => {
    const user = userEvent.setup();
    const mockWriteText = vi.fn().mockResolvedValue(undefined);
    Object.defineProperty(navigator, 'clipboard', {
      value: { writeText: mockWriteText },
      writable: true,
      configurable: true,
    });

    render(<ImportExportToolbar {...defaultProps} />);
    await user.click(screen.getByText('Copy'));

    expect(mockWriteText).toHaveBeenCalledWith(
      JSON.stringify(mockAssessment, null, 2)
    );
  });

  it('imports valid JSON file', async () => {
    const user = userEvent.setup();
    const onImport = vi.fn();
    render(<ImportExportToolbar {...defaultProps} onImport={onImport} />);

    const validData = JSON.stringify({
      title: 'Imported',
      description: 'Test',
      sections: [{ title: 'S1', questions: [] }],
    });
    const file = new File([validData], 'test.json', { type: 'application/json' });

    const fileInput = screen.getByTestId('import-file-input') as HTMLInputElement;
    await user.upload(fileInput, file);

    await waitFor(() => {
      expect(onImport).toHaveBeenCalledTimes(1);
    });
    expect(onImport.mock.calls[0][0].title).toBe('Imported');
  });

  it('rejects invalid JSON structure', async () => {
    const user = userEvent.setup();
    const onImport = vi.fn();
    render(<ImportExportToolbar {...defaultProps} onImport={onImport} />);

    const invalidData = JSON.stringify({ notAnAssessment: true });
    const file = new File([invalidData], 'bad.json', { type: 'application/json' });

    const fileInput = screen.getByTestId('import-file-input') as HTMLInputElement;
    await user.upload(fileInput, file);

    expect(onImport).not.toHaveBeenCalled();
  });

  it('rejects malformed JSON', async () => {
    const user = userEvent.setup();
    const onImport = vi.fn();
    render(<ImportExportToolbar {...defaultProps} onImport={onImport} />);

    const file = new File(['not json at all'], 'bad.json', { type: 'application/json' });

    const fileInput = screen.getByTestId('import-file-input') as HTMLInputElement;
    await user.upload(fileInput, file);

    expect(onImport).not.toHaveBeenCalled();
  });
});
