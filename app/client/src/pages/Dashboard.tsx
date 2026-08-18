import { useState, useMemo, useCallback, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Box, Typography, Grid, Button,
  Tabs, Tab, Paper, Alert, useMediaQuery, useTheme,
} from '@mui/material';
import AddCircleOutlineIcon from '@mui/icons-material/AddCircleOutline';
import { useMyAssessments } from '@/hooks/useAssessments';
import { useRbac } from '@/hooks/useRbac';
import LoadingSpinner from '@/components/common/LoadingSpinner';
import ViewModeToggle, { getStoredViewMode, hasExplicitViewModeChoice } from '@/components/assessment/ViewModeToggle';
import type { ViewMode } from '@/components/assessment/ViewModeToggle';
import AssessmentCardView from '@/components/assessment/AssessmentCardView';
import AssessmentListView from '@/components/assessment/AssessmentListView';
import AssessmentTableView from '@/components/assessment/AssessmentTableView';
import AssessmentFilters from '@/components/assessment/AssessmentFilters';
import type { FilterState } from '@/components/assessment/AssessmentFilters';
import AssessmentPagination, { getStoredPageSize } from '@/components/assessment/AssessmentPagination';
import { tokens } from '@/theme/theme';
import type { Assessment } from '@/types/assessment';
import { adminConfigApi } from '@/api/admin-config';

function sortAssessments(items: Assessment[], sortBy: string): Assessment[] {
  return [...items].sort((a, b) => {
    switch (sortBy) {
      case 'title':
        return (a.title || '').localeCompare(b.title || '');
      case 'created':
        return new Date(b.created).getTime() - new Date(a.created).getTime();
      case 'status':
        return a.status.localeCompare(b.status);
      case 'lastUpdated':
      default:
        return new Date(b.lastUpdated || b.created).getTime() - new Date(a.lastUpdated || a.created).getTime();
    }
  });
}

export default function Dashboard() {
  const navigate = useNavigate();
  const theme = useTheme();
  const isMobile = useMediaQuery(theme.breakpoints.down('sm'));
  const { assessments, loading, error, refresh } = useMyAssessments();
  const { canCreateAssessment, canEditAssessment } = useRbac();
  const [tab, setTab] = useState(0);
  const [viewMode, setViewMode] = useState<ViewMode>(getStoredViewMode);
  const [allowEditCompleted, setAllowEditCompleted] = useState(false);
  const [filters, setFilters] = useState<FilterState>({
    search: '',
    status: 'all',
    type: 'all',
    sortBy: 'lastUpdated',
  });
  const [page, setPage] = useState(0);
  const [pageSize, setPageSize] = useState(getStoredPageSize);

  // On mobile, always use card view regardless of stored preference
  const effectiveViewMode: ViewMode = isMobile ? 'card' : viewMode;

  // Apply admin default view mode unless the user has explicitly toggled
  useEffect(() => {
    adminConfigApi.getConfig()
      .then(config => {
        if (!hasExplicitViewModeChoice()) {
          const defaultMode = config?.display?.defaultViewMode;
          if (defaultMode === 'card' || defaultMode === 'list' || defaultMode === 'table') {
            setViewMode(defaultMode);
          }
        }
        setAllowEditCompleted(config?.assessment?.allowEditCompleted ?? false);
      })
      .catch(() => { /* keep fallback */ });
  }, []);

  const handleView = useCallback((id: string) => {
    const assessment = assessments.find(a => a.id === id);
    if (assessment && (assessment.status === 'draft' || assessment.status === 'in-progress'
      || (assessment.status === 'completed' && allowEditCompleted))) {
      navigate(`/assessment/${id}/edit`);
    } else {
      navigate(`/assessment/${id}`);
    }
  }, [navigate, assessments, allowEditCompleted]);

  const inProgress = assessments.filter(a => a.status === 'in-progress' || a.status === 'draft');
  const completed = assessments.filter(a => a.status === 'completed' || a.status === 'submitted');
  const tabAssessments = tab === 0 ? inProgress : completed;

  // Derive available types for filter dropdown
  const availableTypes = useMemo(() => {
    const types = new Set(assessments.map(a => a.assessmentType || a.category).filter(Boolean));
    return Array.from(types) as string[];
  }, [assessments]);

  // Apply filters
  const filtered = useMemo(() => {
    let result = tabAssessments;

    if (filters.search) {
      const q = filters.search.toLowerCase();
      result = result.filter(a =>
        (a.title || '').toLowerCase().includes(q) ||
        (a.category || '').toLowerCase().includes(q) ||
        (a.assessmentType || '').toLowerCase().includes(q)
      );
    }
    if (filters.status !== 'all') {
      result = result.filter(a => a.status === filters.status);
    }
    if (filters.type !== 'all') {
      result = result.filter(a => (a.assessmentType || a.category) === filters.type);
    }

    return sortAssessments(result, filters.sortBy);
  }, [tabAssessments, filters]);

  // Paginate
  const totalCount = filtered.length;
  const paginated = filtered.slice(page * pageSize, page * pageSize + pageSize);

  // Reset page when filters or tab change
  const handleFiltersChange = useCallback((newFilters: FilterState) => {
    setFilters(newFilters);
    setPage(0);
  }, []);

  const handleTabChange = (_: React.SyntheticEvent, v: number) => {
    setTab(v);
    setPage(0);
  };

  const handlePageSizeChange = (newSize: number) => {
    setPageSize(newSize);
    setPage(0);
  };

  if (loading) return <LoadingSpinner message="Loading your assessments..." />;

  return (
    <Box>
      <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 3, flexWrap: 'wrap', gap: 2 }}>
        <Box>
          <Typography component="h1" variant="h4" fontWeight={700}>Dashboard</Typography>
          <Typography variant="body2" color="text.secondary">
            Track your assessment progress and results
          </Typography>
        </Box>
        {canCreateAssessment && (
          <Button
            variant="contained"
            startIcon={<AddCircleOutlineIcon />}
            onClick={() => navigate('/assessment/new')}
          >
            New Assessment
          </Button>
        )}
      </Box>

      {error && (
        <Alert severity="error" sx={{ mb: 2 }} onClose={refresh}>
          {error}
        </Alert>
      )}

      {/* Stats */}
      <Grid container spacing={2} sx={{ mb: 3 }}>
        {[
          { label: 'Total', value: assessments.length, color: tokens.colors.primary },
          { label: 'In Progress', value: inProgress.length, color: tokens.status.warning },
          { label: 'Completed', value: completed.length, color: tokens.status.success },
        ].map(({ label, value, color }) => (
          <Grid size={{ xs: 4 }} key={label}>
            <Paper elevation={0} sx={{ p: 2, textAlign: 'center', border: `1px solid ${tokens.colors.outlineVariant}`, borderRadius: 2 }}>
              <Typography variant="h4" fontWeight={700} sx={{ color }}>{value}</Typography>
              <Typography variant="caption" color="text.secondary">{label}</Typography>
            </Paper>
          </Grid>
        ))}
      </Grid>

      {/* Tabs + View toggle */}
      <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 2, flexWrap: 'wrap', gap: 1 }}>
        <Tabs value={tab} onChange={handleTabChange}>
          <Tab label={`In Progress (${inProgress.length})`} />
          <Tab label={`Completed (${completed.length})`} />
        </Tabs>
        <ViewModeToggle value={viewMode} onChange={setViewMode} sx={{ display: { xs: 'none', sm: 'flex' } }} />
      </Box>

      {/* Filters */}
      <Box sx={{ mb: 2 }}>
        <AssessmentFilters
          filters={filters}
          onChange={handleFiltersChange}
          availableTypes={availableTypes}
        />
      </Box>

      {/* Assessment list */}
      {paginated.length === 0 ? (
        <Paper elevation={0} sx={{ p: 4, textAlign: 'center', border: `1px solid ${tokens.colors.outlineVariant}`, borderRadius: 2 }}>
          <Typography color="text.secondary" sx={{ mb: 2 }}>
            {tab === 0 ? 'No assessments in progress.' : 'No completed assessments yet.'}
          </Typography>
          {tab === 0 && canCreateAssessment && !filters.search && filters.status === 'all' && (
            <Button variant="outlined" onClick={() => navigate('/assessment/new')}>
              Start Your First Assessment
            </Button>
          )}
        </Paper>
      ) : (
        <AssessmentViewRenderer
          viewMode={effectiveViewMode}
          assessments={paginated}
          canEdit={canEditAssessment}
          allowEditCompleted={allowEditCompleted}
          onView={handleView}
        />
      )}

      {/* Pagination */}
      {totalCount > 0 && (
        <AssessmentPagination
          totalCount={totalCount}
          page={page}
          pageSize={pageSize}
          onPageChange={setPage}
          onPageSizeChange={handlePageSizeChange}
        />
      )}
    </Box>
  );
}

function AssessmentViewRenderer({ viewMode, assessments, canEdit, allowEditCompleted, onView }: {
  viewMode: ViewMode;
  assessments: Assessment[];
  canEdit: boolean;
  allowEditCompleted: boolean;
  onView: (id: string) => void;
}) {
  switch (viewMode) {
    case 'list':
      return <AssessmentListView assessments={assessments} canEdit={canEdit} allowEditCompleted={allowEditCompleted} onView={onView} />;
    case 'table':
      return <AssessmentTableView assessments={assessments} canEdit={canEdit} allowEditCompleted={allowEditCompleted} onView={onView} />;
    case 'card':
    default:
      return <AssessmentCardView assessments={assessments} canEdit={canEdit} allowEditCompleted={allowEditCompleted} onView={onView} />;
  }
}
