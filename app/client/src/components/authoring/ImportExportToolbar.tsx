import { useRef, useCallback, useState } from 'react';
import {
  Box, Button, Tooltip, Snackbar, Alert,
} from '@mui/material';
import FileDownloadIcon from '@mui/icons-material/FileDownload';
import FileUploadIcon from '@mui/icons-material/FileUpload';
import ContentCopyIcon from '@mui/icons-material/ContentCopy';
import type { AuthoringAssessment } from './types';

interface ImportExportToolbarProps {
  assessment: AuthoringAssessment;
  onImport: (assessment: AuthoringAssessment) => void;
}

/** Validates that a parsed JSON object has the expected assessment shape */
function validateImportedJson(data: unknown): data is AuthoringAssessment {
  if (!data || typeof data !== 'object') return false;
  const obj = data as Record<string, unknown>;
  if (typeof obj.title !== 'string') return false;
  if (!Array.isArray(obj.sections)) return false;
  for (const section of obj.sections) {
    if (!section || typeof section !== 'object') return false;
    if (typeof section.title !== 'string') return false;
    if (!Array.isArray(section.questions)) return false;
  }
  return true;
}

export default function ImportExportToolbar({ assessment, onImport }: ImportExportToolbarProps) {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [snackbar, setSnackbar] = useState<{ message: string; severity: 'success' | 'error' } | null>(null);

  const handleExport = useCallback(() => {
    const json = JSON.stringify(assessment, null, 2);
    const blob = new Blob([json], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${assessment.title.replace(/[^a-z0-9]/gi, '-').toLowerCase() || 'assessment'}.json`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    setSnackbar({ message: 'Assessment exported', severity: 'success' });
  }, [assessment]);

  const handleCopyToClipboard = useCallback(async () => {
    try {
      const json = JSON.stringify(assessment, null, 2);
      await navigator.clipboard.writeText(json);
      setSnackbar({ message: 'Copied to clipboard', severity: 'success' });
    } catch {
      setSnackbar({ message: 'Failed to copy to clipboard', severity: 'error' });
    }
  }, [assessment]);

  const handleImportClick = useCallback(() => {
    fileInputRef.current?.click();
  }, []);

  const handleFileChange = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (event) => {
      try {
        const data = JSON.parse(event.target?.result as string);
        if (!validateImportedJson(data)) {
          setSnackbar({
            message: 'Invalid assessment format: missing required fields (title, sections)',
            severity: 'error',
          });
          return;
        }
        onImport(data);
        setSnackbar({ message: 'Assessment imported successfully', severity: 'success' });
      } catch {
        setSnackbar({ message: 'Invalid JSON file', severity: 'error' });
      }
    };
    reader.readAsText(file);

    // Reset input so same file can be re-imported
    e.target.value = '';
  }, [onImport]);

  return (
    <>
      <Box sx={{ display: 'flex', gap: 1 }}>
        <Tooltip title="Export as JSON">
          <Button
            size="small"
            variant="outlined"
            startIcon={<FileDownloadIcon />}
            onClick={handleExport}
          >
            Export
          </Button>
        </Tooltip>
        <Tooltip title="Import JSON file">
          <Button
            size="small"
            variant="outlined"
            startIcon={<FileUploadIcon />}
            onClick={handleImportClick}
          >
            Import
          </Button>
        </Tooltip>
        <Tooltip title="Copy JSON to clipboard">
          <Button
            size="small"
            variant="outlined"
            startIcon={<ContentCopyIcon />}
            onClick={handleCopyToClipboard}
          >
            Copy
          </Button>
        </Tooltip>

        <input
          ref={fileInputRef}
          type="file"
          accept=".json"
          style={{ display: 'none' }}
          onChange={handleFileChange}
          data-testid="import-file-input"
        />
      </Box>

      <Snackbar
        open={Boolean(snackbar)}
        autoHideDuration={3000}
        onClose={() => setSnackbar(null)}
        anchorOrigin={{ vertical: 'bottom', horizontal: 'center' }}
      >
        <Alert
          onClose={() => setSnackbar(null)}
          severity={snackbar?.severity || 'success'}
          variant="filled"
          sx={{ width: '100%' }}
        >
          {snackbar?.message}
        </Alert>
      </Snackbar>
    </>
  );
}
