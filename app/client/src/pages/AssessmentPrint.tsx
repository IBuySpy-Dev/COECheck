import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import {
  Box, Typography, Button, Divider,
  Table, TableBody, TableCell, TableHead, TableRow, Paper,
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
import type { Assessment, AssessmentSchema } from '@/types/assessment';

/** Map a numeric score to a human-readable proficiency label. */
function scoreToProficiency(score: number, schema: AssessmentSchema | null): string {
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

function formatTitle(key: string): string {
  return key.replace(/_/g, ' ').replace(/\b\w/g, c => c.toUpperCase());
}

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
      .catch(console.error)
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

  // Build recommendations from schema
  const recommendations = buildRecommendations(assessment, schema);

  return (
    <Box>
      {/* Screen-only controls — hidden when printing */}
      <Box sx={{ display: 'flex', gap: 2, mb: 3, '@media print': { display: 'none' } }}>
        <Button startIcon={<ArrowBackIcon />} onClick={() => navigate(-1)}>
          Back
        </Button>
        <Button variant="contained" startIcon={<PrintIcon />} onClick={() => window.print()}>
          Print
        </Button>
      </Box>

      {/* Printable content */}
      <Paper elevation={0} sx={{ p: 4 }}>
        <Typography variant="h3" fontWeight={700} gutterBottom>
          {assessment.title || 'Assessment Report'}
        </Typography>
        <Typography variant="body2" color="text.secondary" gutterBottom>
          Author: {typeof assessment.author === 'object' ? (assessment.author as Record<string, string>).name : assessment.author}
          {' • '}Date: {new Date(assessment.created).toLocaleDateString()}
          {' • '}Status: {assessment.status}
          {assessment.assessmentType && ` • Type: ${assessment.assessmentType}`}
        </Typography>

        <Divider sx={{ my: 3 }} />

        {/* Overall Score */}
        <Box sx={{ textAlign: 'center', mb: 3 }}>
          <Typography variant="h4" fontWeight={700} color="primary">
            {scoreToProficiency(overallAverage, schema)}
          </Typography>
          <Typography variant="body1" color="text.secondary">
            Overall Score — {overallAverage.toFixed(1)}
          </Typography>
        </Box>

        <Divider sx={{ my: 3 }} />

        {/* Section Scores Table */}
        <Typography variant="h5" fontWeight={600} gutterBottom>
          Section Scores
        </Typography>
        <Table>
          <TableHead>
            <TableRow>
              <TableCell><strong>Section</strong></TableCell>
              <TableCell><strong>Proficiency</strong></TableCell>
              <TableCell align="right"><strong>Score</strong></TableCell>
            </TableRow>
          </TableHead>
          <TableBody>
            {sectionScores.map(({ key, title, average }) => (
              <TableRow key={key}>
                <TableCell>{title}</TableCell>
                <TableCell>{scoreToProficiency(average, schema)}</TableCell>
                <TableCell align="right">{average.toFixed(1)}</TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>

        {/* Recommendations */}
        {recommendations.length > 0 && (
          <>
            <Divider sx={{ my: 3 }} />
            <Typography variant="h5" fontWeight={600} gutterBottom>
              Recommended Next Steps
            </Typography>
            {recommendations.map(({ section, actions, resources }) => (
              <Box key={section} sx={{ mb: 3 }}>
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
                        <ListItemText primary={action} primaryTypographyProps={{ variant: 'body2' }} />
                      </ListItem>
                    ))}
                  </List>
                )}
                {resources.length > 0 && (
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
                )}
              </Box>
            ))}
          </>
        )}
      </Paper>
    </Box>
  );
}

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

interface Recommendation {
  section: string;
  actions: string[];
  resources: Array<{ title: string; url: string }>;
}

interface LevelEntry {
  key: string;
  value?: number;
  suggestedActions?: string[];
  resources?: Array<string | { title?: string; url?: string }>;
  [k: string]: unknown;
}

function buildRecommendations(assessment: Assessment, schema: AssessmentSchema | null): Recommendation[] {
  if (!schema) return [];
  const recommendations: Recommendation[] = [];

  for (const [sectionKey, sectionSchema] of Object.entries(schema.values)) {
    const userSection = assessment.sections?.[sectionKey];
    if (!userSection?.scores || typeof sectionSchema !== 'object') continue;

    const userScore = Object.values(userSection.scores)[0] ?? 0;
    const actions: string[] = [];
    const resources: Array<{ title: string; url: string }> = [];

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
            const name = r.split('/').pop()?.replace(/-/g, ' ') || r;
            resources.push({ title: name, url: r });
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
          if (opt.resources) {
            for (const r of opt.resources as Array<string | { title?: string; url?: string }>) {
              if (typeof r === 'string') resources.push({ title: r.split('/').pop()?.replace(/-/g, ' ') || r, url: r });
              else if (r.url) resources.push({ title: r.title || r.url, url: r.url });
            }
          }
        }
      }
    }

    if (actions.length > 0 || resources.length > 0) {
      recommendations.push({
        section: (sectionSchema as Record<string, unknown>).name as string || formatTitle(sectionKey),
        actions: actions.slice(0, 5),
        resources: resources.slice(0, 3),
      });
    }
  }

  return recommendations;
}
