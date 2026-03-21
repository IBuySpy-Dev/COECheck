import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Box, Typography, Grid, Card, CardContent, Button, Chip,
  Tabs, Tab, Paper, Alert,
} from '@mui/material';
import AddCircleOutlineIcon from '@mui/icons-material/AddCircleOutline';
import VisibilityIcon from '@mui/icons-material/Visibility';
import EditIcon from '@mui/icons-material/Edit';
import { useMyAssessments } from '@/hooks/useAssessments';
import { useRbac } from '@/hooks/useRbac';
import LoadingSpinner from '@/components/common/LoadingSpinner';
import { tokens } from '@/theme/theme';
import type { Assessment } from '@/types/assessment';

const STATUS_COLORS: Record<string, 'warning' | 'info' | 'success' | 'default'> = {
  'draft': 'default',
  'in-progress': 'warning',
  'completed': 'success',
  'submitted': 'info',
};

export default function Dashboard() {
  const navigate = useNavigate();
  const { assessments, loading, error, refresh } = useMyAssessments();
  const { canCreateAssessment, canEditAssessment } = useRbac();
  const [tab, setTab] = useState(0);

  if (loading) return <LoadingSpinner message="Loading your assessments..." />;

  const inProgress = assessments.filter(a => a.status === 'in-progress' || a.status === 'draft');
  const completed = assessments.filter(a => a.status === 'completed' || a.status === 'submitted');
  const displayedAssessments = tab === 0 ? inProgress : completed;

  return (
    <Box>
      <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 3, flexWrap: 'wrap', gap: 2 }}>
        <Box>
          <Typography variant="h4" fontWeight={700}>Dashboard</Typography>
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
          { label: 'In Progress', value: inProgress.length, color: '#ed6c02' },
          { label: 'Completed', value: completed.length, color: '#2e7d32' },
        ].map(({ label, value, color }) => (
          <Grid size={{ xs: 4 }} key={label}>
            <Paper elevation={0} sx={{ p: 2, textAlign: 'center', border: `1px solid ${tokens.colors.outlineVariant}`, borderRadius: 2 }}>
              <Typography variant="h4" fontWeight={700} sx={{ color }}>{value}</Typography>
              <Typography variant="caption" color="text.secondary">{label}</Typography>
            </Paper>
          </Grid>
        ))}
      </Grid>

      {/* Tabs */}
      <Tabs value={tab} onChange={(_, v) => setTab(v)} sx={{ mb: 2 }}>
        <Tab label={`In Progress (${inProgress.length})`} />
        <Tab label={`Completed (${completed.length})`} />
      </Tabs>

      {/* Assessment list */}
      {displayedAssessments.length === 0 ? (
        <Paper elevation={0} sx={{ p: 4, textAlign: 'center', border: `1px solid ${tokens.colors.outlineVariant}`, borderRadius: 2 }}>
          <Typography color="text.secondary" sx={{ mb: 2 }}>
            {tab === 0 ? 'No assessments in progress.' : 'No completed assessments yet.'}
          </Typography>
          {tab === 0 && canCreateAssessment && (
            <Button variant="outlined" onClick={() => navigate('/assessment/new')}>
              Start Your First Assessment
            </Button>
          )}
        </Paper>
      ) : (
        <Grid container spacing={2}>
          {displayedAssessments.map((assessment) => (
            <Grid size={{ xs: 12, sm: 6, lg: 4 }} key={assessment.id}>
              <AssessmentCard
                assessment={assessment}
                canEdit={canEditAssessment}
                onView={() => navigate(`/assessment/review/${assessment.id}`)}
              />
            </Grid>
          ))}
        </Grid>
      )}
    </Box>
  );
}

function AssessmentCard({ assessment, canEdit, onView }: {
  assessment: Assessment;
  canEdit: boolean;
  onView: () => void;
}) {
  return (
    <Card elevation={0} sx={{ border: `1px solid ${tokens.colors.outlineVariant}`, borderRadius: 2 }}>
      <CardContent sx={{ p: 2.5 }}>
        <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', mb: 1 }}>
          <Typography variant="subtitle1" fontWeight={600} sx={{ flex: 1 }}>
            {assessment.title || assessment.category || 'Assessment'}
          </Typography>
          <Chip
            label={assessment.status}
            size="small"
            color={STATUS_COLORS[assessment.status] || 'default'}
            variant="outlined"
          />
        </Box>
        <Typography variant="caption" color="text.secondary" display="block" sx={{ mb: 1 }}>
          {assessment.assessmentType || assessment.category}
        </Typography>
        <Typography variant="caption" color="text.secondary" display="block" sx={{ mb: 2 }}>
          Last updated: {new Date(assessment.lastUpdated || assessment.created).toLocaleDateString()}
        </Typography>

        <Box sx={{ display: 'flex', gap: 1 }}>
          <Button size="small" variant="outlined" startIcon={<VisibilityIcon />} onClick={onView}>
            View
          </Button>
          {canEdit && assessment.status !== 'completed' && assessment.status !== 'submitted' && (
            <Button size="small" variant="contained" startIcon={<EditIcon />} onClick={onView}>
              Continue
            </Button>
          )}
        </Box>
      </CardContent>
    </Card>
  );
}
