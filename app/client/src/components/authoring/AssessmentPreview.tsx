import {
  Box, Typography, Paper, Chip, Divider, LinearProgress,
} from '@mui/material';
import CheckCircleOutlineIcon from '@mui/icons-material/CheckCircleOutline';
import { tokens } from '@/theme/theme';
import type { AuthoringAssessment } from './types';

interface AssessmentPreviewProps {
  assessment: AuthoringAssessment;
}

/** Color gradient for rubric level preview */
const PREVIEW_LEVEL_COLORS = ['#d32f2f', '#ed6c02', '#2e7d32', '#1565c0', '#7b1fa2'];

function getPreviewColor(index: number, total: number): string {
  if (total <= 1) return PREVIEW_LEVEL_COLORS[2]!;
  const ci = Math.round((index / (total - 1)) * 2);
  return PREVIEW_LEVEL_COLORS[Math.min(ci, PREVIEW_LEVEL_COLORS.length - 1)] ?? PREVIEW_LEVEL_COLORS[0]!;
}

export default function AssessmentPreview({ assessment }: AssessmentPreviewProps) {
  const totalQuestions = assessment.sections.reduce(
    (sum, s) => sum + s.questions.length, 0
  );

  return (
    <Box sx={{ maxWidth: 800, mx: 'auto' }}>
      {/* Assessment header */}
      <Paper
        elevation={0}
        sx={{
          p: 3,
          mb: 3,
          borderRadius: 3,
          background: `linear-gradient(135deg, ${tokens.colors.primaryContainer} 0%, ${tokens.colors.surface} 100%)`,
        }}
      >
        <Typography variant="h5" fontWeight={700} gutterBottom>
          {assessment.title || 'Untitled Assessment'}
        </Typography>
        {assessment.description && (
          <Typography variant="body1" color="text.secondary" sx={{ mb: 1 }}>
            {assessment.description}
          </Typography>
        )}
        <Box sx={{ display: 'flex', gap: 1, flexWrap: 'wrap' }}>
          <Chip
            label={assessment.status === 'published' ? 'Published' : 'Draft'}
            color={assessment.status === 'published' ? 'success' : 'default'}
            size="small"
            variant="outlined"
          />
          <Chip label={`${assessment.sections.length} sections`} size="small" variant="outlined" />
          <Chip label={`${totalQuestions} questions`} size="small" variant="outlined" />
          <Chip label={`v${assessment.version}`} size="small" variant="outlined" />
        </Box>
      </Paper>

      {/* Sections */}
      {assessment.sections.length === 0 ? (
        <Paper elevation={0} sx={{ p: 4, textAlign: 'center', border: `1px solid ${tokens.colors.outlineVariant}`, borderRadius: 2 }}>
          <Typography color="text.secondary">No sections to preview</Typography>
        </Paper>
      ) : (
        assessment.sections.map((section, si) => (
          <Paper
            key={section.id}
            elevation={0}
            sx={{
              mb: 2,
              border: `1px solid ${tokens.colors.outlineVariant}`,
              borderRadius: 2,
              overflow: 'hidden',
            }}
          >
            {/* Section header */}
            <Box
              sx={{
                px: 3,
                py: 2,
                backgroundColor: tokens.colors.surfaceContainerLow,
                borderBottom: `1px solid ${tokens.colors.outlineVariant}`,
              }}
            >
              <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <Typography variant="h6" fontWeight={600}>
                  {section.title || `Section ${si + 1}`}
                </Typography>
                <Chip label={`${section.weight}%`} size="small" variant="outlined" />
              </Box>
              {section.description && (
                <Typography variant="body2" color="text.secondary" sx={{ mt: 0.5 }}>
                  {section.description}
                </Typography>
              )}
            </Box>

            {/* Questions */}
            <Box sx={{ p: 2 }}>
              {section.questions.length === 0 ? (
                <Typography variant="body2" color="text.secondary" sx={{ py: 2, textAlign: 'center' }}>
                  No questions in this section
                </Typography>
              ) : (
                section.questions.map((question, qi) => (
                  <Box key={question.id} sx={{ mb: qi < section.questions.length - 1 ? 2 : 0 }}>
                    <Box sx={{ display: 'flex', alignItems: 'flex-start', gap: 1, mb: 1 }}>
                      <Typography variant="subtitle1" fontWeight={500}>
                        {qi + 1}. {question.title || 'Untitled Question'}
                      </Typography>
                      {question.required && (
                        <Chip label="Required" size="small" color="error" variant="outlined" sx={{ fontSize: '0.7rem', height: 20 }} />
                      )}
                    </Box>
                    {question.description && (
                      <Typography variant="body2" color="text.secondary" sx={{ mb: 1, ml: 2.5 }}>
                        {question.description}
                      </Typography>
                    )}
                    {question.helpText && (
                      <Typography
                        variant="caption"
                        sx={{
                          display: 'block',
                          ml: 2.5,
                          mb: 1,
                          fontStyle: 'italic',
                          color: tokens.colors.outline,
                        }}
                      >
                        💡 {question.helpText}
                      </Typography>
                    )}

                    {/* Rubric levels as selectable options */}
                    {question.rubricLevels.length > 0 && (
                      <Box sx={{ ml: 2.5 }}>
                        {question.rubricLevels.map((level, li) => (
                          <Box
                            key={level.id}
                            sx={{
                              display: 'flex',
                              alignItems: 'flex-start',
                              gap: 1.5,
                              p: 1.5,
                              mb: 0.5,
                              borderRadius: 1,
                              border: `1px solid ${tokens.colors.outlineVariant}`,
                              '&:hover': {
                                backgroundColor: tokens.colors.surfaceContainerLow,
                              },
                            }}
                          >
                            <CheckCircleOutlineIcon
                              sx={{
                                mt: 0.25,
                                fontSize: 20,
                                color: getPreviewColor(li, question.rubricLevels.length),
                              }}
                            />
                            <Box sx={{ flex: 1 }}>
                              <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                                <Typography variant="body2" fontWeight={600}>
                                  {level.label}
                                </Typography>
                                <Typography variant="caption" color="text.secondary">
                                  ({level.value} pts)
                                </Typography>
                              </Box>
                              {level.description && (
                                <Typography variant="body2" color="text.secondary" sx={{ mt: 0.25 }}>
                                  {level.description}
                                </Typography>
                              )}
                              {level.resources.length > 0 && (
                                <Box sx={{ mt: 0.5 }}>
                                  {level.resources.map((r, ri) => (
                                    <Typography
                                      key={ri}
                                      variant="caption"
                                      component="a"
                                      href={r.url}
                                      target="_blank"
                                      rel="noopener noreferrer"
                                      sx={{
                                        display: 'block',
                                        color: tokens.colors.primary,
                                        textDecoration: 'none',
                                        '&:hover': { textDecoration: 'underline' },
                                      }}
                                    >
                                      📎 {r.title || r.url}
                                    </Typography>
                                  ))}
                                </Box>
                              )}
                            </Box>
                          </Box>
                        ))}
                      </Box>
                    )}

                    {qi < section.questions.length - 1 && <Divider sx={{ mt: 2 }} />}
                  </Box>
                ))
              )}
            </Box>

            {/* Section progress bar (decorative in preview) */}
            <LinearProgress
              variant="determinate"
              value={0}
              sx={{
                height: 4,
                backgroundColor: tokens.colors.surfaceContainerHigh,
                '& .MuiLinearProgress-bar': {
                  backgroundColor: tokens.colors.primary,
                },
              }}
            />
          </Paper>
        ))
      )}
    </Box>
  );
}
