import { useState, useEffect, useMemo } from 'react';
import {
  Box, Typography, Paper, TextField, InputAdornment,
  Accordion, AccordionSummary, AccordionDetails,
  Chip, Stack, Alert,
} from '@mui/material';
import ExpandMoreIcon from '@mui/icons-material/ExpandMore';
import SearchIcon from '@mui/icons-material/Search';
import QuizIcon from '@mui/icons-material/Quiz';
import { documentationApi, type FaqItem } from '@/api/documentation';
import LoadingSpinner from '@/components/common/LoadingSpinner';
import EmptyState from '@/components/common/EmptyState';
import { tokens, pageHeaderGradient } from '@/theme/theme';

export default function HelpFaq() {
  const [faqs, setFaqs] = useState<FaqItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [search, setSearch] = useState('');
  const [activeCategory, setActiveCategory] = useState<string | null>(null);

  useEffect(() => {
    const controller = new AbortController();
    documentationApi.getFaqs()
      .then(data => {
        if (controller.signal.aborted) return;
        setFaqs(data.sort((a, b) => a.order - b.order));
        setError(null);
      })
      .catch((err) => {
        if (controller.signal.aborted) return;
        setError(err instanceof Error ? err.message : 'Failed to load FAQs');
        setFaqs([]);
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false);
      });
    return () => controller.abort();
  }, []);

  // Derive categories from FAQ data
  const categories = useMemo(() => {
    const cats = new Set<string>();
    faqs.forEach(faq => {
      if (faq.category) {
        cats.add(faq.category);
      }
    });
    return Array.from(cats);
  }, [faqs]);

  const filtered = useMemo(() => {
    const term = search.toLowerCase().trim();
    return faqs.filter(faq => {
      const matchesSearch = !term
        || faq.q.toLowerCase().includes(term)
        || faq.a.toLowerCase().includes(term);
      const matchesCategory = !activeCategory
        || faq.category === activeCategory;
      return matchesSearch && matchesCategory;
    });
  }, [faqs, search, activeCategory]);

  if (loading) return <LoadingSpinner message="Loading FAQs..." />;

  return (
    <Box>
      {/* Header */}
      <Paper
        elevation={0}
        sx={{
          p: { xs: 3, md: 4 },
          mb: 3,
          borderRadius: 3,
          background: pageHeaderGradient(tokens.colors.tertiaryContainer),
        }}
      >
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 2, mb: 1 }}>
          <QuizIcon sx={{ fontSize: 32, color: tokens.colors.tertiary }} />
          <Typography variant="h4" fontWeight={700}>
            Frequently Asked Questions
          </Typography>
        </Box>
        <Typography variant="body1" color="text.secondary">
          Find answers to common questions about NextRung assessments, scoring, and features.
        </Typography>
      </Paper>

      {/* Search */}
      {error && <Alert severity="error" sx={{ mb: 2 }} onClose={() => setError(null)}>{error}</Alert>}
      <TextField
        fullWidth
        placeholder="Search FAQs..."
        aria-label="Search FAQs"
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

      {/* Category filters */}
      {categories.length > 0 && (
        <Stack direction="row" spacing={1} sx={{ mb: 2, flexWrap: 'wrap', gap: 1 }}>
          <Chip
            label="All"
            variant={activeCategory === null ? 'filled' : 'outlined'}
            color={activeCategory === null ? 'primary' : 'default'}
            onClick={() => setActiveCategory(null)}
            size="small"
          />
          {categories.map(cat => (
            <Chip
              key={cat}
              label={cat}
              variant={activeCategory === cat ? 'filled' : 'outlined'}
              color={activeCategory === cat ? 'primary' : 'default'}
              onClick={() => setActiveCategory(cat)}
              size="small"
            />
          ))}
        </Stack>
      )}

      {/* Results count when filtering */}
      {search && (
        <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }} aria-live="polite">
          {filtered.length} {filtered.length === 1 ? 'result' : 'results'} found
        </Typography>
      )}

      {/* FAQ Accordions */}
      {filtered.length > 0 ? (
        filtered.map(({ id, q, a }) => (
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
          title={search ? 'No matching FAQs' : 'No FAQs available'}
          description={search
            ? 'Try a different search term or clear your filter.'
            : 'FAQs will appear here once they are published.'}
        />
      )}
    </Box>
  );
}
