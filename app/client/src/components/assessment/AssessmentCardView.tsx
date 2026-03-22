import {
  Grid, Card, CardContent, Box, Typography, Chip, Button,
} from '@mui/material';
import VisibilityIcon from '@mui/icons-material/Visibility';
import EditIcon from '@mui/icons-material/Edit';
import { tokens } from '@/theme/theme';
import { type Assessment, getAuthorName } from '@/types/assessment';

const STATUS_COLORS: Record<string, 'warning' | 'info' | 'success' | 'default'> = {
  'draft': 'default',
  'in-progress': 'warning',
  'completed': 'success',
  'submitted': 'info',
};

interface AssessmentCardViewProps {
  assessments: Assessment[];
  canEdit: boolean;
  allowEditCompleted?: boolean;
  onView: (id: string) => void;
}

export default function AssessmentCardView({ assessments, canEdit, allowEditCompleted = false, onView }: AssessmentCardViewProps) {
  if (assessments.length === 0) return null;

  return (
    <Grid container spacing={2}>
      {assessments.map((assessment) => (
        <Grid size={{ xs: 12, sm: 6, lg: 4 }} key={assessment.id}>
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
              <Typography variant="caption" color="text.secondary" display="block" sx={{ mb: 0.5 }}>
                Created by: {getAuthorName(assessment.author)}
              </Typography>
              <Typography variant="caption" color="text.secondary" display="block" sx={{ mb: 2 }}>
                Last updated: {new Date(assessment.lastUpdated || assessment.created).toLocaleDateString()}
              </Typography>
              <Box sx={{ display: 'flex', gap: 1 }}>
                <Button size="small" variant="outlined" startIcon={<VisibilityIcon />} onClick={() => onView(assessment.id)}>
                  View
                </Button>
                {canEdit && (assessment.status !== 'completed' || allowEditCompleted) && assessment.status !== 'submitted' && (
                  <Button size="small" variant="contained" startIcon={<EditIcon />} onClick={() => onView(assessment.id)}>
                    Continue
                  </Button>
                )}
              </Box>
            </CardContent>
          </Card>
        </Grid>
      ))}
    </Grid>
  );
}
