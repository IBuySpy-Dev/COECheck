import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import {
  Box, Typography, Button, Divider, Paper,
  List, ListItem, ListItemIcon, ListItemText, Link,
} from '@mui/material';
import ArrowBackIcon from '@mui/icons-material/ArrowBack';
import PrintIcon from '@mui/icons-material/Print';
import LightbulbIcon from '@mui/icons-material/Lightbulb';
import LinkIcon from '@mui/icons-material/Link';
import { assessmentApi } from '@/api/assessments';
import { schemaApi } from '@/api/schema';
import { useScoring } from '@/hooks/useScoring';
import LoadingSpinner from '@/components/common/LoadingSpinner';
import { type Assessment, type AssessmentSchema, getAuthorName } from '@/types/assessment';
import { tokens } from '@/theme/theme';
import { trackError } from '@/telemetry/telemetry';

/** Map a numeric score to a human-readable proficiency label. */
export function scoreToProficiency(score: number, schema: AssessmentSchema | null): string {
  const scoring = schema?.scoring;
  if (scoring?.labels) {
    const labels = scoring.labels;
    const rounded = String(Math.round(score));
    const match = labels[rounded];
    if (match) return match;
    const divideBy = scoring.scale?.divideBy ?? 1;
    const normalized = String(Math.round(score / divideBy));
    const normMatch = labels[normalized];
    if (normMatch) return normMatch;
  }
  if (score >= 400) return 'Expert (L400)';
  if (score >= 300) return 'Advanced (L300)';
  if (score >= 200) return 'Intermediate (L200)';
  if (score >= 100) return 'Foundational (L100)';
  if (score <= 4) {
    const fallback: Record<number, string> = { 1: 'Beginning', 2: 'Developing', 3: 'Defined', 4: 'Optimized' };
    return fallback[Math.round(score)] || `Score: ${score.toFixed(1)}`;
  }
  return `Score: ${score.toFixed(1)}`;
}

export function formatTitle(key: string): string {
  return key.replace(/_/g, ' ').replace(/\b\w/g, c => c.toUpperCase());
}

// ---------------------------------------------------------------------------
// Print-specific styles
// ---------------------------------------------------------------------------

const printStyles = {
  '@media print': {
    /* Hide screen-only chrome */
    'nav, header, footer, [role="navigation"], .MuiDrawer-root, .MuiAppBar-root': {
      display: 'none !important',
    },
    /* Show link URLs inline */
    'a[href]::after': {
      content: '" (" attr(href) ")"',
      fontSize: '9pt',
      color: '#555',
      wordBreak: 'break-all' as const,
    },
  },
} as const;

const printablePage = {
  p: 4,
  '@media print': {
    padding: 0,
    margin: 0,
    boxShadow: 'none',
    fontSize: '12pt',
    '& h3': { fontSize: '18pt' },
    '& h4': { fontSize: '16pt' },
    '& h5': { fontSize: '14pt' },
  },
} as const;

const sectionCard = {
  mb: 3,
  p: 2,
  border: '1px solid',
  borderColor: 'divider',
  borderRadius: 2,
  '@media print': {
    breakInside: 'avoid' as const,
    pageBreakInside: 'avoid' as const,
    border: '1px solid #ccc',
    padding: '12pt',
    marginBottom: '12pt',
  },
} as const;

// ---------------------------------------------------------------------------
// Section recommendation helper (inline per-section)
// ---------------------------------------------------------------------------

export interface SectionRecommendation {
  actions: string[];
  resources: Array<{ title: string; url: string }>;
  nextLevelName?: string;
}

interface LevelEntry {
  key: string;
  value?: number;
  description?: string;
  suggestedActions?: string[];
  resources?: Array<string | { title?: string; url?: string }>;
  [k: string]: unknown;
}

export function getSectionRecommendation(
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
  let nextLevelName: string | undefined;

  const levelEntries: LevelEntry[] = Object.entries(sectionSchema as Record<string, unknown>)
    .filter(([k]) => k.startsWith('level_'))
    .map(([k, v]) => ({ key: k, ...(v as Record<string, unknown>) } as LevelEntry))
    .sort((a, b) => (a.value ?? 0) - (b.value ?? 0));

  if (levelEntries.length > 0) {
    const nextLevel = levelEntries.find(l => (l.value ?? 0) > userScore);
    const targetLevel = nextLevel ?? levelEntries[levelEntries.length - 1];
    if (targetLevel) {
      const scoring = schema.scoring;
      if (scoring?.labels) {
        const label = scoring.labels[String(targetLevel.value)];
        if (label) nextLevelName = label;
      }
      if (!nextLevelName && targetLevel.description) {
        nextLevelName = targetLevel.description;
      }
      if (targetLevel.suggestedActions) actions.push(...targetLevel.suggestedActions);
      if (targetLevel.resources) {
        for (const r of targetLevel.resources) {
          if (typeof r === 'string') {
            resources.push({ title: r.split('/').pop()?.replace(/-/g, ' ') || r, url: r });
          } else if (r.url) {
            resources.push({ title: r.title || r.url, url: r.url });
          }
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

  return { actions: actions.slice(0, 5), resources: resources.slice(0, 3), nextLevelName };
}

// ---------------------------------------------------------------------------
// Component
// ---------------------------------------------------------------------------

export default function AssessmentPrint() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { calculateSectionAverage } = useScoring();

  const [assessment, setAssessment] = useState<Assessment | null>(null);
  const [schema, setSchema] = useState<AssessmentSchema | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!id) return;
    assessmentApi.getById(id)
      .then(async (data) => {
        setAssessment(data);
        if (data.assessmentType || data.category) {
          try {
            const schemaData = await schemaApi.getByType(data.assessmentType || data.category);
            setSchema(schemaData);
          } catch {
            // Non-fatal
          }
        }
      })
      .catch((err: unknown) => trackError(err instanceof Error ? err : new Error(String(err)), { context: 'assessment-print' }))
      .finally(() => setLoading(false));
  }, [id]);

  if (loading) return <LoadingSpinner />;
  if (!assessment) return <Typography>Assessment not found.</Typography>;

  const sections = Object.entries(assessment.sections || {});
  const sectionScores = sections.map(([key, section]) => ({
    key,
    title: section?.title || formatTitle(key),
    average: section?.scores ? calculateSectionAverage(section.scores) : 0,
  }));
  const overallAverage =
    sectionScores.length > 0
      ? sectionScores.reduce((sum, s) => sum + s.average, 0) / sectionScores.length
      : 0;

  const authorName = getAuthorName(assessment.author);

  return (
    <Box sx={printStyles}>
      {/* Screen-only controls */}
      <Box
        className="no-print"
        sx={{ display: 'flex', gap: 2, mb: 3, '@media print': { display: 'none' } }}
      >
        <Button startIcon={<ArrowBackIcon />} onClick={() => navigate(-1)}>
          Back
        </Button>
        <Button variant="contained" startIcon={<PrintIcon />} onClick={() => window.print()}>
          Print
        </Button>
      </Box>

      {/* Printable content */}
      <Paper elevation={0} sx={printablePage}>
        {/* Print header */}
        <Box data-testid="print-header">
          <Typography variant="h3" fontWeight={700} gutterBottom>
            {assessment.title || 'Assessment Report'}
          </Typography>
          <Typography variant="body2" color="text.secondary" gutterBottom>
            Author: {authorName}
            {' • '}Date: {new Date(assessment.created).toLocaleDateString()}
            {' • '}Status: {assessment.status}
            {assessment.assessmentType && ` • Type: ${assessment.assessmentType}`}
          </Typography>
        </Box>

        <Divider sx={{ my: 3 }} />

        {/* Overall Score */}
        <Box
          sx={{
            textAlign: 'center', mb: 3, p: 2, borderRadius: 2,
            bgcolor: 'primary.50',
            '@media print': {
              border: `2px solid ${tokens.colors.primary}`,
              WebkitPrintColorAdjust: 'exact',
              printColorAdjust: 'exact',
            },
          }}
        >
          <Typography variant="h4" fontWeight={700} color="primary">
            {scoreToProficiency(overallAverage, schema)}
          </Typography>
          <Typography variant="body1" color="text.secondary">
            Overall Score — {overallAverage.toFixed(1)}
          </Typography>
        </Box>

        <Divider sx={{ my: 3, '@media print': { display: 'none' } }} />

        {/* Per-section cards with inline next steps */}
        <Typography variant="h5" fontWeight={600} gutterBottom>
          Section Scores &amp; Next Steps
        </Typography>

        {sectionScores.map(({ key, title, average }) => {
          const rec = getSectionRecommendation(key, assessment, schema);
          const hasRec = rec.actions.length > 0 || rec.resources.length > 0;

          return (
            <Box key={key} sx={sectionCard} data-testid={`section-${key}`}>
              {/* Section header row */}
              <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', mb: 1 }}>
                <Typography variant="h6" fontWeight={600}>{title}</Typography>
                <Typography variant="body2" color="text.secondary">{average.toFixed(1)}</Typography>
              </Box>

              <Typography variant="subtitle1" fontWeight={700} color="primary" gutterBottom>
                Your Level: {scoreToProficiency(average, schema)}
              </Typography>

              {/* Inline next steps */}
              {hasRec && (
                <Box sx={{ mt: 1.5, pl: 1, borderLeft: '3px solid', borderColor: 'primary.light' }}>
                  <Typography
                    variant="caption"
                    fontWeight={600}
                    color="text.secondary"
                    sx={{ textTransform: 'uppercase', letterSpacing: 0.5 }}
                  >
                    {rec.nextLevelName
                      ? `Next Steps to reach ${rec.nextLevelName}`
                      : 'Next Steps'}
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
                </Box>
              )}

              {!hasRec && (
                <Typography variant="body2" color="text.secondary" sx={{ mt: 1, fontStyle: 'italic' }}>
                  No additional next steps for this section.
                </Typography>
              )}
            </Box>
          );
        })}
      </Paper>
    </Box>
  );
}
