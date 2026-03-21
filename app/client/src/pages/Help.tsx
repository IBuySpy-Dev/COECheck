import { useState, useEffect } from 'react';
import {
  Box, Typography, Grid, Card, CardContent, Paper,
  Accordion, AccordionSummary, AccordionDetails,
} from '@mui/material';
import ExpandMoreIcon from '@mui/icons-material/ExpandMore';
import HelpOutlineIcon from '@mui/icons-material/HelpOutline';
import MenuBookIcon from '@mui/icons-material/MenuBook';
import QuizIcon from '@mui/icons-material/Quiz';
import SupportIcon from '@mui/icons-material/Support';
import { documentationApi, type HelpContent } from '@/api/documentation';
import LoadingSpinner from '@/components/common/LoadingSpinner';
import { tokens } from '@/theme/theme';

const FAQ_ITEMS = [
  { q: 'What is COECheck?', a: 'COECheck is a maturity assessment tool that helps organizations evaluate their Azure practice readiness across readiness, delivery, and business development dimensions.' },
  { q: 'How are scores calculated?', a: 'Scores are calculated as normalized averages across all sections. Each section contains rubric items rated on a scale (typically 1-4 or L0-L400), and the overall score is the mean of all section scores.' },
  { q: 'Can I retake an assessment?', a: 'Yes! You can start a new assessment at any time. Your previous assessments are saved for comparison.' },
  { q: 'What roles are available?', a: 'There are three roles: Reader (view only), Contributor (create and edit assessments), and Admin (full management including user roles and assessment types).' },
  { q: 'How do I export results?', a: 'Navigate to the assessment review page and use the Print view to generate a PDF of your results with scores and recommendations.' },
];

const GUIDES = [
  { title: 'Getting Started', description: 'Learn the basics of COECheck and complete your first assessment.', icon: MenuBookIcon },
  { title: 'Understanding Scores', description: 'Learn how maturity scores are calculated and what they mean.', icon: QuizIcon },
  { title: 'Best Practices', description: 'Tips for getting the most accurate assessment results.', icon: SupportIcon },
];

export default function Help() {
  const [helpContent, setHelpContent] = useState<HelpContent | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    documentationApi.getHelp()
      .then(setHelpContent)
      .catch(() => setHelpContent(null))
      .finally(() => setLoading(false));
  }, []);

  if (loading) return <LoadingSpinner message="Loading help content..." />;

  return (
    <Box>
      {/* Header */}
      <Paper
        elevation={0}
        sx={{
          p: { xs: 3, md: 4 },
          mb: 3,
          borderRadius: 3,
          background: `linear-gradient(135deg, ${tokens.colors.tertiaryContainer} 0%, ${tokens.colors.surface} 100%)`,
        }}
      >
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 2, mb: 1 }}>
          <HelpOutlineIcon sx={{ fontSize: 32, color: tokens.colors.tertiary }} />
          <Typography variant="h4" fontWeight={700}>Help Center</Typography>
        </Box>
        <Typography variant="body1" color="text.secondary">
          Find answers, guides, and resources to help you get the most out of COECheck.
        </Typography>
      </Paper>

      {/* Quick guides */}
      <Typography variant="h6" fontWeight={600} sx={{ mb: 2 }}>Guides</Typography>
      <Grid container spacing={2} sx={{ mb: 4 }}>
        {GUIDES.map(({ title, description, icon: Icon }) => (
          <Grid size={{ xs: 12, sm: 4 }} key={title}>
            <Card elevation={0} sx={{ border: `1px solid ${tokens.colors.outlineVariant}`, height: '100%' }}>
              <CardContent sx={{ p: 2.5 }}>
                <Icon sx={{ color: tokens.colors.primary, mb: 1 }} />
                <Typography variant="subtitle2" fontWeight={600}>{title}</Typography>
                <Typography variant="body2" color="text.secondary">{description}</Typography>
              </CardContent>
            </Card>
          </Grid>
        ))}
      </Grid>

      {/* Dynamic help content from API */}
      {helpContent?.sections && helpContent.sections.length > 0 && (
        <>
          <Typography variant="h6" fontWeight={600} sx={{ mb: 2 }}>Documentation</Typography>
          {helpContent.sections.map((section, i) => (
            <Card key={i} elevation={0} sx={{ mb: 2, border: `1px solid ${tokens.colors.outlineVariant}` }}>
              <CardContent>
                <Typography variant="subtitle1" fontWeight={600}>{section.title}</Typography>
                <Typography variant="body2" color="text.secondary" sx={{ whiteSpace: 'pre-wrap' }}>
                  {section.content}
                </Typography>
              </CardContent>
            </Card>
          ))}
        </>
      )}

      {/* FAQ */}
      <Typography variant="h6" fontWeight={600} sx={{ mb: 2 }}>
        Frequently Asked Questions
      </Typography>
      {FAQ_ITEMS.map(({ q, a }, i) => (
        <Accordion key={i} elevation={0} sx={{ border: `1px solid ${tokens.colors.outlineVariant}`, mb: 1, '&:before': { display: 'none' } }}>
          <AccordionSummary expandIcon={<ExpandMoreIcon />}>
            <Typography fontWeight={500}>{q}</Typography>
          </AccordionSummary>
          <AccordionDetails>
            <Typography variant="body2" color="text.secondary">{a}</Typography>
          </AccordionDetails>
        </Accordion>
      ))}
    </Box>
  );
}
