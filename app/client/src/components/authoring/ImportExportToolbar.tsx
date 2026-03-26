import { useRef, useCallback, useState } from 'react';
import {
  Box, Button, Tooltip, Snackbar, Alert,
} from '@mui/material';
import FileDownloadIcon from '@mui/icons-material/FileDownload';
import FileUploadIcon from '@mui/icons-material/FileUpload';
import ContentCopyIcon from '@mui/icons-material/ContentCopy';
import { assessmentTypeApi } from '@/api/types';
import type { AuthoringAssessment } from './types';

interface ImportExportToolbarProps {
  assessment: AuthoringAssessment;
  onImport: (assessment: AuthoringAssessment) => void;
}

/** Validates that a parsed JSON object has the expected assessment shape */
function validateImportedJson(data: unknown): data is AuthoringAssessment {
  if (!data || typeof data !== 'object') return false;
  const obj = data as Record<string, unknown>;
  // Accept both raw assessment objects and export-envelope objects
  const target = (obj.assessmentType && typeof obj.assessmentType === 'object')
    ? obj.assessmentType as Record<string, unknown>
    : obj;
  if (typeof target.title !== 'string' && typeof target.name !== 'string') return false;
  if (target.sections !== undefined && !Array.isArray(target.sections)) return false;
  if (Array.isArray(target.sections)) {
    for (const section of target.sections as Record<string, unknown>[]) {
      if (!section || typeof section !== 'object') return false;
      if (typeof section.title !== 'string' && typeof section.name !== 'string' && typeof section.key !== 'string') return false;
    }
  }
  return true;
}

export default function ImportExportToolbar({ assessment, onImport }: ImportExportToolbarProps) {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [snackbar, setSnackbar] = useState<{ message: string; severity: 'success' | 'error' } | null>(null);
  const [loading, setLoading] = useState(false);

  const handleExport = useCallback(async () => {
    setLoading(true);
    try {
      // Try server-side export if the assessment has an id/typeKey
      const typeKey = (assessment as unknown as Record<string, unknown>).typeKey as string | undefined;
      let exportData: unknown;

      if (typeKey || assessment.id) {
        try {
          exportData = await assessmentTypeApi.exportType(typeKey || assessment.id);
        } catch {
          // Fallback: export local state
          exportData = assessment;
        }
      } else {
        exportData = assessment;
      }

      const json = JSON.stringify(exportData, null, 2);
      const blob = new Blob([json], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `${(assessment.title || 'assessment').replace(/[^a-z0-9]/gi, '-').toLowerCase()}.json`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
      setSnackbar({ message: 'Assessment exported', severity: 'success' });
    } catch {
      setSnackbar({ message: 'Failed to export assessment', severity: 'error' });
    } finally {
      setLoading(false);
    }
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
    reader.onload = async (event) => {
      try {
        const data = JSON.parse(event.target?.result as string);
        if (!validateImportedJson(data)) {
          setSnackbar({
            message: 'Invalid assessment format: missing required fields (title/name, valid sections)',
            severity: 'error',
          });
          return;
        }

        setLoading(true);
        try {
          // Call server-side import to persist as a new draft
          const result = await assessmentTypeApi.importType(data as unknown as Record<string, unknown>);
          // Also update local state with the imported data
          const imported = (result.assessmentType ?? data) as unknown as AuthoringAssessment;
          onImport(imported);
          setSnackbar({ message: 'Assessment imported successfully', severity: 'success' });
        } catch {
          // Fallback: import locally without persisting
          const localTarget = (data as unknown as Record<string, unknown>).assessmentType ?? data;
          onImport(localTarget as unknown as AuthoringAssessment);
          setSnackbar({ message: 'Assessment imported locally (server save failed)', severity: 'success' });
        } finally {
          setLoading(false);
        }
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
            disabled={loading}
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
            disabled={loading}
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
            disabled={loading}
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
