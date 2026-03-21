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
  { q: 'What is Milepost?', a: 'Milepost is a maturity assessment platform that helps organizations evaluate their Azure practice readiness. Evaluators complete structured assessments across dimensions like readiness, delivery, and business development, then receive personalized recommendations and curated learning paths.' },
  { q: 'How long does an assessment take?', a: 'Most assessments take 15–30 minutes depending on the type. Levels-based assessments (like GitHub Skills) are faster since you pick one level per section. Options-based assessments (like COE Readiness) have multiple items per category and may take longer.' },
  { q: 'How are scores calculated?', a: 'Scores are calculated as normalized averages across all sections. Each section contains rubric items rated on a scale (typically 1–4 or Level 100–400), and the overall score is the mean of all section scores. The review page breaks down your score by section so you can see where you\'re strongest.' },
  { q: 'Can I retake an assessment?', a: 'Yes. You can start a new assessment at any time from the New Assessment page. Previous assessments are preserved in your history so you can track progress over time.' },
  { q: 'Who can see my results?', a: 'Your individual results are visible to you and to users with the Admin role. Admins can view all assessments across the organization. Contributors can only see their own assessments. Aggregate data may be used for organizational skill analysis.' },
  { q: 'What roles are available?', a: 'There are three roles: Reader (view assessments only), Contributor (create and edit their own assessments), and Admin (full management access including assessment types, user roles, and all assessment data).' },
  { q: 'What if I\'m not sure how to answer a question?', a: 'Answer honestly based on your current skill level. The assessment is designed to identify growth opportunities, not test perfection. If you\'re between two levels, choose the one that best describes where you are today — you can always reassess later.' },
  { q: 'What are the different assessment types?', a: 'Milepost includes multiple assessment types covering different skill areas: COE Readiness (organizational maturity), GitHub Skills (platform proficiency), SE Skills for Apps/Data/Infrastructure specializations, SE Manager capabilities, and FY26 Azure SE Skills. Each uses a tailored rubric with relevant learning resources.' },
  { q: 'How do I export or print my results?', a: 'Open the assessment review page from your Dashboard, then click the Print View button. This generates a clean, printable summary with your scores and per-section breakdown that you can save as PDF or print directly.' },
  { q: 'What do the proficiency levels mean?', a: 'Assessments use a maturity scale: Level 100 (Foundational) means basic awareness; Level 200 (Developing) means working knowledge with guidance needed; Level 300 (Proficient) means independent operation and solid expertise; Level 400 (Expert/Advanced) means thought leadership and ability to coach others.' },
  { q: 'How are recommendations generated?', a: 'Recommendations are based on your responses and current proficiency levels. The system identifies skill gaps by comparing your scores against the rubric, then surfaces suggested actions and curated learning resources (Microsoft Learn paths, documentation, hands-on labs) tailored to your areas for improvement.' },
  { q: 'Can administrators create custom assessment types?', a: 'Yes. Admins can manage assessment types from the Admin panel — including publishing, unpublishing, and setting defaults. Custom assessment schemas can be defined using the levels-based or options-based formats, each with their own sections, scoring rubrics, and learning resources.' },
  { q: 'Is my progress saved automatically?', a: 'Assessment responses are submitted when you complete and submit the assessment. The app does not currently save partial progress mid-assessment, so plan to complete each assessment in one sitting.' },
  { q: 'What browsers are supported?', a: 'Milepost works best in modern browsers: Microsoft Edge, Google Chrome, Firefox, and Safari. The interface is fully responsive and works on desktop, tablet, and mobile devices.' },
  { q: 'How do I contact support?', a: 'If you encounter technical issues, try clearing your browser cache and refreshing the page. For persistent problems, contact your organization\'s admin or submit a support request through your internal IT portal.' },
];

const GUIDES = [
  { title: 'Getting Started', description: 'Learn the basics of Milepost and complete your first assessment.', icon: MenuBookIcon },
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
          Find answers, guides, and resources to help you get the most out of Milepost.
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
