import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import {
  Box, Typography, Grid, Card, CardContent, Paper,
  Chip, Button, Divider, List, ListItem, ListItemIcon, ListItemText, Link,
  Tooltip,
} from '@mui/material';
import ArrowBackIcon from '@mui/icons-material/ArrowBack';
import EditIcon from '@mui/icons-material/Edit';
import LockOpenIcon from '@mui/icons-material/LockOpen';
import ContentCopyIcon from '@mui/icons-material/ContentCopy';
import PrintIcon from '@mui/icons-material/Print';
import LightbulbIcon from '@mui/icons-material/Lightbulb';
import LinkIcon from '@mui/icons-material/Link';
import { assessmentApi } from '@/api/assessments';
import { schemaApi } from '@/api/schema';
import { adminConfigApi } from '@/api/admin-config';
import { useScoring } from '@/hooks/useScoring';
import { useRbac } from '@/hooks/useRbac';
import LoadingSpinner from '@/components/common/LoadingSpinner';
import { tokens, pageHeaderGradient } from '@/theme/theme';
import { type Assessment, type AssessmentSchema, getAuthorName } from '@/types/assessment';

function scoreToProficiency(score: number, schema: AssessmentSchema | null, displayMode: 'descriptive' | 'numeric' | 'both' = 'both'): string {
  const scoring = schema?.scoring;
  if (scoring?.labels) {
    const labels = scoring.labels;
    const rounded = String(Math.round(score));
    const match = labels[rounded];
    if (match) {
      if (displayMode === 'numeric') return rounded;
      if (displayMode === 'descriptive') return match;
      return `${match} (${rounded})`;
    }
    const divideBy = scoring.scale?.divideBy ?? 1;
    const normalized = String(Math.round(score / divideBy));
    const normMatch = labels[normalized];
    if (normMatch) {
      if (displayMode === 'numeric') return normalized;
      if (displayMode === 'descriptive') return normMatch;
      return `${normMatch} (${normalized})`;
    }
  }
  if (score >= 400) {
    if (displayMode === 'numeric') return 'L400';
    if (displayMode === 'descriptive') return 'Expert';
    return 'Expert (L400)';
  }
  if (score >= 300) {
    if (displayMode === 'numeric') return 'L300';
    if (displayMode === 'descriptive') return 'Advanced';
    return 'Advanced (L300)';
  }
  if (score >= 200) {
    if (displayMode === 'numeric') return 'L200';
    if (displayMode === 'descriptive') return 'Intermediate';
    return 'Intermediate (L200)';
  }
  if (score >= 100) {
    if (displayMode === 'numeric') return 'L100';
    if (displayMode === 'descriptive') return 'Foundational';
    return 'Foundational (L100)';
  }
  if (score <= 4) {
    const fallback: Record<number, string> = { 1: 'Beginning', 2: 'Developing', 3: 'Defined', 4: 'Optimized' };
    const label = fallback[Math.round(score)];
    if (label) {
      if (displayMode === 'numeric') return `L${Math.round(score)}`;
      if (displayMode === 'descriptive') return label;
      return `${label} (L${Math.round(score)})`;
    }
    return `Score: ${Math.round(score)}`;
  }
  return `Score: ${Math.round(score)}`;
}

function formatTitle(key: string): string {
  return key.replace(/_/g, ' ').replace(/\b\w/g, c => c.toUpperCase());
}

interface SectionRecommendation {
  actions: string[];
  resources: Array<{ title: string; url: string }>;
}

function getSectionRecommendation(
  sectionKey: string,
  assessment: Assessment,
  schema: AssessmentSchema | null,
): SectionRecommendation {
  if (!schema?.values?.[sectionKey]) return { actions: [], resources: [] };

  const sectionSchema = schema.values[sectionKey];
  const userSection = assessment.sections?.[sectionKey];
  if (!userSection?.scores || typeof sectionSchema !== 'object') return { actions: [], resources: [] };

  const userScore = Object.values(userSection.scores)[0] ?? 0;
  const actions: string[] = [];
  const resources: Array<{ title: string; url: string }> = [];

  interface LevelEntry {
    key: string;
    value?: number;
    suggestedActions?: string[];
    resources?: Array<string | { title?: string; url?: string }>;
    [k: string]: unknown;
  }

  const levelEntries: LevelEntry[] = Object.entries(sectionSchema as Record<string, unknown>)
    .filter(([k]) => k.startsWith('level_'))
    .map(([k, v]) => ({ key: k, ...(v as Record<string, unknown>) } as LevelEntry))
    .sort((a, b) => (a.value ?? 0) - (b.value ?? 0));

  if (levelEntries.length > 0) {
    const nextLevel = levelEntries.find(l => (l.value ?? 0) > userScore);
    const targetLevel = nextLevel ?? levelEntries[levelEntries.length - 1];
    if (targetLevel?.suggestedActions) actions.push(...targetLevel.suggestedActions);
    if (targetLevel?.resources) {
      for (const r of targetLevel.resources) {
        if (typeof r === 'string') {
          resources.push({ title: r.split('/').pop()?.replace(/-/g, ' ') || r, url: r });
        } else if (r.url) {
          resources.push({ title: r.title || r.url, url: r.url });
        }
      }
    }
  } else {
    for (const [, itemData] of Object.entries(sectionSchema as Record<string, unknown>)) {
      if (!Array.isArray(itemData)) continue;
      for (const opt of itemData as Array<Record<string, unknown>>) {
        if (opt.suggestedActions) actions.push(...(opt.suggestedActions as string[]));
        if (opt.suggested) {
          actions.push(...(opt.suggested as Array<{ title: string }>).map(s => s.title));
        }
        if (opt.resources) {
          for (const r of opt.resources as Array<string | { title?: string; url?: string }>) {
            if (typeof r === 'string') resources.push({ title: r.split('/').pop()?.replace(/-/g, ' ') || r, url: r });
            else if (r.url) resources.push({ title: r.title || r.url, url: r.url });
          }
        }
      }
    }
  }

  return { actions: actions.slice(0, 5), resources: resources.slice(0, 3) };
}

export default function AssessmentDetail() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { calculateSectionAverage } = useScoring();
  const { canEditAssessment, privilegeLevel } = useRbac();

  const [assessment, setAssessment] = useState<Assessment | null>(null);
  const [schema, setSchema] = useState<AssessmentSchema | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [duplicating, setDuplicating] = useState(false);
  const [unlocking, setUnlocking] = useState(false);
  const [levelDisplay, setLevelDisplay] = useState<'descriptive' | 'numeric' | 'both'>('both');
  const [allowEditCompleted, setAllowEditCompleted] = useState(false);

  useEffect(() => {
    adminConfigApi.getConfig()
      .then(config => {
        const mode = config?.assessment?.defaultLevelDisplay;
        if (mode === 'descriptive' || mode === 'numeric' || mode === 'both') {
          setLevelDisplay(mode);
        }
        setAllowEditCompleted(config?.assessment?.allowEditCompleted ?? false);
      })
      .catch(() => { /* keep default */ });
  }, []);

  useEffect(() => {
    if (!id) return;
    setLoading(true);
    assessmentApi.getById(id)
      .then(async (data) => {
        setAssessment(data);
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

  const handleDuplicate = async () => {
    if (!id) return;
    setDuplicating(true);
    try {
      const duplicate = await assessmentApi.duplicate(id);
      navigate(`/assessment/${duplicate.id}/edit`);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to duplicate assessment');
    } finally {
      setDuplicating(false);
    }
  };

  const handleUnlock = async () => {
    if (!id) return;
    setUnlocking(true);
    try {
      const updated = await assessmentApi.unlockForEdit(id);
      setAssessment(updated);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to unlock assessment');
    } finally {
      setUnlocking(false);
    }
  };

  const isAdmin = privilegeLevel === 'admin' || privilegeLevel === 'platform-admin';

  if (loading) return <LoadingSpinner message="Loading assessment..." />;
  if (error) return <Typography color="error">{error}</Typography>;
  if (!assessment) return <Typography>Assessment not found.</Typography>;

  const sectionEntries = Object.entries(assessment.sections || {});
  const overallScores = sectionEntries.map(([key, section]) => ({
    key,
    title: section?.title || formatTitle(key),
    average: section?.scores ? calculateSectionAverage(section.scores) : 0,
    questionCount: section?.scores ? Object.keys(section.scores).length : 0,
  }));
  const overallAverage =
    overallScores.length > 0
      ? overallScores.reduce((sum, s) => sum + s.average, 0) / overallScores.length
      : 0;

  const isEditable = canEditAssessment
    && assessment.status !== 'submitted'
    && (assessment.status !== 'completed' || allowEditCompleted || assessment.unlockedForEdit);
  const isLocked = (assessment.status === 'completed' || assessment.status === 'submitted')
    && !allowEditCompleted && !assessment.unlockedForEdit;
  const canUnlock = isAdmin && isLocked;
  const statusColor = assessment.status === 'completed' ? 'success'
    : assessment.status === 'submitted' ? 'info'
    : assessment.status === 'in-progress' ? 'warning' : 'default';

  return (
    <Box>
      {/* Header */}
      <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', mb: 3, flexWrap: 'wrap', gap: 2 }}>
        <Box>
          <Button startIcon={<ArrowBackIcon />} onClick={() => navigate('/dashboard')} sx={{ mb: 1 }}>
            Back to Dashboard
          </Button>
          <Typography variant="h4" fontWeight={700}>
            {assessment.title || 'Assessment Detail'}
          </Typography>
          <Box sx={{ display: 'flex', gap: 1, mt: 1, flexWrap: 'wrap' }}>
            <Chip label={assessment.status} color={statusColor} size="small" />
            <Chip label={assessment.assessmentType || assessment.category} variant="outlined" size="small" />
            {assessment.author && (
              <Chip label={`By: ${getAuthorName(assessment.author)}`} variant="outlined" size="small" />
            )}
          </Box>
          <Typography variant="caption" color="text.secondary" sx={{ mt: 1, display: 'block' }}>
            Created: {new Date(assessment.created).toLocaleDateString()}
            {assessment.lastUpdated && ` · Updated: ${new Date(assessment.lastUpdated).toLocaleDateString()}`}
          </Typography>
        </Box>
        <Box sx={{ display: 'flex', gap: 1, flexWrap: 'wrap' }}>
          {isEditable && (
            <Button
              variant="contained"
              startIcon={<EditIcon />}
              onClick={() => navigate(`/assessment/${id}/edit`)}
            >
              Edit
            </Button>
          )}
          {canUnlock && (
            <Tooltip title="Unlock this completed assessment for editing (admin action)">
              <Button
                variant="outlined"
                color="warning"
                startIcon={<LockOpenIcon />}
                onClick={handleUnlock}
                disabled={unlocking}
              >
                {unlocking ? 'Unlocking...' : 'Unlock for Edit'}
              </Button>
            </Tooltip>
          )}
          <Tooltip title="Create a copy of this assessment">
            <Button
              variant="outlined"
              startIcon={<ContentCopyIcon />}
              onClick={handleDuplicate}
              disabled={duplicating}
            >
              {duplicating ? 'Duplicating...' : 'Duplicate'}
            </Button>
          </Tooltip>
          <Button
            variant="outlined"
            startIcon={<PrintIcon />}
            onClick={() => navigate(`/assessment/print/${id}`)}
          >
            Print
          </Button>
        </Box>
      </Box>

      {/* Overall Score card */}
      <Paper
        elevation={0}
        sx={{
          p: 3, mb: 3, borderRadius: 3, textAlign: 'center',
          background: pageHeaderGradient(),
        }}
      >
        <Typography variant="h2" fontWeight={800} color="primary">
          {scoreToProficiency(overallAverage, schema, levelDisplay)}
        </Typography>
        <Typography variant="h6" color="text.secondary">
          Overall Score — {Math.round(overallAverage)}
        </Typography>
      </Paper>

      {/* Score breakdown bar */}
      {overallScores.length > 0 && (
        <Paper elevation={0} sx={{ p: 3, mb: 3, border: `1px solid ${tokens.colors.outlineVariant}`, borderRadius: 2 }}>
          <Typography variant="h6" fontWeight={600} sx={{ mb: 2 }}>
            Score Breakdown
          </Typography>
          {overallScores.map(({ key, title, average }) => {
            const maxScore = schema?.scoring?.scale?.max ?? 4;
            const pct = maxScore > 0 ? Math.min((average / maxScore) * 100, 100) : 0;
            return (
              <Box key={key} sx={{ mb: 2 }}>
                <Box sx={{ display: 'flex', justifyContent: 'space-between', mb: 0.5 }}>
                  <Typography variant="body2" fontWeight={500}>{title}</Typography>
                  <Typography variant="body2" color="text.secondary">
                    {Math.round(average)} — {scoreToProficiency(average, schema, levelDisplay)}
                  </Typography>
                </Box>
                <Box sx={{ width: '100%', bgcolor: tokens.colors.outlineVariant, borderRadius: 2, height: 8 }}>
                  <Box
                    sx={{
                      width: `${pct}%`,
                      bgcolor: tokens.colors.primary,
                      borderRadius: 2,
                      height: 8,
                      transition: 'width 0.5s ease',
                    }}
                  />
                </Box>
              </Box>
            );
          })}
        </Paper>
      )}

      {/* Per-section details with recommendations */}
      <Typography variant="h6" fontWeight={600} sx={{ mb: 2 }}>
        Section Details &amp; Recommendations
      </Typography>
      <Grid container spacing={2}>
        {overallScores.map(({ key, title, average, questionCount }) => {
          const rec = getSectionRecommendation(key, assessment, schema);
          const hasRec = rec.actions.length > 0 || rec.resources.length > 0;
          const sectionScores = assessment.sections?.[key]?.scores || {};
          return (
            <Grid size={{ xs: 12, md: 6 }} key={key}>
              <Card elevation={0} sx={{ border: `1px solid ${tokens.colors.outlineVariant}`, height: '100%' }}>
                <CardContent>
                  <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', mb: 1 }}>
                    <Typography variant="subtitle1" fontWeight={600}>{title}</Typography>
                    <Chip label={`${Math.round(average)}`} size="small" color="primary" variant="outlined" />
                  </Box>
                  <Typography variant="h5" fontWeight={700} color="primary" gutterBottom>
                    {scoreToProficiency(average, schema, levelDisplay)}
                  </Typography>
                  <Typography variant="caption" color="text.secondary">
                    {questionCount} question{questionCount !== 1 ? 's' : ''} answered
                  </Typography>

                  {/* Show individual scores */}
                  {Object.keys(sectionScores).length > 1 && (
                    <Box sx={{ mt: 1.5 }}>
                      {Object.entries(sectionScores).map(([qKey, qScore]) => (
                        <Box key={qKey} sx={{ display: 'flex', justifyContent: 'space-between', py: 0.25 }}>
                          <Typography variant="caption" color="text.secondary">
                            {formatTitle(qKey)}
                          </Typography>
                          <Typography variant="caption" fontWeight={600}>
                            {qScore}
                          </Typography>
                        </Box>
                      ))}
                    </Box>
                  )}

                  {hasRec && (
                    <>
                      <Divider sx={{ my: 1.5 }} />
                      <Typography variant="caption" fontWeight={600} color="text.secondary" sx={{ textTransform: 'uppercase', letterSpacing: 0.5 }}>
                        Next Steps
                      </Typography>
                      {rec.actions.length > 0 && (
                        <List dense disablePadding>
                          {rec.actions.map((action, i) => (
                            <ListItem key={i} sx={{ px: 0, py: 0.25 }}>
                              <ListItemIcon sx={{ minWidth: 28 }}>
                                <LightbulbIcon sx={{ fontSize: 16 }} color="primary" />
                              </ListItemIcon>
                              <ListItemText primary={action} primaryTypographyProps={{ variant: 'body2' }} />
                            </ListItem>
                          ))}
                        </List>
                      )}
                      {rec.resources.length > 0 && (
                        <List dense disablePadding>
                          {rec.resources.map((resource, i) => (
                            <ListItem key={i} sx={{ px: 0, py: 0.25 }}>
                              <ListItemIcon sx={{ minWidth: 28 }}>
                                <LinkIcon sx={{ fontSize: 16 }} color="secondary" />
                              </ListItemIcon>
                              <ListItemText
                                primary={
                                  <Link href={resource.url} target="_blank" rel="noopener noreferrer" variant="body2">
                                    {resource.title}
                                  </Link>
                                }
                              />
                            </ListItem>
                          ))}
                        </List>
                      )}
                    </>
                  )}
                </CardContent>
              </Card>
            </Grid>
          );
        })}
      </Grid>
    </Box>
  );
}
