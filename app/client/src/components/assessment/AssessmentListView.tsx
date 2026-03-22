import {
  List, ListItem, ListItemText, Box, Typography, Chip, IconButton, Tooltip,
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

interface AssessmentListViewProps {
  assessments: Assessment[];
  canEdit: boolean;
  allowEditCompleted?: boolean;
  onView: (id: string) => void;
}

export default function AssessmentListView({ assessments, canEdit, allowEditCompleted = false, onView }: AssessmentListViewProps) {
  if (assessments.length === 0) return null;

  return (
    <List disablePadding sx={{ border: `1px solid ${tokens.colors.outlineVariant}`, borderRadius: 2, overflow: 'hidden' }}>
      {assessments.map((assessment, index) => (
        <ListItem
          key={assessment.id}
          divider={index < assessments.length - 1}
          sx={{
            px: 2.5,
            py: 1.5,
            '&:hover': { backgroundColor: tokens.colors.surfaceContainerLow },
          }}
          secondaryAction={
            <Box sx={{ display: 'flex', gap: 0.5 }}>
              <Tooltip title="View">
                <IconButton size="small" onClick={() => onView(assessment.id)}>
                  <VisibilityIcon fontSize="small" />
                </IconButton>
              </Tooltip>
              {canEdit && (assessment.status !== 'completed' || allowEditCompleted) && assessment.status !== 'submitted' && (
                <Tooltip title="Continue">
                  <IconButton size="small" onClick={() => onView(assessment.id)} color="primary">
                    <EditIcon fontSize="small" />
                  </IconButton>
                </Tooltip>
              )}
            </Box>
          }
        >
          <ListItemText
            primary={
              <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5 }}>
                <Typography variant="body2" fontWeight={600} sx={{ minWidth: 0, flex: 1 }} noWrap>
                  {assessment.title || assessment.category || 'Assessment'}
                </Typography>
                <Chip
                  label={assessment.status}
                  size="small"
                  color={STATUS_COLORS[assessment.status] || 'default'}
                  variant="outlined"
                />
              </Box>
            }
            secondary={
              <Box sx={{ display: 'flex', gap: 2, mt: 0.5 }}>
                <Typography variant="caption" color="text.secondary">
                  {assessment.assessmentType || assessment.category}
                </Typography>
                <Typography variant="caption" color="text.secondary">
                  By: {getAuthorName(assessment.author)}
                </Typography>
                <Typography variant="caption" color="text.secondary">
                  Updated: {new Date(assessment.lastUpdated || assessment.created).toLocaleDateString()}
                </Typography>
              </Box>
            }
          />
        </ListItem>
      ))}
    </List>
  );
}
