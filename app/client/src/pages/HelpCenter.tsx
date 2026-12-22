import { useState, useEffect, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Box, Typography, Paper, TextField, InputAdornment,
  Tabs, Tab, Card, CardContent, CardActionArea,
  Accordion, AccordionSummary, AccordionDetails,
  Chip, Stack, Grid, Alert,
} from '@mui/material';
import ExpandMoreIcon from '@mui/icons-material/ExpandMore';
import SearchIcon from '@mui/icons-material/Search';
import HelpOutlineIcon from '@mui/icons-material/HelpOutline';
import QuizIcon from '@mui/icons-material/Quiz';
import RocketLaunchIcon from '@mui/icons-material/RocketLaunch';
import PlayCircleOutlineIcon from '@mui/icons-material/PlayCircleOutline';
import InsightsIcon from '@mui/icons-material/Insights';
import TrendingUpIcon from '@mui/icons-material/TrendingUp';
import AdminPanelSettingsIcon from '@mui/icons-material/AdminPanelSettings';
import MenuBookIcon from '@mui/icons-material/MenuBook';
import AssignmentIcon from '@mui/icons-material/Assignment';
import SupportAgentIcon from '@mui/icons-material/SupportAgent';
import EmailIcon from '@mui/icons-material/Email';
import {
  documentationApi,
  type FaqItem,
  type GuideItem,
  type GettingStartedItem,
} from '@/api/documentation';
import LoadingSpinner from '@/components/common/LoadingSpinner';
import EmptyState from '@/components/common/EmptyState';
import { tokens, pageHeaderGradient } from '@/theme/theme';

const ICON_MAP: Record<string, React.ElementType> = {
  RocketLaunch: RocketLaunchIcon,
  PlayCircleOutline: PlayCircleOutlineIcon,
  Insights: InsightsIcon,
  TrendingUp: TrendingUpIcon,
  AdminPanelSettings: AdminPanelSettingsIcon,
};

function getIcon(name: string): React.ElementType {
  return ICON_MAP[name] ?? HelpOutlineIcon;
}

interface TabPanelProps {
  children: React.ReactNode;
  value: number;
  index: number;
}

function TabPanel({ children, value, index }: TabPanelProps) {
  if (value !== index) return null;
  return (
    <Box
      role="tabpanel"
      id={`help-tabpanel-${index}`}
      aria-labelledby={`help-tab-${index}`}
      sx={{ pt: 3 }}
    >
      {children}
    </Box>
  );
}

export default function HelpCenter() {
  const navigate = useNavigate();
  const [tab, setTab] = useState(0);
  const [search, setSearch] = useState('');
  const [faqs, setFaqs] = useState<FaqItem[]>([]);
  const [guides, setGuides] = useState<GuideItem[]>([]);
  const [gettingStarted, setGettingStarted] = useState<GettingStartedItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [faqCategory, setFaqCategory] = useState<string | null>(null);
  const [expandedCard, setExpandedCard] = useState<string | null>(null);

  useEffect(() => {
    const controller = new AbortController();
    Promise.all([
      documentationApi.getFaqs().catch(() => [] as FaqItem[]),
      documentationApi.getGuides().catch(() => [] as GuideItem[]),
      documentationApi.getGettingStarted().catch(() => [] as GettingStartedItem[]),
    ]).then(([faqData, guideData, gsData]) => {
      if (controller.signal.aborted) return;
      setFaqs(faqData.sort((a, b) => a.order - b.order));
      setGuides(guideData);
      setGettingStarted(gsData);
      setError(null);
    }).catch((err) => {
      if (controller.signal.aborted) return;
      setError(err instanceof Error ? err.message : 'Failed to load help content');
    }).finally(() => {
      if (!controller.signal.aborted) setLoading(false);
    });
    return () => controller.abort();
  }, []);

  const term = search.toLowerCase().trim();

  // Filter getting started cards
  const filteredGS = useMemo(() => {
    if (!term) return gettingStarted;
    return gettingStarted.filter(
      item => item.title.toLowerCase().includes(term)
        || item.summary.toLowerCase().includes(term)
        || item.content.toLowerCase().includes(term),
    );
  }, [gettingStarted, term]);

  // Filter FAQs
  const faqCategories = useMemo(() => {
    const cats = new Set<string>();
    faqs.forEach(faq => { if (faq.category) cats.add(faq.category); });
    return Array.from(cats);
  }, [faqs]);

  const filteredFaqs = useMemo(() => {
    return faqs.filter(faq => {
      const matchesSearch = !term
        || faq.q.toLowerCase().includes(term)
        || faq.a.toLowerCase().includes(term);
      const matchesCategory = !faqCategory || faq.category === faqCategory;
      return matchesSearch && matchesCategory;
    });
  }, [faqs, term, faqCategory]);

  // Filter guides
  const filteredGuides = useMemo(() => {
    if (!term) return guides;
    return guides.filter(
      g => g.title.toLowerCase().includes(term)
        || g.description.toLowerCase().includes(term)
        || g.typeKey.toLowerCase().includes(term),
    );
  }, [guides, term]);

  // Auto-switch to tab with results when searching
  const matchCounts = useMemo(() => ({
    gs: filteredGS.length,
    faqs: filteredFaqs.length,
    guides: filteredGuides.length,
  }), [filteredGS, filteredFaqs, filteredGuides]);

  if (loading) return <LoadingSpinner message="Loading Help Center..." />;

  return (
    <Box>
      {/* Header */}
      <Paper
        elevation={0}
        sx={{
          p: { xs: 3, md: 4 },
          mb: 3,
          borderRadius: 3,
          background: pageHeaderGradient(tokens.colors.primaryContainer),
        }}
      >
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 2, mb: 1 }}>
          <HelpOutlineIcon sx={{ fontSize: 32, color: tokens.colors.primary }} />
          <Typography component="h1" variant="h4" fontWeight={700}>
            Help Center
          </Typography>
        </Box>
        <Typography variant="body1" color="text.secondary">
          Everything you need to get started, find answers, and make the most of NextRung.
        </Typography>
      </Paper>

      {error && <Alert severity="error" sx={{ mb: 2 }} onClose={() => setError(null)}>{error}</Alert>}

      {/* Search */}
      <TextField
        fullWidth
        placeholder="Search across all help content..."
        aria-label="Search help content"
        value={search}
        onChange={e => setSearch(e.target.value)}
        slotProps={{
          input: {
            startAdornment: (
              <InputAdornment position="start">
                <SearchIcon sx={{ color: tokens.colors.onSurfaceVariant }} />
              </InputAdornment>
            ),
          },
        }}
        sx={{
          mb: 2,
          '& .MuiOutlinedInput-root': {
            borderRadius: 2,
            backgroundColor: tokens.colors.surfaceContainerLow,
          },
        }}
      />

      {/* Search results summary */}
      {term && (
        <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }} aria-live="polite">
          Found {matchCounts.gs + matchCounts.faqs + matchCounts.guides} results
          across all sections
        </Typography>
      )}

      {/* Tabs */}
      <Tabs
        value={tab}
        onChange={(_, v) => setTab(v)}
        sx={{
          borderBottom: `1px solid ${tokens.colors.outlineVariant}`,
          '& .MuiTab-root': { textTransform: 'none', fontWeight: 600 },
        }}
      >
        <Tab
          icon={<RocketLaunchIcon sx={{ fontSize: 20 }} />}
          iconPosition="start"
          label={`Getting Started${term ? ` (${matchCounts.gs})` : ''}`}
          id="help-tab-0"
          aria-controls="help-tabpanel-0"
        />
        <Tab
          icon={<QuizIcon sx={{ fontSize: 20 }} />}
          iconPosition="start"
          label={`FAQs${term ? ` (${matchCounts.faqs})` : ''}`}
          id="help-tab-1"
          aria-controls="help-tabpanel-1"
        />
        <Tab
          icon={<MenuBookIcon sx={{ fontSize: 20 }} />}
          iconPosition="start"
          label={`Assessment Guides${term ? ` (${matchCounts.guides})` : ''}`}
          id="help-tab-2"
          aria-controls="help-tabpanel-2"
        />
        <Tab
          icon={<SupportAgentIcon sx={{ fontSize: 20 }} />}
          iconPosition="start"
          label="Contact"
          id="help-tab-3"
          aria-controls="help-tabpanel-3"
        />
      </Tabs>

      {/* Getting Started */}
      <TabPanel value={tab} index={0}>
        {filteredGS.length > 0 ? (
          <Grid container spacing={2}>
            {filteredGS.map(item => {
              const Icon = getIcon(item.icon);
              const isExpanded = expandedCard === item.id;
              return (
                <Grid size={{ xs: 12, sm: 6, md: 4 }} key={item.id}>
                  <Card
                    elevation={0}
                    sx={{
                      height: '100%',
                      border: `1px solid ${tokens.colors.outlineVariant}`,
                      borderRadius: 3,
                      transition: 'box-shadow 0.2s, border-color 0.2s',
                      '&:hover': {
                        boxShadow: tokens.shadows.md,
                        borderColor: tokens.colors.primary,
                      },
                    }}
                  >
                    <CardActionArea
                      onClick={() => setExpandedCard(isExpanded ? null : item.id)}
                      sx={{ height: '100%', display: 'flex', alignItems: 'flex-start' }}
                    >
                      <CardContent sx={{ p: 3, width: '100%' }}>
                        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5, mb: 1.5 }}>
                          <Box
                            sx={{
                              width: 40,
                              height: 40,
                              borderRadius: 2,
                              display: 'flex',
                              alignItems: 'center',
                              justifyContent: 'center',
                              backgroundColor: tokens.colors.primaryContainer,
                              color: tokens.colors.primary,
                            }}
                          >
                            <Icon fontSize="small" />
                          </Box>
                          <Typography variant="subtitle1" fontWeight={700} noWrap>
                            {item.title}
                          </Typography>
                        </Box>
                        <Typography variant="body2" color="text.secondary" sx={{ lineHeight: 1.6 }}>
                          {isExpanded ? item.content : item.summary}
                        </Typography>
                        {isExpanded && (
                          <Typography
                            variant="caption"
                            color="primary"
                            sx={{ mt: 1, display: 'block', fontWeight: 600 }}
                          >
                            Click to collapse
                          </Typography>
                        )}
                      </CardContent>
                    </CardActionArea>
                  </Card>
                </Grid>
              );
            })}
          </Grid>
        ) : (
          <EmptyState
            icon={RocketLaunchIcon}
            title="No matching content"
            description="Try a different search term."
          />
        )}
      </TabPanel>

      {/* FAQs */}
      <TabPanel value={tab} index={1}>
        {/* Category filters */}
        {faqCategories.length > 0 && (
          <Stack direction="row" spacing={1} sx={{ mb: 2, flexWrap: 'wrap', gap: 1 }}>
            <Chip
              label="All"
              variant={faqCategory === null ? 'filled' : 'outlined'}
              color={faqCategory === null ? 'primary' : 'default'}
              onClick={() => setFaqCategory(null)}
              size="small"
            />
            {faqCategories.map(cat => (
              <Chip
                key={cat}
                label={cat}
                variant={faqCategory === cat ? 'filled' : 'outlined'}
                color={faqCategory === cat ? 'primary' : 'default'}
                onClick={() => setFaqCategory(cat)}
                size="small"
              />
            ))}
          </Stack>
        )}

        {filteredFaqs.length > 0 ? (
          filteredFaqs.map(({ id, q, a }) => (
            <Accordion
              key={id}
              elevation={0}
              disableGutters
              sx={{
                border: `1px solid ${tokens.colors.outlineVariant}`,
                borderRadius: '12px !important',
                mb: 1.5,
                '&:before': { display: 'none' },
                '&.Mui-expanded': { mb: 1.5 },
              }}
            >
              <AccordionSummary
                expandIcon={<ExpandMoreIcon />}
                sx={{
                  px: 3,
                  py: 0.5,
                  '& .MuiAccordionSummary-content': { my: 1.5 },
                }}
              >
                <Typography fontWeight={600} sx={{ fontSize: '0.95rem' }}>{q}</Typography>
              </AccordionSummary>
              <AccordionDetails sx={{ px: 3, pb: 2.5, pt: 0 }}>
                <Typography variant="body2" color="text.secondary" sx={{ lineHeight: 1.7 }}>
                  {a}
                </Typography>
              </AccordionDetails>
            </Accordion>
          ))
        ) : (
          <EmptyState
            icon={QuizIcon}
            title={term ? 'No matching FAQs' : 'No FAQs available'}
            description={term
              ? 'Try a different search term or clear your filter.'
              : 'FAQs will appear here once they are published.'}
          />
        )}
      </TabPanel>

      {/* Assessment Guides */}
      <TabPanel value={tab} index={2}>
        {filteredGuides.length > 0 ? (
          <Grid container spacing={2}>
            {filteredGuides.map(guide => (
              <Grid size={{ xs: 12, sm: 6 }} key={guide.typeKey}>
                <Card
                  elevation={0}
                  sx={{
                    border: `1px solid ${tokens.colors.outlineVariant}`,
                    borderRadius: 3,
                    transition: 'box-shadow 0.2s, border-color 0.2s',
                    '&:hover': {
                      boxShadow: tokens.shadows.md,
                      borderColor: tokens.colors.primary,
                    },
                  }}
                >
                  <CardActionArea onClick={() => navigate('/assessment/new')}>
                    <CardContent sx={{ p: 3 }}>
                      <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5, mb: 1.5 }}>
                        <Box
                          sx={{
                            width: 40,
                            height: 40,
                            borderRadius: 2,
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            backgroundColor: tokens.colors.secondaryContainer,
                            color: tokens.colors.secondary,
                          }}
                        >
                          <AssignmentIcon fontSize="small" />
                        </Box>
                        <Typography variant="subtitle1" fontWeight={700} noWrap>
                          {guide.title}
                        </Typography>
                      </Box>
                      <Typography variant="body2" color="text.secondary" sx={{ lineHeight: 1.6, mb: 1.5, display: '-webkit-box', WebkitLineClamp: 3, WebkitBoxOrient: 'vertical', overflow: 'hidden' }}>
                        {guide.description || 'Evaluate your maturity and receive personalized recommendations.'}
                      </Typography>
                      {guide.categoryCount > 0 && (
                        <Chip
                          label={`${guide.categoryCount} categories`}
                          size="small"
                          variant="outlined"
                          sx={{ borderRadius: 1.5 }}
                        />
                      )}
                    </CardContent>
                  </CardActionArea>
                </Card>
              </Grid>
            ))}
          </Grid>
        ) : (
          <EmptyState
            icon={MenuBookIcon}
            title={term ? 'No matching guides' : 'No assessment guides available'}
            description={term
              ? 'Try a different search term.'
              : 'Assessment guides will appear here once assessment types are configured.'}
          />
        )}
      </TabPanel>

      {/* Contact / Support */}
      <TabPanel value={tab} index={3}>
        <Card
          elevation={0}
          sx={{
            maxWidth: 600,
            border: `1px solid ${tokens.colors.outlineVariant}`,
            borderRadius: 3,
          }}
        >
          <CardContent sx={{ p: 4 }}>
            <Box sx={{ display: 'flex', alignItems: 'center', gap: 2, mb: 2 }}>
              <Box
                sx={{
                  width: 48,
                  height: 48,
                  borderRadius: 2,
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  backgroundColor: tokens.colors.tertiaryContainer,
                  color: tokens.colors.tertiary,
                }}
              >
                <SupportAgentIcon />
              </Box>
              <Typography variant="h6" fontWeight={700}>
                Get Support
              </Typography>
            </Box>
            <Typography variant="body2" color="text.secondary" sx={{ lineHeight: 1.7, mb: 3 }}>
              Need help with NextRung? Our team is here to assist you with any questions
              about assessments, scoring, or platform configuration.
            </Typography>
            <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5 }}>
              <EmailIcon sx={{ color: tokens.colors.primary, fontSize: 20 }} />
              <Typography variant="body2" fontWeight={600}>
                Contact your system administrator for support.
              </Typography>
            </Box>
          </CardContent>
        </Card>
      </TabPanel>
    </Box>
  );
}
