import { useState } from 'react';
import {
  Table, TableBody, TableCell, TableContainer, TableHead, TableRow,
  Paper, Chip, IconButton, Tooltip, TableSortLabel, Box,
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

type SortField = 'title' | 'assessmentType' | 'status' | 'author' | 'created' | 'lastUpdated';
type SortDirection = 'asc' | 'desc';

interface AssessmentTableViewProps {
  assessments: Assessment[];
  canEdit: boolean;
  allowEditCompleted?: boolean;
  onView: (id: string) => void;
}

const columns: { id: SortField; label: string }[] = [
  { id: 'title', label: 'Name' },
  { id: 'assessmentType', label: 'Type' },
  { id: 'status', label: 'Status' },
  { id: 'author', label: 'Creator' },
  { id: 'created', label: 'Created' },
  { id: 'lastUpdated', label: 'Last Modified' },
];

function compareValues(a: Assessment, b: Assessment, field: SortField): number {
  const valA = getFieldValue(a, field);
  const valB = getFieldValue(b, field);
  if (valA < valB) return -1;
  if (valA > valB) return 1;
  return 0;
}

function getFieldValue(assessment: Assessment, field: SortField): string {
  switch (field) {
    case 'title': return (assessment.title || assessment.category || '').toLowerCase();
    case 'assessmentType': return (assessment.assessmentType || assessment.category || '').toLowerCase();
    case 'status': return assessment.status;
    case 'author': return getAuthorName(assessment.author).toLowerCase();
    case 'created': return assessment.created || '';
    case 'lastUpdated': return assessment.lastUpdated || assessment.created || '';
  }
}

export default function AssessmentTableView({ assessments, canEdit, allowEditCompleted = false, onView }: AssessmentTableViewProps) {
  const [sortField, setSortField] = useState<SortField>('lastUpdated');
  const [sortDir, setSortDir] = useState<SortDirection>('desc');

  if (assessments.length === 0) return null;

  const handleSort = (field: SortField) => {
    if (sortField === field) {
      setSortDir(prev => prev === 'asc' ? 'desc' : 'asc');
    } else {
      setSortField(field);
      setSortDir('asc');
    }
  };

  const sorted = [...assessments].sort((a, b) => {
    const cmp = compareValues(a, b, sortField);
    return sortDir === 'asc' ? cmp : -cmp;
  });

  return (
    <TableContainer component={Paper} elevation={0} sx={{ border: `1px solid ${tokens.colors.outlineVariant}`, borderRadius: 2, overflowX: 'auto' }}>
      <Table size="small">
        <TableHead>
          <TableRow sx={{ backgroundColor: tokens.colors.surfaceContainerLow }}>
            {columns.map(col => (
              <TableCell key={col.id}>
                <TableSortLabel
                  active={sortField === col.id}
                  direction={sortField === col.id ? sortDir : 'asc'}
                  onClick={() => handleSort(col.id)}
                >
                  <strong>{col.label}</strong>
                </TableSortLabel>
              </TableCell>
            ))}
            <TableCell align="right"><strong>Actions</strong></TableCell>
          </TableRow>
        </TableHead>
        <TableBody>
          {sorted.map(assessment => (
            <TableRow key={assessment.id} hover>
              <TableCell>{assessment.title || assessment.category || 'Assessment'}</TableCell>
              <TableCell>{assessment.assessmentType || assessment.category}</TableCell>
              <TableCell>
                <Chip
                  label={assessment.status}
                  size="small"
                  color={STATUS_COLORS[assessment.status] || 'default'}
                  variant="outlined"
                />
              </TableCell>
              <TableCell>{getAuthorName(assessment.author)}</TableCell>
              <TableCell>{new Date(assessment.created).toLocaleDateString()}</TableCell>
              <TableCell>{new Date(assessment.lastUpdated || assessment.created).toLocaleDateString()}</TableCell>
              <TableCell align="right">
                <Box sx={{ display: 'flex', justifyContent: 'flex-end', gap: 0.5 }}>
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
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </TableContainer>
  );
}
