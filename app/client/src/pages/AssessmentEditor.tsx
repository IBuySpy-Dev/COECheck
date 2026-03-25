import { useState, useEffect, useCallback, useRef } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import {
  Box, Typography, Grid, Paper, Button, Chip, Alert,
  LinearProgress, Radio, RadioGroup, FormControlLabel,
  Divider, List, ListItemButton, ListItemText, ListItemIcon,
  Snackbar,
} from '@mui/material';
import ArrowBackIcon from '@mui/icons-material/ArrowBack';
import SaveIcon from '@mui/icons-material/Save';
import CheckCircleIcon from '@mui/icons-material/CheckCircle';
import CheckCircleOutlineIcon from '@mui/icons-material/CheckCircleOutline';
import RadioButtonUncheckedIcon from '@mui/icons-material/RadioButtonUnchecked';
import { assessmentApi } from '@/api/assessments';
import { adminConfigApi } from '@/api/admin-config';
import { schemaApi } from '@/api/schema';
import { useScoring } from '@/hooks/useScoring';
import LoadingSpinner from '@/components/common/LoadingSpinner';
import { tokens } from '@/theme/theme';
import type { Assessment, AssessmentSchema, OptionsSchemaItem } from '@/types/assessment';

function formatTitle(key: string): string {
  return key.replace(/_/g, ' ').replace(/\b\w/g, c => c.toUpperCase());
}

export default function AssessmentEditor() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { calculateSectionAverage } = useScoring();

  const [assessment, setAssessment] = useState<Assessment | null>(null);
  const [schema, setSchema] = useState<AssessmentSchema | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [snackbar, setSnackbar] = useState<string | null>(null);
  const [locked, setLocked] = useState(false);

  // Local responses mirror: { sectionKey: { itemKey: numericValue } }
  const [responses, setResponses] = useState<Record<string, Record<string, number>>>({});
  const [activeSectionIndex, setActiveSectionIndex] = useState(0);
  const [dirty, setDirty] = useState(false);
  const autoSaveTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  // Load assessment + schema
  useEffect(() => {
    if (!id) return;
    setLoading(true);
    assessmentApi.getById(id)
      .then(async (data) => {
        setAssessment(data);

        // Check if this assessment is locked
        if ((data.status === 'completed' || data.status === 'submitted') && !data.unlockedForEdit) {
          try {
            const config = await adminConfigApi.getConfig();
            if (!config?.assessment?.allowEditCompleted) {
              setLocked(true);
            }
          } catch {
            setLocked(true);
          }
        }
        // Populate local responses from existing sections
        const existing: Record<string, Record<string, number>> = {};
        if (data.sections) {
          for (const [key, section] of Object.entries(data.sections)) {
            if (section?.scores) {
              existing[key] = { ...section.scores };
            }
          }
        }
        setResponses(existing);

        if (data.assessmentType || data.category) {
          try {
            const schemaData = await schemaApi.getByType(data.assessmentType || data.category);
            setSchema(schemaData);
          } catch {
            // Schema load failure is non-fatal
          }
        }
      })
      .catch(err => setError(err.message))
      .finally(() => setLoading(false));
  }, [id]);

  // Build section list from schema
  const sections = schema ? Object.entries(schema.values) : [];

  // Progress calculation
  const totalQuestions = sections.reduce((sum, [, sectionData]) => {
    const sd = sectionData as Record<string, unknown>;
    const isLevels = Object.keys(sd).some(k => k.startsWith('level_'));
    if (isLevels) return sum + 1;
    const groups = Object.entries(sd).filter(
      ([k, v]) => Array.isArray(v) && !['name', 'description', 'type', 'weight'].includes(k),
    );
    return sum + groups.length;
  }, 0);

  const answeredQuestions = Object.values(responses).reduce(
    (sum, s) => sum + Object.keys(s).length, 0,
  );
  const percentComplete = totalQuestions > 0 ? Math.round((answeredQuestions / totalQuestions) * 100) : 0;

  // Section completion check
  const isSectionComplete = useCallback((sectionKey: string, sectionData: unknown) => {
    const sd = sectionData as Record<string, unknown>;
    const sectionResponses = responses[sectionKey] || {};
    const isLevels = Object.keys(sd).some(k => k.startsWith('level_'));
    if (isLevels) return sectionResponses[sectionKey] !== undefined;
    const groups = Object.entries(sd).filter(
      ([k, v]) => Array.isArray(v) && !['name', 'description', 'type', 'weight'].includes(k),
    );
    return groups.every(([groupKey]) => sectionResponses[groupKey] !== undefined);
  }, [responses]);

  // Auto-save logic (debounced 2s)
  const doAutoSave = useCallback(async () => {
    if (!id || !dirty) return;
    try {
      const sectionPayload: Record<string, { title: string; scores: Record<string, number> }> = {};
      for (const [key, scores] of Object.entries(responses)) {
        sectionPayload[key] = { title: formatTitle(key), scores };
      }
      await assessmentApi.saveResponses(id, sectionPayload);
      setDirty(false);
    } catch {
      // Silent fail for auto-save
    }
  }, [id, dirty, responses]);

  useEffect(() => {
    if (!dirty) return;
    if (autoSaveTimer.current) clearTimeout(autoSaveTimer.current);
    autoSaveTimer.current = setTimeout(() => {
      doAutoSave();
    }, 2000);
    return () => {
      if (autoSaveTimer.current) clearTimeout(autoSaveTimer.current);
    };
  }, [dirty, doAutoSave]);

  const handleResponse = (sectionKey: string, itemKey: string, value: number) => {
    setResponses(prev => ({
      ...prev,
      [sectionKey]: { ...prev[sectionKey], [itemKey]: value },
    }));
    setDirty(true);
  };

  const handleSaveDraft = async () => {
    if (!id) return;
    setSaving(true);
    try {
      const sectionPayload: Record<string, { title: string; scores: Record<string, number> }> = {};
      for (const [key, scores] of Object.entries(responses)) {
        sectionPayload[key] = { title: formatTitle(key), scores };
      }
      await assessmentApi.saveResponses(id, sectionPayload);
      setDirty(false);
      setSnackbar('Draft saved successfully');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to save draft');
    } finally {
      setSaving(false);
    }
  };

  const handleSubmit = async () => {
    if (!id) return;
    setSaving(true);
    try {
      // Save final responses
      const sectionPayload: Record<string, { title: string; scores: Record<string, number> }> = {};
      for (const [key, scores] of Object.entries(responses)) {
        sectionPayload[key] = { title: formatTitle(key), scores };
      }
      await assessmentApi.saveResponses(id, sectionPayload);
      // Mark as completed
      await assessmentApi.updateStatus(id, 'completed');
      navigate(`/assessment/review/${id}`);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to submit assessment');
    } finally {
      setSaving(false);
    }
  };

  if (loading) return <LoadingSpinner message="Loading assessment editor..." />;
  if (error && !assessment) return <Typography color="error">{error}</Typography>;
  if (!assessment) return <Typography>Assessment not found.</Typography>;
  if (locked) {
    return (
      <Box>
        <Button startIcon={<ArrowBackIcon />} onClick={() => navigate(-1)} sx={{ mb: 2 }}>
          Go Back
        </Button>
        <Alert severity="warning" sx={{ mb: 2 }}>
          This assessment is locked because it has been completed. An administrator must unlock it before it can be edited.
        </Alert>
      </Box>
    );
  }

  const currentSection = sections[activeSectionIndex];

  return (
    <Box>
      {/* Header */}
      <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', mb: 2, flexWrap: 'wrap', gap: 2 }}>
        <Box>
          <Button startIcon={<ArrowBackIcon />} onClick={() => navigate('/dashboard')} sx={{ mb: 1 }}>
            Back to Dashboard
          </Button>
          <Typography variant="h4" fontWeight={700}>
            {assessment.title || 'Edit Assessment'}
          </Typography>
          <Box sx={{ display: 'flex', gap: 1, mt: 1 }}>
            <Chip label={assessment.status} size="small" color={assessment.status === 'draft' ? 'default' : 'warning'} />
            <Chip label={assessment.assessmentType || assessment.category} variant="outlined" size="small" />
            {dirty && <Chip label="Unsaved changes" size="small" color="info" variant="outlined" />}
          </Box>
        </Box>
        <Box sx={{ display: 'flex', gap: 1 }}>
          <Button variant="outlined" startIcon={<SaveIcon />} onClick={handleSaveDraft} disabled={saving || !dirty}>
            {saving ? 'Saving...' : 'Save Draft'}
          </Button>
          <Button
            variant="contained"
            color="success"
            startIcon={<CheckCircleIcon />}
            onClick={handleSubmit}
            disabled={saving || percentComplete < 100}
          >
            Submit
          </Button>
        </Box>
      </Box>

      {error && (
        <Alert severity="error" sx={{ mb: 2 }} onClose={() => setError(null)}>
          {error}
        </Alert>
      )}

      {/* Progress bar */}
      <Paper elevation={0} sx={{ p: 2, mb: 3, border: `1px solid ${tokens.colors.outlineVariant}`, borderRadius: 2 }}>
        <Box sx={{ display: 'flex', justifyContent: 'space-between', mb: 1 }}>
          <Typography variant="body2" color="text.secondary">
            Progress: {answeredQuestions} of {totalQuestions} questions answered
          </Typography>
          <Typography variant="body2" fontWeight={600} color="primary">
            {percentComplete}%
          </Typography>
        </Box>
        <LinearProgress
          variant="determinate"
          value={percentComplete}
          sx={{ height: 8, borderRadius: 4 }}
        />
      </Paper>

      <Grid container spacing={3}>
        {/* Section navigation sidebar */}
        <Grid size={{ xs: 12, md: 3 }}>
          <Paper elevation={0} sx={{ border: `1px solid ${tokens.colors.outlineVariant}`, borderRadius: 2 }}>
            <Typography variant="subtitle2" fontWeight={600} sx={{ p: 2, pb: 1 }}>
              Sections
            </Typography>
            <List dense disablePadding>
              {sections.map(([sectionKey, sectionData], index) => {
                const complete = isSectionComplete(sectionKey, sectionData);
                const sectionScores = responses[sectionKey] || {};
                const avg = Object.keys(sectionScores).length > 0
                  ? calculateSectionAverage(sectionScores)
                  : 0;
                return (
                  <ListItemButton
                    key={sectionKey}
                    selected={index === activeSectionIndex}
                    onClick={() => setActiveSectionIndex(index)}
                    sx={{ py: 1 }}
                  >
                    <ListItemIcon sx={{ minWidth: 32 }}>
                      {complete
                        ? <CheckCircleOutlineIcon fontSize="small" color="success" />
                        : <RadioButtonUncheckedIcon fontSize="small" color="disabled" />}
                    </ListItemIcon>
                    <ListItemText
                      primary={formatTitle(sectionKey)}
                      secondary={Object.keys(sectionScores).length > 0 ? `Avg: ${avg.toFixed(1)}` : undefined}
                      primaryTypographyProps={{ variant: 'body2', fontWeight: index === activeSectionIndex ? 600 : 400 }}
                    />
                  </ListItemButton>
                );
              })}
            </List>
          </Paper>
        </Grid>

        {/* Section content */}
        <Grid size={{ xs: 12, md: 9 }}>
          {currentSection ? (
            <Paper elevation={0} sx={{ p: 3, border: `1px solid ${tokens.colors.outlineVariant}`, borderRadius: 2 }}>
              <Typography variant="h5" fontWeight={600} gutterBottom>
                {formatTitle(currentSection[0])}
              </Typography>
              <Divider sx={{ mb: 3 }} />
              {renderEditorSection(currentSection[0], currentSection[1], responses, handleResponse, schema)}

              {/* Section navigation */}
              <Box sx={{ display: 'flex', justifyContent: 'space-between', mt: 4 }}>
                <Button
                  disabled={activeSectionIndex === 0}
                  onClick={() => setActiveSectionIndex(i => i - 1)}
                >
                  Previous Section
                </Button>
                {activeSectionIndex < sections.length - 1 ? (
                  <Button
                    variant="contained"
                    onClick={() => setActiveSectionIndex(i => i + 1)}
                  >
                    Next Section
                  </Button>
                ) : (
                  <Button
                    variant="contained"
                    color="success"
                    startIcon={<CheckCircleIcon />}
                    onClick={handleSubmit}
                    disabled={saving || percentComplete < 100}
                  >
                    Submit Assessment
                  </Button>
                )}
              </Box>
            </Paper>
          ) : (
            <Typography color="text.secondary">
              No schema available for this assessment type.
            </Typography>
          )}
        </Grid>
      </Grid>

      <Snackbar
        open={!!snackbar}
        autoHideDuration={3000}
        onClose={() => setSnackbar(null)}
        message={snackbar}
      />
    </Box>
  );
}

// ---------------------------------------------------------------------------
// Render helpers
// ---------------------------------------------------------------------------

function renderEditorSection(
  sectionKey: string,
  section: unknown,
  responses: Record<string, Record<string, number>>,
  onResponse: (sectionKey: string, itemKey: string, value: number) => void,
  _schema: AssessmentSchema | null,
) {
  if (typeof section !== 'object' || section === null) return null;
  const sectionObj = section as Record<string, unknown>;
  const isLevels = Object.keys(sectionObj).some(k => k.startsWith('level_'));

  if (isLevels) {
    const description = sectionObj.description as string | undefined;
    const levels = Object.entries(sectionObj)
      .filter(([k]) => k.startsWith('level_'))
      .sort(
        ([, a], [, b]) =>
          ((a as Record<string, number>).value ?? 0) -
          ((b as Record<string, number>).value ?? 0),
      );

    const selectedValue = responses[sectionKey]?.[sectionKey];

    return (
      <Box>
        {description && (
          <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
            {description}
          </Typography>
        )}
        <RadioGroup
          value={selectedValue ?? ''}
          onChange={e => onResponse(sectionKey, sectionKey, Number(e.target.value))}
        >
          {levels.map(([levelKey, levelData]) => {
            const level = levelData as Record<string, unknown>;
            const value = level.value as number;
            const isSelected = selectedValue === value;
            return (
              <Paper
                key={levelKey}
                elevation={0}
                sx={{
                  p: 2,
                  mb: 1.5,
                  border: `2px solid ${isSelected ? tokens.colors.primary : tokens.colors.outlineVariant}`,
                  borderRadius: 2,
                  bgcolor: isSelected ? `${tokens.colors.primaryContainer}20` : 'transparent',
                  cursor: 'pointer',
                  transition: 'all 0.2s',
                  '&:hover': { borderColor: tokens.colors.primary, bgcolor: `${tokens.colors.primaryContainer}10` },
                }}
                onClick={() => onResponse(sectionKey, sectionKey, value)}
              >
                <FormControlLabel
                  value={value}
                  control={<Radio />}
                  label={
                    <Box>
                      <Typography variant="body1" fontWeight={600}>
                        Level {value} — {(level.description as string) || levelKey}
                      </Typography>
                    </Box>
                  }
                  sx={{ m: 0, width: '100%' }}
                />
              </Paper>
            );
          })}
        </RadioGroup>
      </Box>
    );
  }

  // Options-based sections
  const groups = Object.entries(sectionObj).filter(
    ([k, v]) => Array.isArray(v) && !['name', 'description', 'type', 'weight'].includes(k),
  );

  return groups.map(([groupKey, options]) => {
    const selectedValue = responses[sectionKey]?.[groupKey];
    return (
      <Box key={groupKey} sx={{ mb: 4 }}>
        <Typography variant="subtitle1" fontWeight={600} sx={{ mb: 1 }}>
          {formatTitle(groupKey)}
        </Typography>
        <Divider sx={{ mb: 2 }} />
        <RadioGroup
          value={selectedValue ?? ''}
          onChange={e => onResponse(sectionKey, groupKey, Number(e.target.value))}
        >
          {(options as OptionsSchemaItem[]).map(option => {
            const isSelected = selectedValue === option.value;
            return (
              <Paper
                key={option.value}
                elevation={0}
                sx={{
                  p: 2,
                  mb: 1,
                  border: `2px solid ${isSelected ? tokens.colors.primary : tokens.colors.outlineVariant}`,
                  borderRadius: 2,
                  bgcolor: isSelected ? `${tokens.colors.primaryContainer}20` : 'transparent',
                  cursor: 'pointer',
                  transition: 'all 0.2s',
                  '&:hover': { borderColor: tokens.colors.primary, bgcolor: `${tokens.colors.primaryContainer}10` },
                }}
                onClick={() => onResponse(sectionKey, groupKey, option.value)}
              >
                <FormControlLabel
                  value={option.value}
                  control={<Radio />}
                  label={
                    <Typography variant="body2">
                      {option.title || `Option ${option.value}`}
                    </Typography>
                  }
                  sx={{ m: 0, width: '100%' }}
                />
              </Paper>
            );
          })}
        </RadioGroup>
      </Box>
    );
  });
}
