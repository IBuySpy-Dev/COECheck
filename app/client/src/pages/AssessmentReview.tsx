import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import {
  Box, Typography, Grid, Card, CardContent, Paper,
  Chip, Button, Divider, List, ListItem, ListItemIcon, ListItemText, Link,
} from '@mui/material';
import ArrowBackIcon from '@mui/icons-material/ArrowBack';
import PrintIcon from '@mui/icons-material/Print';
import LightbulbIcon from '@mui/icons-material/Lightbulb';
import LinkIcon from '@mui/icons-material/Link';
import { assessmentApi } from '@/api/assessments';
import { schemaApi } from '@/api/schema';
import { useScoring } from '@/hooks/useScoring';
import LoadingSpinner from '@/components/common/LoadingSpinner';
import { tokens } from '@/theme/theme';
import type { Assessment, AssessmentSchema } from '@/types/assessment';

export default function AssessmentReview() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { calculateSectionAverage, getScoreLabel, getScoringConfig } = useScoring();

  const [assessment, setAssessment] = useState<Assessment | null>(null);
  const [schema, setSchema] = useState<AssessmentSchema | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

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
            // Schema load failure is non-fatal — we still show scores
          }
        }
      })
      .catch(err => setError(err.message))
      .finally(() => setLoading(false));
  }, [id]);

  if (loading) return <LoadingSpinner message="Loading assessment..." />;
  if (error) return <Typography color="error">{error}</Typography>;
  if (!assessment) return <Typography>Assessment not found.</Typography>;

  const sectionEntries = Object.entries(assessment.sections || {});
  const overallScores = sectionEntries.map(([key, section]) => ({
    key,
    average: section?.scores
      ? calculateSectionAverage(section.scores)
      : 0,
  }));
  const overallAverage =
    overallScores.length > 0
      ? overallScores.reduce((sum, s) => sum + s.average, 0) / overallScores.length
      : 0;

  const scoringConfig = schema ? getScoringConfig(schema) : null;

  return (
    <Box>
      {/* Header */}
      <Box
        sx={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'flex-start',
          mb: 3,
          flexWrap: 'wrap',
          gap: 2,
        }}
      >
        <Box>
          <Button
            startIcon={<ArrowBackIcon />}
            onClick={() => navigate('/dashboard')}
            sx={{ mb: 1 }}
          >
            Back to Dashboard
          </Button>
          <Typography variant="h4" fontWeight={700}>
            {assessment.title || 'Assessment Review'}
          </Typography>
          <Box sx={{ display: 'flex', gap: 1, mt: 1 }}>
            <Chip label={assessment.status} color="success" size="small" />
            <Chip
              label={assessment.assessmentType || assessment.category}
              variant="outlined"
              size="small"
            />
          </Box>
        </Box>
        <Button
          variant="outlined"
          startIcon={<PrintIcon />}
          onClick={() => navigate(`/assessment/print/${id}`)}
        >
          Print View
        </Button>
      </Box>

      {/* Overall Score card */}
      <Paper
        elevation={0}
        sx={{
          p: 3,
          mb: 3,
          borderRadius: 3,
          background: `linear-gradient(135deg, ${tokens.colors.primaryContainer} 0%, ${tokens.colors.surface} 100%)`,
          textAlign: 'center',
        }}
      >
        <Typography variant="h2" fontWeight={800} color="primary">
          {overallAverage.toFixed(1)}
        </Typography>
        <Typography variant="h6" color="text.secondary">
          Overall Score
          {scoringConfig && ` — ${getScoreLabel(Math.round(overallAverage), scoringConfig)}`}
        </Typography>
      </Paper>

      {/* Per-section scores */}
      <Typography variant="h6" fontWeight={600} sx={{ mb: 2 }}>
        Section Scores
      </Typography>
      <Grid container spacing={2} sx={{ mb: 4 }}>
        {overallScores.map(({ key, average }) => (
          <Grid size={{ xs: 12, sm: 6, md: 4 }} key={key}>
            <Card
              elevation={0}
              sx={{ border: `1px solid ${tokens.colors.outlineVariant}` }}
            >
              <CardContent>
                <Typography variant="subtitle2" color="text.secondary" gutterBottom>
                  {formatTitle(key)}
                </Typography>
                <Typography variant="h4" fontWeight={700} color="primary">
                  {average.toFixed(1)}
                </Typography>
              </CardContent>
            </Card>
          </Grid>
        ))}
      </Grid>

      {/* Recommendations */}
      {schema && (
        <>
          <Typography variant="h6" fontWeight={600} sx={{ mb: 2 }}>
            Recommended Next Steps
          </Typography>
          {renderRecommendations(assessment, schema)}
        </>
      )}
    </Box>
  );
}

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

function formatTitle(key: string): string {
  return key.replace(/_/g, ' ').replace(/\b\w/g, c => c.toUpperCase());
}

interface Recommendation {
  section: string;
  actions: string[];
  resources: Array<{ title: string; url: string }>;
}

function renderRecommendations(assessment: Assessment, schema: AssessmentSchema) {
  const recommendations: Recommendation[] = [];

  for (const [sectionKey, sectionData] of Object.entries(schema.values)) {
    const userSection = assessment.sections?.[sectionKey];
    if (!userSection || typeof sectionData !== 'object') continue;

    const actions: string[] = [];
    const resources: Array<{ title: string; url: string }> = [];

    for (const [, itemData] of Object.entries(sectionData)) {
      if (!Array.isArray(itemData)) continue;

      // Options-type items
      for (const opt of itemData as unknown as Array<Record<string, unknown>>) {
        const score = userSection.scores
          ? Object.values(userSection.scores).find(v => v === opt.value)
          : undefined;
        if (score === undefined) continue;

        if (opt.suggested) {
          actions.push(
            ...(opt.suggested as Array<{ title: string }>).map(s => s.title),
          );
        }
        if (opt.suggestedActions) {
          actions.push(...(opt.suggestedActions as string[]));
        }
        if (opt.resources) {
          for (const r of opt.resources as Array<{ title?: string; url?: string } | string>) {
            if (typeof r === 'string') resources.push({ title: r, url: r });
            else if (r.url) resources.push({ title: r.title || r.url, url: r.url });
          }
        }
      }
    }

    if (actions.length > 0 || resources.length > 0) {
      recommendations.push({
        section: formatTitle(sectionKey),
        actions: actions.slice(0, 5),
        resources: resources.slice(0, 3),
      });
    }
  }

  if (recommendations.length === 0) {
    return (
      <Typography variant="body2" color="text.secondary">
        No specific recommendations available for this assessment.
      </Typography>
    );
  }

  return recommendations.map(({ section, actions, resources }) => (
    <Card
      key={section}
      elevation={0}
      sx={{ mb: 2, border: `1px solid ${tokens.colors.outlineVariant}` }}
    >
      <CardContent>
        <Typography variant="subtitle1" fontWeight={600} gutterBottom>
          {section}
        </Typography>
        {actions.length > 0 && (
          <List dense>
            {actions.map((action, i) => (
              <ListItem key={i} sx={{ pl: 0 }}>
                <ListItemIcon sx={{ minWidth: 32 }}>
                  <LightbulbIcon fontSize="small" color="primary" />
                </ListItemIcon>
                <ListItemText
                  primary={action}
                  primaryTypographyProps={{ variant: 'body2' }}
                />
              </ListItem>
            ))}
          </List>
        )}
        {resources.length > 0 && (
          <>
            <Divider sx={{ my: 1 }} />
            <List dense>
              {resources.map((resource, i) => (
                <ListItem key={i} sx={{ pl: 0 }}>
                  <ListItemIcon sx={{ minWidth: 32 }}>
                    <LinkIcon fontSize="small" color="secondary" />
                  </ListItemIcon>
                  <ListItemText
                    primary={
                      <Link href={resource.url} target="_blank" rel="noopener" variant="body2">
                        {resource.title}
                      </Link>
                    }
                  />
                </ListItem>
              ))}
            </List>
          </>
        )}
      </CardContent>
    </Card>
  ));
}
