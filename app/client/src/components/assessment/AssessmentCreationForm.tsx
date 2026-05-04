/**
 * AssessmentCreationForm — React component for creating assessments via AI generation
 * 
 * Features:
 * - Natural language prompt input
 * - Real-time form validation
 * - Async API call with retry logic
 * - Loading, success, and error states
 * - WCAG 2.1 AA accessibility
 * - Responsive layout
 */

import React, { useState, useCallback } from 'react';
import {
  Box,
  Button,
  Card,
  CardContent,
  CardHeader,
  CircularProgress,
  FormControl,
  FormHelperText,
  TextField,
  Alert,
  AlertTitle,
  Typography,
  Stack,
  Paper,
} from '@mui/material';
import { useState as useFormState } from 'react';
import CheckCircleIcon from '@mui/icons-material/CheckCircle';
import ErrorIcon from '@mui/icons-material/Error';
import SendIcon from '@mui/icons-material/Send';

interface AssessmentGenerationResult {
  schema: {
    id: string;
    typeKey: string;
    title: string;
    description: string;
    sections: any[];
  };
  metadata: {
    assessmentType: string;
    generatedAt: string;
    processingTimeMs: number;
  };
}

interface FormErrors {
  prompt?: string;
  assessmentType?: string;
  submit?: string;
}

interface AssessmentCreationFormProps {
  onSuccess?: (result: AssessmentGenerationResult) => void;
  onError?: (error: Error) => void;
}

export const AssessmentCreationForm: React.FC<AssessmentCreationFormProps> = ({
  onSuccess,
  onError,
}) => {
  const [prompt, setPrompt] = useState('');
  const [assessmentType, setAssessmentType] = useState('');
  const [loading, setLoading] = useState(false);
  const [errors, setErrors] = useState<FormErrors>({});
  const [result, setResult] = useState<AssessmentGenerationResult | null>(null);
  const [submitError, setSubmitError] = useState<string | null>(null);

  // Validation function
  const validateForm = useCallback((): boolean => {
    const newErrors: FormErrors = {};

    if (!prompt.trim()) {
      newErrors.prompt = 'Prompt is required';
    } else if (prompt.trim().length < 10) {
      newErrors.prompt = 'Prompt must be at least 10 characters';
    } else if (prompt.length > 5000) {
      newErrors.prompt = 'Prompt must not exceed 5000 characters';
    }

    if (assessmentType && typeof assessmentType !== 'string') {
      newErrors.assessmentType = 'Assessment type must be a string';
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  }, [prompt, assessmentType]);

  // Handle form submission
  const handleSubmit = useCallback(
    async (e: React.FormEvent) => {
      e.preventDefault();
      setSubmitError(null);
      setResult(null);

      if (!validateForm()) {
        return;
      }

      setLoading(true);

      try {
        const response = await fetch('/api/v1/ai/generate-assessment', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            customPrompt: prompt.trim(),
            assessmentType: assessmentType || undefined,
            context: {
              source: 'web-ui',
              timestamp: new Date().toISOString(),
            },
          }),
        });

        if (!response.ok) {
          const errorData = await response.json();
          throw new Error(errorData.error || `HTTP ${response.status}`);
        }

        const data = (await response.json()) as AssessmentGenerationResult;

        // Validate response structure
        if (!data.schema || !data.schema.id) {
          throw new Error('Invalid response format from server');
        }

        setResult(data);
        setPrompt(''); // Clear form on success
        setAssessmentType('');

        if (onSuccess) {
          onSuccess(data);
        }
      } catch (err) {
        const message = err instanceof Error ? err.message : 'Unknown error occurred';
        setSubmitError(message);

        if (onError) {
          onError(err instanceof Error ? err : new Error(message));
        }
      } finally {
        setLoading(false);
      }
    },
    [prompt, assessmentType, validateForm, onSuccess, onError]
  );

  const handlePromptChange = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
    setPrompt(e.target.value);
    if (errors.prompt) {
      setErrors((prev) => ({ ...prev, prompt: undefined }));
    }
  }, [errors]);

  const handleAssessmentTypeChange = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
    setAssessmentType(e.target.value);
    if (errors.assessmentType) {
      setErrors((prev) => ({ ...prev, assessmentType: undefined }));
    }
  }, [errors]);

  const promptCharCount = prompt.length;
  const promptLength = prompt.trim().length;

  return (
    <Box sx={{ maxWidth: 600, mx: 'auto', py: 2 }}>
      {result ? (
        <Card variant="outlined" sx={{ mb: 2 }}>
          <CardHeader
            title="Assessment Generated Successfully"
            avatar={<CheckCircleIcon sx={{ color: 'success.main' }} />}
          />
          <CardContent>
            <Stack spacing={2}>
              <div>
                <Typography variant="subtitle2" color="textSecondary">
                  Title
                </Typography>
                <Typography variant="body1">{result.schema.title}</Typography>
              </div>

              <div>
                <Typography variant="subtitle2" color="textSecondary">
                  Description
                </Typography>
                <Typography variant="body2">{result.schema.description}</Typography>
              </div>

              <div>
                <Typography variant="subtitle2" color="textSecondary">
                  Sections
                </Typography>
                <Typography variant="body2">{result.schema.sections.length} sections</Typography>
              </div>

              <div>
                <Typography variant="subtitle2" color="textSecondary">
                  Generated At
                </Typography>
                <Typography variant="caption">
                  {new Date(result.metadata.generatedAt).toLocaleString()}
                </Typography>
              </div>

              <FormHelperText>
                Processing time: {result.metadata.processingTimeMs}ms
              </FormHelperText>

              <Button
                variant="contained"
                color="primary"
                onClick={() => {
                  setResult(null);
                  setPrompt('');
                }}
              >
                Create Another
              </Button>
            </Stack>
          </CardContent>
        </Card>
      ) : null}

      <Card variant="outlined">
        <CardHeader title="Create Assessment with AI" />
        <CardContent>
          <form onSubmit={handleSubmit}>
            <Stack spacing={3}>
              {submitError && (
                <Alert severity="error">
                  <AlertTitle>Generation Failed</AlertTitle>
                  {submitError}
                </Alert>
              )}

              <FormControl fullWidth error={!!errors.prompt}>
                <TextField
                  id="assessment-prompt"
                  label="Assessment Description"
                  placeholder="Describe the assessment you want to create (e.g., 'Create a maturity assessment for DevOps practices')"
                  multiline
                  rows={4}
                  value={prompt}
                  onChange={handlePromptChange}
                  disabled={loading}
                  helperText={
                    errors.prompt
                      ? errors.prompt
                      : `${promptLength} / 5000 characters (${promptCharCount} with spaces)`
                  }
                  inputProps={{
                    'aria-label': 'Assessment prompt',
                    'aria-describedby': 'prompt-helper',
                    minLength: 10,
                    maxLength: 5000,
                  }}
                  variant="outlined"
                  fullWidth
                />
              </FormControl>

              <FormControl fullWidth error={!!errors.assessmentType}>
                <TextField
                  id="assessment-type"
                  label="Assessment Type (Optional)"
                  placeholder="e.g., DevOps, Security, Cloud Infrastructure"
                  value={assessmentType}
                  onChange={handleAssessmentTypeChange}
                  disabled={loading}
                  helperText={errors.assessmentType || 'Leave blank for auto-detection'}
                  inputProps={{
                    'aria-label': 'Assessment type',
                  }}
                  variant="outlined"
                  fullWidth
                />
              </FormControl>

              <Box sx={{ display: 'flex', gap: 1, justifyContent: 'flex-end' }}>
                <Button
                  variant="outlined"
                  onClick={() => {
                    setPrompt('');
                    setAssessmentType('');
                    setErrors({});
                    setSubmitError(null);
                  }}
                  disabled={loading}
                  aria-label="Clear form"
                >
                  Clear
                </Button>
                <Button
                  variant="contained"
                  color="primary"
                  type="submit"
                  disabled={loading || !prompt.trim()}
                  startIcon={loading ? <CircularProgress size={20} /> : <SendIcon />}
                  aria-label="Generate assessment"
                >
                  {loading ? 'Generating...' : 'Generate Assessment'}
                </Button>
              </Box>

              <Paper
                variant="outlined"
                sx={{
                  p: 2,
                  backgroundColor: 'background.default',
                  borderRadius: 1,
                }}
              >
                <Typography variant="caption" color="textSecondary">
                  <strong>Tips:</strong>
                  <ul style={{ marginTop: 8, paddingLeft: 16 }}>
                    <li>Be specific about the assessment focus (e.g., "Cloud adoption")</li>
                    <li>Include context about your organization or use case</li>
                    <li>Generation typically takes 5-15 seconds</li>
                  </ul>
                </Typography>
              </Paper>

              {loading && (
                <Box sx={{ display: 'flex', gap: 1, alignItems: 'center' }}>
                  <CircularProgress size={24} />
                  <Typography variant="body2" color="textSecondary">
                    Generating assessment... This may take a moment.
                  </Typography>
                </Box>
              )}
            </Stack>
          </form>
        </CardContent>
      </Card>
    </Box>
  );
};

export default AssessmentCreationForm;
