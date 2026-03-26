import { useState, useEffect, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Box,
  Typography,
  Paper,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  Breadcrumbs,
  Link,
  Chip,
  FormControl,
  InputLabel,
  Select,
  MenuItem,
  useMediaQuery,
  useTheme,
  Skeleton,
  Tooltip,
  Collapse,
  IconButton,
  Alert,
} from '@mui/material';
import TrendingUpIcon from '@mui/icons-material/TrendingUp';
import TrendingDownIcon from '@mui/icons-material/TrendingDown';
import TrendingFlatIcon from '@mui/icons-material/TrendingFlat';
import NavigateNextIcon from '@mui/icons-material/NavigateNext';
import KeyboardArrowDownIcon from '@mui/icons-material/KeyboardArrowDown';
import KeyboardArrowUpIcon from '@mui/icons-material/KeyboardArrowUp';
import { tokens, pageHeaderGradient } from '@/theme/theme';
import {
  assessmentHistoryApi,
  type PerformanceHistory,
  type CategoryScore,
} from '@/api/assessment-history';

// Available suppliers and assessment types for the filter bar
const SUPPLIERS = ['Contoso Ltd.', 'Fabrikam Inc.', 'Northwind Traders', 'Tailspin Toys'];
const ASSESSMENT_TYPES = [
  { value: 'coecheck', label: 'COE Check' },
  { value: 'ghskills', label: 'GitHub Skills' },
  { value: 'appseskills', label: 'App SE Skills' },
  { value: 'devproductivity', label: 'Dev Productivity' },
];

/** Format a score for display */
function formatScore(value: number | null): string {
  if (value === null) return '—';
  if (value === 0) return '0%';
  return Number.isInteger(value) ? `${value}%` : `${value.toFixed(1)}%`;
}

/** Trend icon with color coding */
function TrendIndicator({ trend }: { trend: 'up' | 'down' | 'stable' }) {
  const config = {
    up: { Icon: TrendingUpIcon, color: '#4CAF50', label: 'Improving' },
    down: { Icon: TrendingDownIcon, color: '#F44336', label: 'Declining' },
    stable: { Icon: TrendingFlatIcon, color: '#2196F3', label: 'Stable' },
  }[trend];

  return (
    <Tooltip title={config.label} arrow>
      <config.Icon
        sx={{ fontSize: 22, color: config.color, verticalAlign: 'middle' }}
        aria-label={config.label}
      />
    </Tooltip>
  );
}

/** Mini sparkline rendered as an SVG polyline */
function MiniSparkline({ scores, trend }: { scores: (number | null)[]; trend: string }) {
  const valid = scores.filter((s): s is number => s !== null);
  if (valid.length < 2) return null;

  const w = 48;
  const h = 20;
  const min = Math.min(...valid) - 2;
  const max = Math.max(...valid) + 2;
  const range = max - min || 1;
  const points = valid
    .map((v, i) => {
      const x = (i / (valid.length - 1)) * w;
      const y = h - ((v - min) / range) * h;
      return `${x},${y}`;
    })
    .join(' ');

  const color = trend === 'up' ? '#4CAF50' : trend === 'down' ? '#F44336' : '#2196F3';

  return (
    <svg width={w} height={h} style={{ display: 'inline-block', verticalAlign: 'middle', marginLeft: 6 }}>
      <polyline
        points={points}
        fill="none"
        stroke={color}
        strokeWidth={1.5}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

/** Expandable category row */
function CategoryRow({
  category,
  periods,
  currentPeriod,
  isOverall,
}: {
  category: CategoryScore | { name: string; key: string; scores: (number | null)[]; trend: 'up' | 'down' | 'stable' };
  periods: string[];
  currentPeriod: string;
  isOverall?: boolean;
}) {
  const [expanded, setExpanded] = useState(false);

  const rowSx = isOverall
    ? { backgroundColor: '#FFFDE7', '& td, & th': { fontWeight: 700 } }
    : {
        '&:nth-of-type(even)': { backgroundColor: 'rgba(0,0,0,0.015)' },
        '&:hover': { backgroundColor: 'rgba(0,0,0,0.03)' },
      };

  return (
    <>
      <TableRow sx={rowSx}>
        <TableCell
          component="th"
          scope="row"
          sx={{
            fontWeight: isOverall ? 700 : 500,
            whiteSpace: 'nowrap',
            borderRight: `1px solid ${tokens.colors.outlineVariant}`,
            position: 'sticky',
            left: 0,
            backgroundColor: isOverall ? '#FFFDE7' : tokens.colors.surfaceContainerLowest,
            zIndex: 1,
          }}
        >
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.5 }}>
            {!isOverall && (
              <IconButton
                size="small"
                onClick={() => setExpanded(!expanded)}
                aria-label={expanded ? 'Collapse' : 'Expand'}
                sx={{ p: 0.25 }}
              >
                {expanded ? (
                  <KeyboardArrowUpIcon fontSize="small" />
                ) : (
                  <KeyboardArrowDownIcon fontSize="small" />
                )}
              </IconButton>
            )}
            {category.name}
          </Box>
        </TableCell>

        {periods.map((period, i) => {
          const isCurrent = period === currentPeriod;
          return (
            <TableCell
              key={period}
              align="right"
              sx={{
                backgroundColor: isCurrent
                  ? isOverall
                    ? '#FFF9C4'
                    : '#FFFDE7'
                  : undefined,
                fontWeight: isOverall ? 700 : 400,
                fontVariantNumeric: 'tabular-nums',
              }}
            >
              {formatScore(category.scores[i] ?? null)}
            </TableCell>
          );
        })}

        <TableCell align="center" sx={{ whiteSpace: 'nowrap' }}>
          <TrendIndicator trend={category.trend} />
          <MiniSparkline scores={category.scores} trend={category.trend} />
        </TableCell>
      </TableRow>

      {!isOverall && (
        <TableRow>
          <TableCell colSpan={periods.length + 2} sx={{ py: 0, borderBottom: expanded ? undefined : 'none' }}>
            <Collapse in={expanded} timeout="auto" unmountOnExit>
              <Box sx={{ py: 1.5, px: 2, color: tokens.colors.onSurfaceVariant, fontSize: '0.85rem' }}>
                <Typography variant="body2" color="text.secondary">
                  Detailed breakdown for <strong>{category.name}</strong> is available when connected to a live data source.
                </Typography>
              </Box>
            </Collapse>
          </TableCell>
        </TableRow>
      )}
    </>
  );
}

export default function SupplierPerformanceHistory() {
  const navigate = useNavigate();
  const theme = useTheme();
  const isMobile = useMediaQuery(theme.breakpoints.down('sm'));

  const [data, setData] = useState<PerformanceHistory | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Filters
  const [supplier, setSupplier] = useState(SUPPLIERS[0]);
  const [assessmentType, setAssessmentType] = useState(ASSESSMENT_TYPES[0]!.value);
  const [dateRange, setDateRange] = useState('all');

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setError(null);

    assessmentHistoryApi
      .getPerformanceHistory(assessmentType, supplier)
      .then((result) => {
        if (!cancelled) setData(result);
      })
      .catch((err) => {
        if (!cancelled) setError(err?.message || 'Failed to load performance history');
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [assessmentType, supplier]);

  const filteredPeriods = useMemo(() => {
    if (!data) return [];
    if (dateRange === 'last3') return data.periods.slice(-3);
    if (dateRange === 'last2') return data.periods.slice(-2);
    return data.periods;
  }, [data, dateRange]);

  const periodStartIndex = useMemo(() => {
    if (!data) return 0;
    return data.periods.length - filteredPeriods.length;
  }, [data, filteredPeriods]);

  const sliceScores = (scores: (number | null)[]) =>
    scores.slice(periodStartIndex, periodStartIndex + filteredPeriods.length);

  return (
    <Box sx={{ maxWidth: 1200, mx: 'auto', py: { xs: 2, md: 3 }, px: { xs: 2, md: 3 } }}>
      {/* Breadcrumbs */}
      <Breadcrumbs separator={<NavigateNextIcon fontSize="small" />} sx={{ mb: 2 }}>
        <Link
          component="button"
          underline="hover"
          color="inherit"
          onClick={() => navigate('/dashboard')}
          sx={{ fontSize: '0.875rem' }}
        >
          Assessments
        </Link>
        <Typography color="text.primary" sx={{ fontSize: '0.875rem', fontWeight: 600 }}>
          Performance History
        </Typography>
      </Breadcrumbs>

      {/* Page header */}
      <Paper
        elevation={0}
        sx={{
          p: { xs: 2, md: 3 },
          mb: 3,
          borderRadius: `${tokens.shape.borderRadiusLg}px`,
          background: pageHeaderGradient(),
          border: `1px solid ${tokens.colors.outlineVariant}`,
        }}
      >
        <Typography variant="h4" sx={{ fontWeight: 700, mb: 0.5 }}>
          Supplier Performance History
        </Typography>
        <Typography variant="body2" color="text.secondary">
          Track scoring trends across assessment periods
        </Typography>
        {data && (
          <Box sx={{ display: 'flex', gap: 1, mt: 1.5, flexWrap: 'wrap' }}>
            <Chip label={data.supplier} size="small" color="primary" variant="outlined" />
            <Chip
              label={ASSESSMENT_TYPES.find((t) => t.value === assessmentType)?.label || assessmentType}
              size="small"
              variant="outlined"
            />
          </Box>
        )}
      </Paper>

      {/* Filter bar */}
      <Paper
        elevation={0}
        sx={{
          p: 2,
          mb: 3,
          borderRadius: `${tokens.shape.borderRadiusMd}px`,
          border: `1px solid ${tokens.colors.outlineVariant}`,
          display: 'flex',
          gap: 2,
          flexWrap: 'wrap',
          alignItems: 'center',
        }}
      >
        <FormControl size="small" sx={{ minWidth: 180 }}>
          <InputLabel>Supplier</InputLabel>
          <Select value={supplier} label="Supplier" onChange={(e) => setSupplier(e.target.value)}>
            {SUPPLIERS.map((s) => (
              <MenuItem key={s} value={s}>
                {s}
              </MenuItem>
            ))}
          </Select>
        </FormControl>

        <FormControl size="small" sx={{ minWidth: 160 }}>
          <InputLabel>Assessment Type</InputLabel>
          <Select
            value={assessmentType}
            label="Assessment Type"
            onChange={(e) => setAssessmentType(e.target.value)}
          >
            {ASSESSMENT_TYPES.map((t) => (
              <MenuItem key={t.value} value={t.value}>
                {t.label}
              </MenuItem>
            ))}
          </Select>
        </FormControl>

        <FormControl size="small" sx={{ minWidth: 140 }}>
          <InputLabel>Date Range</InputLabel>
          <Select value={dateRange} label="Date Range" onChange={(e) => setDateRange(e.target.value)}>
            <MenuItem value="all">All Periods</MenuItem>
            <MenuItem value="last3">Last 3</MenuItem>
            <MenuItem value="last2">Last 2</MenuItem>
          </Select>
        </FormControl>
      </Paper>

      {/* Error state */}
      {error && (
        <Alert severity="error" sx={{ mb: 3 }}>
          {error}
        </Alert>
      )}

      {/* Loading skeleton */}
      {loading && (
        <Paper elevation={0} sx={{ p: 2, borderRadius: `${tokens.shape.borderRadiusMd}px` }}>
          {Array.from({ length: 7 }).map((_, i) => (
            <Skeleton key={i} variant="rectangular" height={40} sx={{ mb: 1, borderRadius: 1 }} />
          ))}
        </Paper>
      )}

      {/* Performance table */}
      {!loading && data && (
        <Paper
          elevation={0}
          sx={{
            borderRadius: `${tokens.shape.borderRadiusMd}px`,
            border: `1px solid ${tokens.colors.outlineVariant}`,
            overflow: 'hidden',
          }}
        >
          {/* Table title */}
          <Box
            sx={{
              px: 3,
              py: 2,
              borderBottom: `1px solid ${tokens.colors.outlineVariant}`,
              backgroundColor: tokens.colors.surfaceContainerLow,
            }}
          >
            <Typography
              variant="h6"
              sx={{ fontWeight: 600, textAlign: 'center', letterSpacing: '0.02em' }}
            >
              ~ Supplier Performance History ~
            </Typography>
          </Box>

          <TableContainer sx={{ overflowX: 'auto' }}>
            <Table size={isMobile ? 'small' : 'medium'} sx={{ minWidth: 600 }}>
              <TableHead>
                <TableRow
                  sx={{
                    backgroundColor: tokens.colors.surfaceContainerHigh,
                    '& th': {
                      fontWeight: 700,
                      fontSize: '0.8125rem',
                      color: tokens.colors.onSurface,
                      borderBottom: `2px solid ${tokens.colors.outlineVariant}`,
                      whiteSpace: 'nowrap',
                    },
                  }}
                >
                  <TableCell
                    sx={{
                      position: 'sticky',
                      left: 0,
                      backgroundColor: tokens.colors.surfaceContainerHigh,
                      zIndex: 2,
                      borderRight: `1px solid ${tokens.colors.outlineVariant}`,
                    }}
                  >
                    SRC Scoring Category
                  </TableCell>
                  {filteredPeriods.map((period) => {
                    const isCurrent = period === data.currentPeriod;
                    return (
                      <TableCell
                        key={period}
                        align="right"
                        sx={{
                          backgroundColor: isCurrent ? '#FFF9C4' : undefined,
                          color: isCurrent ? '#5D4037' : undefined,
                          fontWeight: isCurrent ? 800 : 700,
                        }}
                      >
                        {period}
                        {isCurrent && (
                          <Box
                            component="span"
                            sx={{
                              display: 'block',
                              fontSize: '0.6875rem',
                              fontWeight: 600,
                              color: '#8D6E0F',
                              lineHeight: 1,
                              mt: 0.25,
                            }}
                          >
                            (Current)
                          </Box>
                        )}
                      </TableCell>
                    );
                  })}
                  <TableCell align="center">Trend</TableCell>
                </TableRow>
              </TableHead>

              <TableBody>
                {data.categories.map((cat) => (
                  <CategoryRow
                    key={cat.key}
                    category={{ ...cat, scores: sliceScores(cat.scores) }}
                    periods={filteredPeriods}
                    currentPeriod={data.currentPeriod}
                  />
                ))}

                {/* Divider before overall */}
                <TableRow>
                  <TableCell
                    colSpan={filteredPeriods.length + 2}
                    sx={{ p: 0, borderBottom: `2px solid ${tokens.colors.outline}` }}
                  />
                </TableRow>

                <CategoryRow
                  category={{
                    key: 'overall',
                    name: 'Overall Score',
                    scores: sliceScores(data.overall.scores),
                    trend: data.overall.trend,
                  }}
                  periods={filteredPeriods}
                  currentPeriod={data.currentPeriod}
                  isOverall
                />
              </TableBody>
            </Table>
          </TableContainer>

          {/* Legend */}
          <Box
            sx={{
              px: 3,
              py: 1.5,
              borderTop: `1px solid ${tokens.colors.outlineVariant}`,
              backgroundColor: tokens.colors.surfaceContainerLow,
              display: 'flex',
              gap: 3,
              flexWrap: 'wrap',
              alignItems: 'center',
            }}
          >
            <Typography variant="caption" color="text.secondary" sx={{ fontWeight: 600, mr: 1 }}>
              Trend Legend:
            </Typography>
            <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.5 }}>
              <TrendingUpIcon sx={{ fontSize: 16, color: '#4CAF50' }} />
              <Typography variant="caption" color="text.secondary">
                Improving (&gt;5% increase)
              </Typography>
            </Box>
            <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.5 }}>
              <TrendingDownIcon sx={{ fontSize: 16, color: '#F44336' }} />
              <Typography variant="caption" color="text.secondary">
                Declining (&gt;5% decrease)
              </Typography>
            </Box>
            <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.5 }}>
              <TrendingFlatIcon sx={{ fontSize: 16, color: '#2196F3' }} />
              <Typography variant="caption" color="text.secondary">
                Stable (±5%)
              </Typography>
            </Box>
          </Box>
        </Paper>
      )}
    </Box>
  );
}
