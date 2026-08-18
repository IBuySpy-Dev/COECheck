import { useState, useEffect } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import {
  Box, Typography, Grid, Card, CardContent, CardActionArea,
  Button, Stepper, Step, StepLabel, Paper, Radio, RadioGroup,
  FormControlLabel, Chip, Alert, LinearProgress, Divider,
} from '@mui/material';
import ArrowBackIcon from '@mui/icons-material/ArrowBack';
import ArrowForwardIcon from '@mui/icons-material/ArrowForward';
import CheckCircleIcon from '@mui/icons-material/CheckCircle';
import { assessmentTypeApi } from '@/api/types';
import { schemaApi } from '@/api/schema';
import { assessmentApi } from '@/api/assessments';
import { useAuthContext } from '@/auth/AuthProvider';
import LoadingSpinner from '@/components/common/LoadingSpinner';
import { tokens } from '@/theme/theme';
import type { AssessmentType, AssessmentSchema } from '@/types/assessment';

export default function NewAssessment() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const { userInfo } = useAuthContext();

  const [step, setStep] = useState(0); // 0 = select type, 1 = take assessment
  const [types, setTypes] = useState<AssessmentType[]>([]);
  const [selectedType, setSelectedType] = useState<AssessmentType | null>(null);
  const [schema, setSchema] = useState<AssessmentSchema | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Assessment responses: { sectionKey: { itemKey: numericValue } }
  const [responses, setResponses] = useState<Record<string, Record<string, number>>>({});
  const [currentSectionIndex, setCurrentSectionIndex] = useState(0);
  const [saving, setSaving] = useState(false);

  // Load assessment types on mount
  useEffect(() => {
    assessmentTypeApi.getAvailable()
      .then(data => {
        const list = Array.isArray(data) ? data : [data];
        setTypes(list);
        // Auto-select if type specified in URL query param
        const typeParam = searchParams.get('type');
        if (typeParam) {
          const found = list.find((t: AssessmentType) => t.id === typeParam);
          if (found) {
            setSelectedType(found);
            setStep(1);
          }
        }
      })
      .catch(err => setError(err.message))
      .finally(() => setLoading(false));
  }, [searchParams]);

  // Load schema when a type is selected
  useEffect(() => {
    if (!selectedType) return;
    setLoading(true);
    schemaApi.getByType(selectedType.id)
      .then(setSchema)
      .catch(err => setError(`Failed to load schema: ${err.message}`))
      .finally(() => setLoading(false));
  }, [selectedType]);

  const handleSelectType = (type: AssessmentType) => {
    setSelectedType(type);
    setStep(1);
  };

  const handleResponse = (sectionKey: string, itemKey: string, value: number) => {
    setResponses(prev => ({
      ...prev,
      [sectionKey]: {
        ...prev[sectionKey],
        [itemKey]: value,
      },
    }));
  };

  const handleSubmit = async () => {
    if (!selectedType || !userInfo) return;
    setSaving(true);
    try {
      await assessmentApi.create({
        title: `${selectedType.title} — ${new Date().toLocaleDateString()}`,
        category: selectedType.id,
        assessmentType: selectedType.id,
        status: 'completed',
        author: userInfo.profile.name,
        authorEmail: userInfo.profile.upn,
        sections: buildSections(responses),
        created: new Date().toISOString(),
        lastUpdated: new Date().toISOString(),
      });
      navigate('/dashboard');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to save assessment');
    } finally {
      setSaving(false);
    }
  };

  if (loading) return <LoadingSpinner message="Loading..." />;

  const sections = schema ? Object.entries(schema.values) : [];
  const currentSection = sections[currentSectionIndex];
  const totalAnswered = Object.values(responses).reduce(
    (sum, s) => sum + Object.keys(s).length, 0,
  );

  return (
    <Box>
      <Stepper activeStep={step} sx={{ mb: 3 }}>
        <Step><StepLabel>Select Assessment Type</StepLabel></Step>
        <Step><StepLabel>Take Assessment</StepLabel></Step>
      </Stepper>

      {error && (
        <Alert severity="error" sx={{ mb: 2 }} onClose={() => setError(null)}>
          {error}
        </Alert>
      )}

      {/* Step 0 — Type selection */}
      {step === 0 && (
        <Box>
          <Typography component="h1" variant="h5" fontWeight={600} sx={{ mb: 3 }}>
            Choose an Assessment Type
          </Typography>
          <Grid container spacing={3}>
            {types.map(type => (
              <Grid size={{ xs: 12, sm: 6, md: 4 }} key={type.id}>
                <Card
                  elevation={0}
                  sx={{ border: `1px solid ${tokens.colors.outlineVariant}`, height: '100%' }}
                >
                  <CardActionArea onClick={() => handleSelectType(type)} sx={{ height: '100%' }} aria-label={`${type.title}: ${type.description}`}>
                    <CardContent sx={{ p: 3 }}>
                      <Typography variant="h6" fontWeight={600} gutterBottom>
                        {type.title}
                      </Typography>
                      <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
                        {type.description}
                      </Typography>
                      {type.isDefault && <Chip label="Default" size="small" color="primary" />}
                      {type.sections?.length > 0 && (
                        <Typography
                          variant="caption"
                          display="block"
                          sx={{ mt: 1 }}
                          color="text.secondary"
                        >
                          {type.sections.length} sections
                        </Typography>
                      )}
                    </CardContent>
                  </CardActionArea>
                </Card>
              </Grid>
            ))}
          </Grid>
        </Box>
      )}

      {/* Step 1 — Take assessment */}
      {step === 1 && schema && currentSection && (
        <Box>
          {/* Assessment type title */}
          {selectedType && (
            <Typography variant="h5" fontWeight={700} sx={{ mb: 2 }}>
              {selectedType.title}
            </Typography>
          )}

          {/* Progress indicator */}
          <Box sx={{ mb: 3 }}>
            <Box sx={{ display: 'flex', justifyContent: 'space-between', mb: 1 }}>
              <Typography variant="body2" color="text.secondary">
                Section {currentSectionIndex + 1} of {sections.length}
              </Typography>
              <Typography variant="body2" color="text.secondary">
                {totalAnswered} answered
              </Typography>
            </Box>
            <LinearProgress
              variant="determinate"
              value={(currentSectionIndex / sections.length) * 100}
              sx={{ height: 6, borderRadius: 3 }}
            />
          </Box>

          {/* Section content */}
          <Paper
            elevation={0}
            sx={{ p: 3, borderRadius: 2, border: `1px solid ${tokens.colors.outlineVariant}` }}
          >
            <Typography variant="h5" fontWeight={600} gutterBottom>
              {formatSectionTitle(currentSection[0])}
            </Typography>

            {renderSectionItems(
              currentSection[0],
              currentSection[1],
              responses,
              handleResponse,
            )}
          </Paper>

          {/* Navigation buttons */}
          <Box sx={{ display: 'flex', justifyContent: 'space-between', mt: 3 }}>
            <Button
              startIcon={<ArrowBackIcon />}
              onClick={() =>
                currentSectionIndex > 0
                  ? setCurrentSectionIndex(i => i - 1)
                  : setStep(0)
              }
            >
              {currentSectionIndex > 0 ? 'Previous Section' : 'Back to Types'}
            </Button>

            {currentSectionIndex < sections.length - 1 ? (
              <Button
                variant="contained"
                endIcon={<ArrowForwardIcon />}
                onClick={() => setCurrentSectionIndex(i => i + 1)}
              >
                Next Section
              </Button>
            ) : (
              <Button
                variant="contained"
                color="success"
                endIcon={<CheckCircleIcon />}
                onClick={handleSubmit}
                disabled={saving}
              >
                {saving ? 'Saving...' : 'Submit Assessment'}
              </Button>
            )}
          </Box>
        </Box>
      )}
    </Box>
  );
}

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

function formatSectionTitle(key: string): string {
  return key.replace(/_/g, ' ').replace(/\b\w/g, c => c.toUpperCase());
}

/** Convert flat responses map into Assessment-compatible sections. */
function buildSections(
  responses: Record<string, Record<string, number>>,
): Record<string, { title: string; scores: Record<string, number> }> {
  const out: Record<string, { title: string; scores: Record<string, number> }> = {};
  for (const [sectionKey, items] of Object.entries(responses)) {
    out[sectionKey] = {
      title: formatSectionTitle(sectionKey),
      scores: { ...items },
    };
  }
  return out;
}

/**
 * Render the items inside a section, handling both schema types:
 *  - Levels type: keys like `level_0`, `level_100`, …
 *  - Options type: keys whose values are arrays of OptionsSchemaItem
 */
function renderSectionItems(
  sectionKey: string,
  section: unknown,
  responses: Record<string, Record<string, number>>,
  onResponse: (sectionKey: string, itemKey: string, value: number) => void,
) {
  if (typeof section !== 'object' || section === null) return null;
  const sectionObj = section as Record<string, unknown>;

  // Detect levels-type section (has keys starting with "level_")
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

    return (
      <Box sx={{ mb: 3 }}>
        {description && (
          <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
            {description}
          </Typography>
        )}
        <RadioGroup
          value={responses[sectionKey]?.[sectionKey] ?? ''}
          onChange={e => onResponse(sectionKey, sectionKey, Number(e.target.value))}
        >
          {levels.map(([levelKey, levelData]) => {
            const level = levelData as Record<string, unknown>;
            return (
              <FormControlLabel
                key={levelKey}
                value={level.value as number}
                control={<Radio />}
                label={
                  <Box>
                    <Typography variant="body1" fontWeight={500}>
                      L{String(level.value)} — {(level.description as string) || levelKey}
                    </Typography>
                  </Box>
                }
                sx={{
                  mb: 1,
                  alignItems: 'flex-start',
                  '& .MuiRadio-root': { mt: 0.5 },
                }}
              />
            );
          })}
        </RadioGroup>
      </Box>
    );
  }

  // Options-type: groups whose values are arrays
  const groups = Object.entries(sectionObj).filter(
    ([k, v]) => Array.isArray(v) && !['name', 'description', 'type', 'weight'].includes(k),
  );

  return groups.map(([groupKey, options]) => (
    <Box key={groupKey} sx={{ mb: 4 }}>
      <Typography variant="subtitle1" fontWeight={600} sx={{ mb: 1 }}>
        {formatSectionTitle(groupKey)}
      </Typography>
      <Divider sx={{ mb: 2 }} />
      <RadioGroup
        value={responses[sectionKey]?.[groupKey] ?? ''}
        onChange={e => onResponse(sectionKey, groupKey, Number(e.target.value))}
      >
        {(options as Array<Record<string, unknown>>).map(option => (
          <FormControlLabel
            key={option.value as number}
            value={option.value as number}
            control={<Radio />}
            label={
              <Typography variant="body2">
                {(option.title as string) || `Option ${String(option.value)}`}
              </Typography>
            }
            sx={{ mb: 0.5 }}
          />
        ))}
      </RadioGroup>
    </Box>
  ));
}
