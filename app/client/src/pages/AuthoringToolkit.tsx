import { useState, useCallback, useEffect, useRef, useMemo } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import {
  Box, Typography, Button, Paper, Chip, TextField,
  Divider, Tooltip, Snackbar, Alert, CircularProgress,
  Card, CardContent, CardActions,
  Stepper, Step, StepButton,
  Collapse, IconButton,
  List, ListItem, ListItemText, ListItemIcon,
} from '@mui/material';
import ArrowBackIcon from '@mui/icons-material/ArrowBack';
import SaveIcon from '@mui/icons-material/Save';
import PublishIcon from '@mui/icons-material/Publish';
import EditIcon from '@mui/icons-material/Edit';
import AddIcon from '@mui/icons-material/Add';
import WarningAmberIcon from '@mui/icons-material/WarningAmber';
import ErrorOutlineIcon from '@mui/icons-material/ErrorOutline';
import CheckCircleIcon from '@mui/icons-material/CheckCircle';
import ExpandMoreIcon from '@mui/icons-material/ExpandMore';
import ExpandLessIcon from '@mui/icons-material/ExpandLess';
import DescriptionIcon from '@mui/icons-material/Description';
import { tokens, pageHeaderGradient } from '@/theme/theme';
import {
  SectionBuilder,
  QuestionBuilder,
  AssessmentPreview,
  ImportExportToolbar,
  VersionHistory,
  createAssessment,
  validateAssessment,
} from '@/components/authoring';
import type {
  AuthoringAssessment,
  AuthoringSection,
  ValidationWarning,
  VersionHistoryEntry,
} from '@/components/authoring/types';
import { assessmentTypeApi, assessmentTypeAuthoringApi } from '@/api/types';
import { toolkitToApi, apiToToolkit } from '@/api/authoringMappers';
import type { AssessmentType } from '@/types/assessment';

const AUTOSAVE_DELAY = 5000;

const WORKFLOW_STEPS = ['Metadata', 'Sections', 'Questions', 'Preview', 'Publish'] as const;

/* ─────────────────────────────────────────────────────────────────────── */
/* Type Listing View (shown when no :id param)                           */
/* ─────────────────────────────────────────────────────────────────────── */

function TypeListView() {
  const navigate = useNavigate();
  const [types, setTypes] = useState<AssessmentType[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [creating, setCreating] = useState(false);

  useEffect(() => {
    let cancelled = false;
    assessmentTypeApi.getAll()
      .then((data) => { if (!cancelled) setTypes(data); })
      .catch((err: unknown) => {
        if (!cancelled) setError(err instanceof Error ? err.message : 'Failed to load assessment types');
      })
      .finally(() => { if (!cancelled) setLoading(false); });
    return () => { cancelled = true; };
  }, []);

  const handleCreate = async () => {
    setCreating(true);
    try {
      const created = await assessmentTypeAuthoringApi.create({
        title: 'Untitled Assessment',
        description: '',
        sections: [],
        schema: { version: 1, scoring: { scale: { min: 100, max: 400, divideBy: 1 } }, values: {} },
      });
      navigate(`/admin/toolkit/${created.id}`);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Failed to create assessment type');
      setCreating(false);
    }
  };

  if (loading) {
    return (
      <Box sx={{ display: 'flex', justifyContent: 'center', alignItems: 'center', py: 8 }}>
        <CircularProgress />
        <Typography sx={{ ml: 2 }} color="text.secondary">Loading assessment types…</Typography>
      </Box>
    );
  }

  return (
    <Box sx={{ p: 3, maxWidth: 1000, mx: 'auto' }}>
      {/* Header */}
      <Paper
        elevation={0}
        sx={{ p: 3, mb: 3, borderRadius: 3, background: pageHeaderGradient() }}
      >
        <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 2 }}>
          <Box>
            <Typography variant="h5" fontWeight={700}>Authoring Toolkit</Typography>
            <Typography variant="body2" color="text.secondary" sx={{ mt: 0.5 }}>
              Create and edit assessment types with a guided authoring workflow
            </Typography>
          </Box>
          <Button
            variant="contained"
            startIcon={<AddIcon />}
            onClick={handleCreate}
            disabled={creating}
          >
            {creating ? 'Creating…' : 'Create New'}
          </Button>
        </Box>
      </Paper>

      {error && <Alert severity="error" sx={{ mb: 2 }} onClose={() => setError(null)}>{error}</Alert>}

      {/* Type cards */}
      {types.length === 0 ? (
        <Paper
          elevation={0}
          sx={{
            p: 6, textAlign: 'center',
            border: `2px dashed ${tokens.colors.outlineVariant}`,
            borderRadius: 2,
          }}
        >
          <DescriptionIcon sx={{ fontSize: 48, color: tokens.colors.outline, mb: 1 }} />
          <Typography variant="h6" color="text.secondary" sx={{ mb: 1 }}>
            No assessment types yet
          </Typography>
          <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
            Get started by creating your first assessment type
          </Typography>
          <Button variant="contained" startIcon={<AddIcon />} onClick={handleCreate} disabled={creating}>
            Create Assessment Type
          </Button>
        </Paper>
      ) : (
        <Box sx={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(300px, 1fr))', gap: 2 }}>
          {types.map((type) => (
            <Card
              key={type.id}
              elevation={0}
              sx={{ border: `1px solid ${tokens.colors.outlineVariant}`, borderRadius: 2 }}
            >
              <CardContent>
                <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mb: 1 }}>
                  <Typography variant="h6" fontWeight={600} noWrap sx={{ flex: 1 }}>
                    {type.title}
                  </Typography>
                  <Chip
                    label={type.isActive ? 'Published' : 'Draft'}
                    color={type.isActive ? 'success' : 'default'}
                    size="small"
                    variant="outlined"
                  />
                </Box>
                {type.description && (
                  <Typography variant="body2" color="text.secondary" sx={{ mb: 1, display: '-webkit-box', WebkitLineClamp: 2, WebkitBoxOrient: 'vertical', overflow: 'hidden' }}>
                    {type.description}
                  </Typography>
                )}
                <Box sx={{ display: 'flex', gap: 1, flexWrap: 'wrap' }}>
                  <Chip label={`${type.sections?.length ?? 0} sections`} size="small" variant="outlined" />
                  {type.isDefault && (
                    <Chip label="Default" size="small" color="primary" variant="outlined" />
                  )}
                </Box>
              </CardContent>
              <CardActions sx={{ px: 2, pb: 2 }}>
                <Button
                  size="small"
                  variant="outlined"
                  startIcon={<EditIcon />}
                  onClick={() => navigate(`/admin/toolkit/${type.id}`)}
                >
                  Edit
                </Button>
              </CardActions>
            </Card>
          ))}
        </Box>
      )}
    </Box>
  );
}

/* ─────────────────────────────────────────────────────────────────────── */
/* Authoring Editor (shown when :id param is present)                    */
/* ─────────────────────────────────────────────────────────────────────── */

function AuthoringEditor({ typeId }: { typeId: string }) {
  const navigate = useNavigate();

  /* ── State ──────────────────────────────────────────────────────────── */
  const [assessment, setAssessment] = useState<AuthoringAssessment>(() => createAssessment());
  const [selectedSectionId, setSelectedSectionId] = useState<string | null>(null);
  const [activeStep, setActiveStep] = useState(0);
  const [warnings, setWarnings] = useState<ValidationWarning[]>([]);
  const [saveStatus, setSaveStatus] = useState<'idle' | 'saving' | 'saved'>('idle');
  const [hasUnsavedChanges, setHasUnsavedChanges] = useState(false);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [warningsExpanded, setWarningsExpanded] = useState(false);
  const [previewVisited, setPreviewVisited] = useState(false);
  const [versionHistory, setVersionHistory] = useState<VersionHistoryEntry[]>([]);
  const [versionLoading, setVersionLoading] = useState(false);
  const [snackbar, setSnackbar] = useState<{
    open: boolean; message: string; severity: 'success' | 'error';
  }>({ open: false, message: '', severity: 'success' });

  /* ── Refs ────────────────────────────────────────────────────────────── */
  const isDirtyRef = useRef(false);
  const autoSaveTimerRef = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const assessmentRef = useRef(assessment);
  assessmentRef.current = assessment;
  const persistedIdRef = useRef(typeId);
  persistedIdRef.current = typeId;

  /* ── Load draft on mount ────────────────────────────────────────────── */
  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setLoadError(null);
    assessmentTypeAuthoringApi.getDraft(typeId)
      .then((data) => {
        if (cancelled) return;
        const toolkit = apiToToolkit(data);
        setAssessment(toolkit);
        setVersionHistory(toolkit.versionHistory ?? []);
      })
      .catch((err: unknown) => {
        if (cancelled) return;
        setLoadError(err instanceof Error ? err.message : 'Failed to load assessment type');
      })
      .finally(() => { if (!cancelled) setLoading(false); });
    return () => { cancelled = true; };
  }, [typeId]);

  /* ── Load version history ───────────────────────────────────────────── */
  useEffect(() => {
    let cancelled = false;
    assessmentTypeAuthoringApi.getVersionHistory(typeId)
      .then((data) => {
        if (!cancelled && Array.isArray(data)) setVersionHistory(data);
      })
      .catch(() => { /* version history is supplementary */ });
    return () => { cancelled = true; };
  }, [typeId]);

  /* ── Validate on changes ────────────────────────────────────────────── */
  useEffect(() => {
    setWarnings(validateAssessment(assessment));
  }, [assessment]);

  /* ── Auto-save (debounced) ──────────────────────────────────────────── */
  useEffect(() => {
    if (!isDirtyRef.current) return;
    if (autoSaveTimerRef.current) clearTimeout(autoSaveTimerRef.current);
    autoSaveTimerRef.current = setTimeout(async () => {
      setSaveStatus('saving');
      try {
        const apiData = toolkitToApi(assessmentRef.current);
        await assessmentTypeAuthoringApi.update(persistedIdRef.current, apiData);
        isDirtyRef.current = false;
        setHasUnsavedChanges(false);
        setSaveStatus('saved');
        setTimeout(() => setSaveStatus('idle'), 2000);
      } catch {
        setSaveStatus('idle');
      }
    }, AUTOSAVE_DELAY);
    return () => { if (autoSaveTimerRef.current) clearTimeout(autoSaveTimerRef.current); };
  }, [assessment]);

  /* ── Track preview visited ──────────────────────────────────────────── */
  useEffect(() => {
    if (activeStep === 3) setPreviewVisited(true);
  }, [activeStep]);

  /* ── Computed ───────────────────────────────────────────────────────── */
  const selectedSection = assessment.sections.find(s => s.id === selectedSectionId) ?? null;
  const errorCount = warnings.filter(w => w.type === 'error').length;
  const warningCount = warnings.filter(w => w.type === 'warning').length;
  const totalWeight = assessment.sections.reduce((sum, s) => sum + s.weight, 0);

  const stepCompleted = useMemo<boolean[]>(() => [
    !!assessment.title.trim() && assessment.title !== 'Untitled Assessment',
    assessment.sections.length > 0,
    assessment.sections.length > 0 && assessment.sections.every(s => s.questions.length > 0),
    previewVisited,
    assessment.status === 'published',
  ], [assessment, previewVisited]);

  /* ── Dirty helper ───────────────────────────────────────────────────── */
  const markDirty = useCallback(() => {
    isDirtyRef.current = true;
    setHasUnsavedChanges(true);
  }, []);

  /* ── Handlers ───────────────────────────────────────────────────────── */
  const handleMetadataChange = useCallback((field: 'title' | 'description', value: string) => {
    setAssessment(prev => ({ ...prev, [field]: value, lastModified: new Date().toISOString() }));
    markDirty();
  }, [markDirty]);

  const handleSectionsChange = useCallback((sections: AuthoringSection[]) => {
    setAssessment(prev => ({ ...prev, sections, lastModified: new Date().toISOString() }));
    markDirty();
  }, [markDirty]);

  const handleSectionChange = useCallback((updated: AuthoringSection) => {
    setAssessment(prev => ({
      ...prev,
      sections: prev.sections.map(s => s.id === updated.id ? updated : s),
      lastModified: new Date().toISOString(),
    }));
    markDirty();
  }, [markDirty]);

  const handleImport = useCallback((imported: AuthoringAssessment) => {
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
    markDirty();
  }, [markDirty]);

  const handleSaveDraft = useCallback(async () => {
    if (autoSaveTimerRef.current) clearTimeout(autoSaveTimerRef.current);
    setSaveStatus('saving');
    try {
      const apiData = toolkitToApi(assessmentRef.current);
      await assessmentTypeAuthoringApi.update(persistedIdRef.current, apiData);
      isDirtyRef.current = false;
      setHasUnsavedChanges(false);
      setAssessment(prev => ({ ...prev, lastModified: new Date().toISOString() }));
      setSaveStatus('saved');
      setSnackbar({ open: true, message: 'Draft saved', severity: 'success' });
      setTimeout(() => setSaveStatus('idle'), 2000);
    } catch (err: unknown) {
      setSaveStatus('idle');
      setSnackbar({
        open: true,
        message: err instanceof Error ? err.message : 'Failed to save',
        severity: 'error',
      });
    }
  }, []);

  const handlePublish = useCallback(async () => {
    if (errorCount > 0) {
      setSnackbar({
        open: true,
        message: `Fix ${errorCount} error(s) before publishing`,
        severity: 'error',
      });
      return;
    }
    if (autoSaveTimerRef.current) clearTimeout(autoSaveTimerRef.current);
    setSaveStatus('saving');
    try {
      const apiData = toolkitToApi(assessmentRef.current);
      if (isDirtyRef.current) {
        await assessmentTypeAuthoringApi.update(persistedIdRef.current, apiData);
      }
      await assessmentTypeAuthoringApi.publish(persistedIdRef.current);
      isDirtyRef.current = false;
      setHasUnsavedChanges(false);
      setAssessment(prev => ({ ...prev, status: 'published' as const }));
      setSnackbar({ open: true, message: 'Assessment type published!', severity: 'success' });
      setSaveStatus('saved');
      setTimeout(() => setSaveStatus('idle'), 2000);
    } catch (err: unknown) {
      setSaveStatus('idle');
      setSnackbar({
        open: true,
        message: err instanceof Error ? err.message : 'Failed to publish',
        severity: 'error',
      });
    }
  }, [errorCount]);

  const handleViewVersion = useCallback((_version: number) => {
    setSnackbar({ open: true, message: `Viewing version ${_version} snapshot`, severity: 'success' });
  }, []);

  const handleRollback = useCallback(async (version: number) => {
    setVersionLoading(true);
    try {
      await assessmentTypeAuthoringApi.rollback(persistedIdRef.current, version);
      const data = await assessmentTypeAuthoringApi.getDraft(persistedIdRef.current);
      setAssessment(apiToToolkit(data));
      isDirtyRef.current = false;
      setHasUnsavedChanges(false);
      setSnackbar({ open: true, message: `Rolled back to version ${version}`, severity: 'success' });
    } catch (err: unknown) {
      setSnackbar({
        open: true,
        message: err instanceof Error ? err.message : 'Rollback failed',
        severity: 'error',
      });
    } finally {
      setVersionLoading(false);
    }
  }, []);

  /* ── Early returns (after all hooks) ────────────────────────────────── */
  if (loading) {
    return (
      <Box sx={{ display: 'flex', justifyContent: 'center', alignItems: 'center', height: 'calc(100vh - 100px)' }}>
        <CircularProgress />
        <Typography sx={{ ml: 2 }} color="text.secondary">Loading assessment type…</Typography>
      </Box>
    );
  }

  if (loadError) {
    return (
      <Box sx={{ display: 'flex', flexDirection: 'column', alignItems: 'center', py: 8, gap: 2 }}>
        <Alert severity="error">{loadError}</Alert>
        <Button startIcon={<ArrowBackIcon />} onClick={() => navigate('/admin/toolkit')}>
          Back to Toolkit
        </Button>
      </Box>
    );
  }

  /* ── Step renderers ─────────────────────────────────────────────────── */

  const renderMetadata = () => (
    <Box sx={{ maxWidth: 700, mx: 'auto', py: 3, px: 2, overflow: 'auto', flex: 1 }}>
      <Typography variant="h6" fontWeight={600} sx={{ mb: 1 }}>
        Assessment Metadata
      </Typography>
      <Typography variant="body2" color="text.secondary" sx={{ mb: 3 }}>
        Configure the basic information for your assessment type.
      </Typography>
      <TextField
        label="Assessment Title"
        fullWidth
        value={assessment.title}
        onChange={e => handleMetadataChange('title', e.target.value)}
        sx={{ mb: 2 }}
        helperText="A clear, descriptive name for this assessment type"
      />
      <TextField
        label="Description"
        fullWidth
        multiline
        rows={4}
        value={assessment.description}
        onChange={e => handleMetadataChange('description', e.target.value)}
        sx={{ mb: 3 }}
        helperText="Explain what this assessment measures and who it's for"
      />
      <Box sx={{ display: 'flex', gap: 1, flexWrap: 'wrap' }}>
        <Chip label={`Version ${assessment.version}`} size="small" variant="outlined" />
        <Chip
          label={assessment.status === 'published' ? 'Published' : 'Draft'}
          color={assessment.status === 'published' ? 'success' : 'default'}
          size="small"
          variant="outlined"
        />
        {hasUnsavedChanges && (
          <Chip label="Unsaved Changes" color="warning" size="small" variant="outlined" />
        )}
      </Box>
    </Box>
  );

  const renderSections = () => (
    <Box sx={{ display: 'flex', height: '100%', overflow: 'hidden' }}>
      <Paper
        elevation={0}
        sx={{
          width: 320, minWidth: 320,
          borderRight: `1px solid ${tokens.colors.outlineVariant}`,
          borderRadius: 0, overflow: 'hidden',
          display: 'flex', flexDirection: 'column',
        }}
      >
        <SectionBuilder
          sections={assessment.sections}
          selectedSectionId={selectedSectionId}
          onSectionsChange={handleSectionsChange}
          onSelectSection={setSelectedSectionId}
        />
      </Paper>
      <Box sx={{ flex: 1, overflow: 'auto', p: 3 }}>
        {selectedSection ? (
          <Box>
            <Typography variant="h6" fontWeight={600} sx={{ mb: 1 }}>
              {selectedSection.title || 'Untitled Section'}
            </Typography>
            <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
              {selectedSection.questions.length} question{selectedSection.questions.length !== 1 ? 's' : ''}
              {' · '}Weight: {selectedSection.weight}%
            </Typography>
            <Typography variant="body2" color="text.secondary">
              Edit section details in the sidebar. Proceed to the <strong>Questions</strong> step to add and configure questions.
            </Typography>
          </Box>
        ) : (
          <Box sx={{ textAlign: 'center', py: 8 }}>
            <Typography variant="h6" color="text.secondary" sx={{ mb: 1 }}>
              {assessment.sections.length === 0
                ? 'Add a section to get started'
                : 'Select a section from the sidebar'}
            </Typography>
            <Typography variant="body2" color="text.secondary">
              Sections organize your assessment into logical groups of questions.
            </Typography>
          </Box>
        )}
      </Box>
    </Box>
  );

  const renderQuestions = () => (
    <Box sx={{ display: 'flex', height: '100%', overflow: 'hidden' }}>
      <Paper
        elevation={0}
        sx={{
          width: 280, minWidth: 280,
          borderRight: `1px solid ${tokens.colors.outlineVariant}`,
          borderRadius: 0, overflow: 'hidden',
          display: 'flex', flexDirection: 'column',
        }}
      >
        <SectionBuilder
          sections={assessment.sections}
          selectedSectionId={selectedSectionId}
          onSectionsChange={handleSectionsChange}
          onSelectSection={setSelectedSectionId}
        />
      </Paper>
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
                ? 'Add a section first (go to Sections step)'
                : 'Select a section to edit its questions'}
            </Typography>
            <Typography variant="body2" color="text.secondary">
              Build your assessment by adding questions and configuring rubric levels.
            </Typography>
          </Box>
        )}
      </Box>
    </Box>
  );

  const renderPreview = () => (
    <Box sx={{ flex: 1, overflow: 'auto', p: 3 }}>
      <AssessmentPreview assessment={assessment} />
    </Box>
  );

  const renderPublish = () => (
    <Box sx={{ maxWidth: 700, mx: 'auto', py: 3, px: 2, overflow: 'auto', flex: 1 }}>
      <Typography variant="h6" fontWeight={600} sx={{ mb: 1 }}>
        Review &amp; Publish
      </Typography>
      <Typography variant="body2" color="text.secondary" sx={{ mb: 3 }}>
        Review validation results and publish when ready.
      </Typography>

      {/* Validation summary */}
      <Paper
        elevation={0}
        sx={{
          border: `1px solid ${tokens.colors.outlineVariant}`,
          borderRadius: 2, mb: 3, overflow: 'hidden',
        }}
      >
        <Box
          sx={{
            px: 2, py: 1.5,
            backgroundColor: tokens.colors.surfaceContainerLow,
            display: 'flex', alignItems: 'center', gap: 1,
          }}
        >
          {errorCount > 0 ? (
            <ErrorOutlineIcon sx={{ color: tokens.colors.error, fontSize: 20 }} />
          ) : warningCount > 0 ? (
            <WarningAmberIcon sx={{ color: tokens.status.warning, fontSize: 20 }} />
          ) : (
            <CheckCircleIcon sx={{ color: tokens.status.success, fontSize: 20 }} />
          )}
          <Typography variant="subtitle2" fontWeight={600}>
            {errorCount > 0
              ? `${errorCount} error(s) must be fixed before publishing`
              : warningCount > 0
              ? `${warningCount} warning(s) — review recommended`
              : 'All validation checks passed'}
          </Typography>
        </Box>
        {warnings.length > 0 && (
          <List dense disablePadding>
            {warnings.map((w, i) => (
              <ListItem
                key={i}
                sx={{
                  borderTop: `1px solid ${tokens.colors.outlineVariant}`,
                  py: 1, px: 2,
                }}
              >
                <ListItemIcon sx={{ minWidth: 32 }}>
                  {w.type === 'error' ? (
                    <ErrorOutlineIcon sx={{ fontSize: 18, color: tokens.colors.error }} />
                  ) : (
                    <WarningAmberIcon sx={{ fontSize: 18, color: tokens.status.warning }} />
                  )}
                </ListItemIcon>
                <ListItemText
                  primary={w.message}
                  primaryTypographyProps={{ variant: 'body2' }}
                />
              </ListItem>
            ))}
          </List>
        )}
      </Paper>

      {/* Version History */}
      <Box sx={{ mb: 3 }}>
        <VersionHistory
          versions={versionHistory}
          currentVersion={assessment.version}
          publishedVersion={assessment.publishedVersion}
          onViewVersion={handleViewVersion}
          onRollback={handleRollback}
          loading={versionLoading}
        />
      </Box>

      {/* Publish actions */}
      <Box sx={{ display: 'flex', gap: 2, justifyContent: 'center' }}>
        <Button
          variant="outlined"
          startIcon={<SaveIcon />}
          onClick={handleSaveDraft}
          disabled={saveStatus === 'saving'}
        >
          Save Draft
        </Button>
        <Tooltip
          title={
            errorCount > 0
              ? `Fix ${errorCount} error(s) before publishing`
              : 'Publish this assessment type'
          }
        >
          <span>
            <Button
              variant="contained"
              startIcon={<PublishIcon />}
              onClick={handlePublish}
              disabled={errorCount > 0 || saveStatus === 'saving'}
              size="large"
            >
              Publish Assessment
            </Button>
          </span>
        </Tooltip>
      </Box>
    </Box>
  );

  const stepRenderers = [renderMetadata, renderSections, renderQuestions, renderPreview, renderPublish];

  /* ── Render ─────────────────────────────────────────────────────────── */

  return (
    <>
      <Box sx={{ display: 'flex', flexDirection: 'column', height: 'calc(100vh - 100px)' }}>

        {/* ── Top toolbar ─────────────────────────────────────────── */}
        <Paper
          elevation={0}
          sx={{
            px: 2, py: 1,
            display: 'flex', alignItems: 'center', gap: 1, flexWrap: 'wrap',
            borderBottom: `1px solid ${tokens.colors.outlineVariant}`,
            borderRadius: 0,
          }}
        >
          <Button
            startIcon={<ArrowBackIcon />}
            size="small"
            onClick={() => navigate('/admin/toolkit')}
          >
            Back
          </Button>

          <Divider orientation="vertical" flexItem sx={{ mx: 0.5 }} />

          <Typography
            variant="h6"
            fontWeight={600}
            noWrap
            sx={{ flex: 1, minWidth: 150 }}
            data-testid="assessment-title"
          >
            {assessment.title || 'Untitled Assessment'}
          </Typography>

          <Chip
            label={assessment.status === 'published' ? 'Published' : 'Draft'}
            color={assessment.status === 'published' ? 'success' : 'default'}
            size="small"
            variant="outlined"
          />
          {hasUnsavedChanges && (
            <Chip label="Unsaved" color="warning" size="small" variant="outlined" />
          )}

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
            {saveStatus === 'saving' ? 'Saving…' : saveStatus === 'saved' ? 'Saved' : 'Save Draft'}
          </Button>
          <Tooltip
            title={errorCount > 0 ? `Fix ${errorCount} error(s) before publishing` : 'Publish assessment'}
          >
            <span>
              <Button
                startIcon={<PublishIcon />}
                size="small"
                variant="contained"
                onClick={handlePublish}
                disabled={errorCount > 0 || saveStatus === 'saving'}
                data-testid="publish-button"
              >
                Publish
              </Button>
            </span>
          </Tooltip>
        </Paper>

        {/* ── Guided workflow stepper ─────────────────────────────── */}
        <Paper
          elevation={0}
          sx={{
            px: 3, py: 1.5,
            borderBottom: `1px solid ${tokens.colors.outlineVariant}`,
            borderRadius: 0,
          }}
        >
          <Stepper nonLinear activeStep={activeStep}>
            {WORKFLOW_STEPS.map((label, index) => (
              <Step key={label} completed={stepCompleted[index] ?? false}>
                <StepButton onClick={() => setActiveStep(index)}>
                  {label}
                </StepButton>
              </Step>
            ))}
          </Stepper>
        </Paper>

        {/* ── Step content ────────────────────────────────────────── */}
        <Box sx={{ flex: 1, display: 'flex', flexDirection: 'column', overflow: 'hidden' }}>
          {stepRenderers[activeStep]?.()}
        </Box>

        {/* ── Bottom status bar ───────────────────────────────────── */}
        <Paper
          elevation={0}
          sx={{
            px: 2, py: 0.75,
            display: 'flex', alignItems: 'center', gap: 2,
            borderTop: `1px solid ${tokens.colors.outlineVariant}`,
            borderRadius: 0,
            backgroundColor: tokens.colors.surfaceContainerLow,
            flexWrap: 'wrap',
          }}
        >
          {(errorCount > 0 || warningCount > 0) && (
            <Tooltip title="Toggle validation details">
              <IconButton
                size="small"
                onClick={() => setWarningsExpanded(prev => !prev)}
                aria-label="Toggle validation details"
                aria-expanded={warningsExpanded}
                aria-controls="validation-panel"
                sx={{ p: 0.5 }}
              >
                {warningsExpanded
                  ? <ExpandLessIcon sx={{ fontSize: 16 }} />
                  : <ExpandMoreIcon sx={{ fontSize: 16 }} />}
              </IconButton>
            </Tooltip>
          )}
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
              <WarningAmberIcon sx={{ fontSize: 16, color: tokens.status.warning }} />
              <Typography variant="caption" sx={{ color: tokens.status.warning }}>
                {warningCount} warning{warningCount !== 1 ? 's' : ''}
              </Typography>
            </Box>
          )}
          <Typography variant="caption" color="text.secondary">
            Weights: {totalWeight}%{totalWeight !== 100 && assessment.sections.length > 0 ? ' ⚠' : ''}
          </Typography>
          <Box sx={{ flex: 1 }} />
          <Typography variant="caption" color="text.secondary">
            Step {activeStep + 1} of {WORKFLOW_STEPS.length}
          </Typography>
          <Typography variant="caption" color="text.secondary">
            Last modified: {new Date(assessment.lastModified).toLocaleTimeString()}
          </Typography>
        </Paper>

        {/* ── Expandable validation panel ─────────────────────────── */}
        <Collapse in={warningsExpanded}>
          <Paper
            id="validation-panel"
            role="region"
            aria-label="Validation messages"
            aria-live="polite"
            elevation={0}
            sx={{
              px: 2, py: 1,
              borderTop: `1px solid ${tokens.colors.outlineVariant}`,
              borderRadius: 0,
              backgroundColor: tokens.colors.surfaceContainerLowest,
              maxHeight: 200, overflow: 'auto',
            }}
          >
            {warnings.map((w, i) => (
              <Box key={i} sx={{ display: 'flex', alignItems: 'center', gap: 1, py: 0.5 }}>
                {w.type === 'error' ? (
                  <ErrorOutlineIcon sx={{ fontSize: 14, color: tokens.colors.error }} />
                ) : (
                  <WarningAmberIcon sx={{ fontSize: 14, color: tokens.status.warning }} />
                )}
                <Typography
                  variant="caption"
                  sx={{
                    color: w.type === 'error'
                      ? tokens.colors.error
                      : tokens.status.warning,
                  }}
                >
                  {w.message}
                </Typography>
              </Box>
            ))}
          </Paper>
        </Collapse>
      </Box>

      {/* ── Snackbar ──────────────────────────────────────────────── */}
      <Snackbar
        open={snackbar.open}
        autoHideDuration={4000}
        onClose={() => setSnackbar(prev => ({ ...prev, open: false }))}
        anchorOrigin={{ vertical: 'bottom', horizontal: 'center' }}
      >
        <Alert
          severity={snackbar.severity}
          onClose={() => setSnackbar(prev => ({ ...prev, open: false }))}
          variant="filled"
        >
          {snackbar.message}
        </Alert>
      </Snackbar>
    </>
  );
}

/* ─────────────────────────────────────────────────────────────────────── */
/* Main export — routes to list view or editor based on :id param        */
/* ─────────────────────────────────────────────────────────────────────── */

export default function AuthoringToolkit() {
  const { id } = useParams<{ id?: string }>();

  if (!id) {
    return <TypeListView />;
  }

  return <AuthoringEditor typeId={id} />;
}
