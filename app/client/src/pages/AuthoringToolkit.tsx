import { useState, useCallback, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import {
  Box, Typography, Button, Paper, Chip,
  Divider, ToggleButton, ToggleButtonGroup, Tooltip,
} from '@mui/material';
import ArrowBackIcon from '@mui/icons-material/ArrowBack';
import SaveIcon from '@mui/icons-material/Save';
import PublishIcon from '@mui/icons-material/Publish';
import VisibilityIcon from '@mui/icons-material/Visibility';
import EditIcon from '@mui/icons-material/Edit';
import WarningAmberIcon from '@mui/icons-material/WarningAmber';
import ErrorOutlineIcon from '@mui/icons-material/ErrorOutline';
import { tokens } from '@/theme/theme';
import {
  SectionBuilder,
  QuestionBuilder,
  AssessmentPreview,
  ImportExportToolbar,
  createAssessment,
  validateAssessment,
} from '@/components/authoring';
import type { AuthoringAssessment, AuthoringSection, ValidationWarning } from '@/components/authoring/types';

export default function AuthoringToolkit() {
  const { id } = useParams<{ id?: string }>();
  const navigate = useNavigate();

  const [assessment, setAssessment] = useState<AuthoringAssessment>(() => {
    const base = createAssessment();
    return id ? { ...base, id } : base;
  });
  const [selectedSectionId, setSelectedSectionId] = useState<string | null>(null);
  const [viewMode, setViewMode] = useState<'edit' | 'preview'>('edit');
  const [warnings, setWarnings] = useState<ValidationWarning[]>([]);
  const [saveStatus, setSaveStatus] = useState<'idle' | 'saving' | 'saved'>('idle');

  // Validate on changes
  useEffect(() => {
    setWarnings(validateAssessment(assessment));
  }, [assessment]);

  const selectedSection = assessment.sections.find(s => s.id === selectedSectionId) || null;

  const handleSectionsChange = useCallback((sections: AuthoringSection[]) => {
    setAssessment(prev => ({
      ...prev,
      sections,
      lastModified: new Date().toISOString(),
    }));
  }, []);

  const handleSectionChange = useCallback((updated: AuthoringSection) => {
    setAssessment(prev => ({
      ...prev,
      sections: prev.sections.map(s => s.id === updated.id ? updated : s),
      lastModified: new Date().toISOString(),
    }));
  }, []);

  const handleImport = useCallback((imported: AuthoringAssessment) => {
    // Ensure every section/question/level has an id
    const ensureIds = (a: AuthoringAssessment): AuthoringAssessment => ({
      ...a,
      sections: a.sections.map(s => ({
        ...s,
        id: s.id || crypto.randomUUID(),
        questions: (s.questions || []).map(q => ({
          ...q,
          id: q.id || crypto.randomUUID(),
          rubricLevels: (q.rubricLevels || []).map(l => ({
            ...l,
            id: l.id || crypto.randomUUID(),
            resources: l.resources || [],
          })),
        })),
      })),
    });
    setAssessment(ensureIds(imported));
    setSelectedSectionId(null);
  }, []);

  const handleSaveDraft = useCallback(async () => {
    setSaveStatus('saving');
    // Local-only save simulation — the authoring API (#51) will provide real persistence
    await new Promise(resolve => setTimeout(resolve, 500));
    setAssessment(prev => ({ ...prev, lastModified: new Date().toISOString() }));
    setSaveStatus('saved');
    setTimeout(() => setSaveStatus('idle'), 2000);
  }, []);

  const handlePublish = useCallback(async () => {
    const errs = warnings.filter(w => w.type === 'error');
    if (errs.length > 0) return;
    setSaveStatus('saving');
    await new Promise(resolve => setTimeout(resolve, 500));
    setAssessment(prev => ({
      ...prev,
      status: 'published',
      lastModified: new Date().toISOString(),
    }));
    setSaveStatus('saved');
    setTimeout(() => setSaveStatus('idle'), 2000);
  }, [warnings]);

  const errorCount = warnings.filter(w => w.type === 'error').length;
  const warningCount = warnings.filter(w => w.type === 'warning').length;
  const wordCount = [
    assessment.title,
    assessment.description,
    ...assessment.sections.flatMap(s => [
      s.title, s.description,
      ...s.questions.flatMap(q => [
        q.title, q.description, q.helpText,
        ...q.rubricLevels.flatMap(l => [l.label, l.description]),
      ]),
    ]),
  ].join(' ').split(/\s+/).filter(Boolean).length;

  const totalWeight = assessment.sections.reduce((sum, s) => sum + s.weight, 0);

  return (
    <Box sx={{ display: 'flex', flexDirection: 'column', height: 'calc(100vh - 100px)' }}>
      {/* Top toolbar */}
      <Paper
        elevation={0}
        sx={{
          px: 2,
          py: 1,
          mb: 1,
          display: 'flex',
          alignItems: 'center',
          gap: 1,
          flexWrap: 'wrap',
          borderBottom: `1px solid ${tokens.colors.outlineVariant}`,
          borderRadius: 0,
        }}
      >
        <Button
          startIcon={<ArrowBackIcon />}
          size="small"
          onClick={() => navigate('/admin/types')}
        >
          Back
        </Button>

        <Divider orientation="vertical" flexItem sx={{ mx: 0.5 }} />

        {/* Assessment title inline edit */}
        <Typography
          variant="h6"
          fontWeight={600}
          sx={{
            flex: 1,
            minWidth: 200,
            cursor: viewMode === 'edit' ? 'text' : 'default',
          }}
          contentEditable={viewMode === 'edit'}
          suppressContentEditableWarning
          onBlur={e => setAssessment(prev => ({
            ...prev,
            title: e.currentTarget.textContent || 'Untitled Assessment',
          }))}
          data-testid="assessment-title"
        >
          {assessment.title}
        </Typography>

        <Chip
          label={assessment.status === 'published' ? 'Published' : 'Draft'}
          color={assessment.status === 'published' ? 'success' : 'default'}
          size="small"
          variant="outlined"
        />

        <Divider orientation="vertical" flexItem sx={{ mx: 0.5 }} />

        <ToggleButtonGroup
          value={viewMode}
          exclusive
          onChange={(_, value) => value && setViewMode(value)}
          size="small"
        >
          <ToggleButton value="edit" aria-label="Edit mode">
            <Tooltip title="Edit"><EditIcon fontSize="small" /></Tooltip>
          </ToggleButton>
          <ToggleButton value="preview" aria-label="Preview mode">
            <Tooltip title="Preview"><VisibilityIcon fontSize="small" /></Tooltip>
          </ToggleButton>
        </ToggleButtonGroup>

        <Divider orientation="vertical" flexItem sx={{ mx: 0.5 }} />

        <ImportExportToolbar assessment={assessment} onImport={handleImport} />

        <Divider orientation="vertical" flexItem sx={{ mx: 0.5 }} />

        <Button
          startIcon={<SaveIcon />}
          size="small"
          variant="outlined"
          onClick={handleSaveDraft}
          disabled={saveStatus === 'saving'}
        >
          {saveStatus === 'saving' ? 'Saving...' : saveStatus === 'saved' ? 'Saved' : 'Save Draft'}
        </Button>
        <Tooltip title={errorCount > 0 ? `Fix ${errorCount} error(s) before publishing` : 'Publish assessment'}>
          <span>
            <Button
              startIcon={<PublishIcon />}
              size="small"
              variant="contained"
              onClick={handlePublish}
              disabled={errorCount > 0 || saveStatus === 'saving'}
            >
              Publish
            </Button>
          </span>
        </Tooltip>
      </Paper>

      {/* Main content */}
      <Box sx={{ flex: 1, display: 'flex', overflow: 'hidden' }}>
        {viewMode === 'edit' ? (
          <>
            {/* Left sidebar — Section list */}
            <Paper
              elevation={0}
              sx={{
                width: 280,
                minWidth: 280,
                borderRight: `1px solid ${tokens.colors.outlineVariant}`,
                borderRadius: 0,
                overflow: 'hidden',
                display: 'flex',
                flexDirection: 'column',
              }}
            >
              <SectionBuilder
                sections={assessment.sections}
                selectedSectionId={selectedSectionId}
                onSectionsChange={handleSectionsChange}
                onSelectSection={setSelectedSectionId}
              />
            </Paper>

            {/* Main content — Questions */}
            <Box sx={{ flex: 1, overflow: 'auto', p: 2.5 }}>
              {selectedSection ? (
                <QuestionBuilder
                  section={selectedSection}
                  onSectionChange={handleSectionChange}
                />
              ) : (
                <Box sx={{ textAlign: 'center', py: 8 }}>
                  <Typography variant="h6" color="text.secondary" sx={{ mb: 1 }}>
                    {assessment.sections.length === 0
                      ? 'Add a section to get started'
                      : 'Select a section from the sidebar'}
                  </Typography>
                  <Typography variant="body2" color="text.secondary">
                    Build your assessment by adding sections, questions, and rubric levels.
                  </Typography>
                </Box>
              )}
            </Box>
          </>
        ) : (
          /* Preview mode */
          <Box sx={{ flex: 1, overflow: 'auto', p: 3 }}>
            <AssessmentPreview assessment={assessment} />
          </Box>
        )}
      </Box>

      {/* Bottom status bar */}
      <Paper
        elevation={0}
        sx={{
          px: 2,
          py: 0.75,
          display: 'flex',
          alignItems: 'center',
          gap: 2,
          borderTop: `1px solid ${tokens.colors.outlineVariant}`,
          borderRadius: 0,
          backgroundColor: tokens.colors.surfaceContainerLow,
          flexWrap: 'wrap',
        }}
      >
        {errorCount > 0 && (
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.5 }}>
            <ErrorOutlineIcon sx={{ fontSize: 16, color: tokens.colors.error }} />
            <Typography variant="caption" sx={{ color: tokens.colors.error }}>
              {errorCount} error{errorCount !== 1 ? 's' : ''}
            </Typography>
          </Box>
        )}
        {warningCount > 0 && (
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.5 }}>
            <WarningAmberIcon sx={{ fontSize: 16, color: '#ed6c02' }} />
            <Typography variant="caption" sx={{ color: '#ed6c02' }}>
              {warningCount} warning{warningCount !== 1 ? 's' : ''}
            </Typography>
          </Box>
        )}
        <Typography variant="caption" color="text.secondary">
          {wordCount} words
        </Typography>
        <Typography variant="caption" color="text.secondary">
          Weights: {totalWeight}%{totalWeight !== 100 && assessment.sections.length > 0 ? ' ⚠' : ''}
        </Typography>
        <Box sx={{ flex: 1 }} />
        <Typography variant="caption" color="text.secondary">
          Last modified: {new Date(assessment.lastModified).toLocaleTimeString()}
        </Typography>
      </Paper>
    </Box>
  );
}
