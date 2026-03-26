import { useState, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Box, Typography, Button, Card, CardContent, CardActions,
  LinearProgress, Chip, Dialog, DialogTitle, DialogContent, DialogActions,
  TextField, MenuItem, Select, FormControl, InputLabel, Snackbar, Alert,
  IconButton, Tooltip, Paper, Breadcrumbs, Link,
} from '@mui/material';
import AddIcon from '@mui/icons-material/Add';
import GroupsIcon from '@mui/icons-material/Groups';
import ArrowBackIcon from '@mui/icons-material/ArrowBack';
import DeleteIcon from '@mui/icons-material/Delete';
import CalendarTodayIcon from '@mui/icons-material/CalendarToday';
import { groupCoordinatorApi, AssessmentGroupSummary } from '@/api/group-coordinator';
import LoadingSpinner from '@/components/common/LoadingSpinner';
import EmptyState from '@/components/common/EmptyState';
import { tokens } from '@/theme/theme';

const ASSESSMENT_TYPES = [
  { key: 'coecheck', label: 'COE Check' },
  { key: 'ghskills', label: 'GitHub Skills' },
  { key: 'appseskills', label: 'App SE Skills' },
  { key: 'dataseskills', label: 'Data SE Skills' },
  { key: 'infraeskills', label: 'Infra SE Skills' },
  { key: 'semanagerskills', label: 'SE Manager Skills' },
  { key: 'azureseskills', label: 'Azure SE Skills' },
  { key: 'devproductivity', label: 'Dev Productivity' },
];

export default function GroupCoordinator() {
  const navigate = useNavigate();
  const [groups, setGroups] = useState<AssessmentGroupSummary[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [formName, setFormName] = useState('');
  const [formDescription, setFormDescription] = useState('');
  const [formTypeKey, setFormTypeKey] = useState('');
  const [formDueDate, setFormDueDate] = useState('');
  const [creating, setCreating] = useState(false);
  const [snackbar, setSnackbar] = useState<{ open: boolean; message: string; severity: 'success' | 'error' }>({
    open: false, message: '', severity: 'success',
  });

  const fetchGroups = useCallback(async (signal?: AbortSignal) => {
    try {
      setLoading(true);
      const data = await groupCoordinatorApi.getGroups();
      if (signal?.aborted) return;
      setGroups(data);
      setError(null);
    } catch (err) {
      if (signal?.aborted) return;
      setError(err instanceof Error ? err.message : 'Failed to load groups');
    } finally {
      if (!signal?.aborted) setLoading(false);
    }
  }, []);

  useEffect(() => {
    const controller = new AbortController();
    fetchGroups(controller.signal);
    return () => controller.abort();
  }, [fetchGroups]);

  const handleCreate = async () => {
    if (!formName.trim() || !formTypeKey) return;
    try {
      setCreating(true);
      await groupCoordinatorApi.createGroup({
        name: formName,
        description: formDescription,
        assessmentTypeKey: formTypeKey,
        dueDate: formDueDate || undefined,
      });
      setDialogOpen(false);
      setFormName('');
      setFormDescription('');
      setFormTypeKey('');
      setFormDueDate('');
      setSnackbar({ open: true, message: 'Group created successfully', severity: 'success' });
      fetchGroups();
    } catch {
      setSnackbar({ open: true, message: 'Failed to create group', severity: 'error' });
    } finally {
      setCreating(false);
    }
  };

  const handleDelete = async (id: string, e: React.MouseEvent) => {
    e.stopPropagation();
    if (!confirm('Delete this group? This action cannot be undone.')) return;
    try {
      await groupCoordinatorApi.deleteGroup(id);
      setSnackbar({ open: true, message: 'Group deleted', severity: 'success' });
      fetchGroups();
    } catch {
      setSnackbar({ open: true, message: 'Failed to delete group', severity: 'error' });
    }
  };

  const getTypeLabel = (key: string) =>
    ASSESSMENT_TYPES.find(t => t.key === key)?.label || key;

  const getDueDateColor = (dueDate: string | null) => {
    if (!dueDate) return 'default';
    const diff = new Date(dueDate).getTime() - Date.now();
    if (diff < 0) return 'error';
    if (diff < 7 * 24 * 60 * 60 * 1000) return 'warning';
    return 'default';
  };

  if (loading) {
    return <LoadingSpinner message="Loading groups…" />;
  }

  return (
    <Box sx={{ maxWidth: 1200, mx: 'auto', p: 3 }}>
      <Breadcrumbs sx={{ mb: 2 }}>
        <Link underline="hover" color="inherit" href="#/" sx={{ display: 'flex', alignItems: 'center', gap: 0.5 }}>
          <ArrowBackIcon fontSize="small" /> Home
        </Link>
        <Typography color="text.primary">Groups</Typography>
      </Breadcrumbs>

      <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 3 }}>
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
          <GroupsIcon color="primary" />
          <Typography variant="h5" fontWeight={600}>Assessment Groups</Typography>
        </Box>
        <Button variant="contained" startIcon={<AddIcon />} onClick={() => setDialogOpen(true)}>
          Create Group
        </Button>
      </Box>

      {error && <Alert severity="error" sx={{ mb: 2 }}>{error}</Alert>}

      {groups.length === 0 && !error ? (
        <EmptyState
          icon={GroupsIcon}
          title="No assessment groups yet"
          description="Create a group to coordinate assessments for your team."
          actionLabel="Create Your First Group"
          onAction={() => setDialogOpen(true)}
        />
      ) : (
        <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', md: '1fr 1fr' }, gap: 2 }}>
          {groups.map(group => (
            <Card
              key={group.id}
              role="button"
              tabIndex={0}
              aria-label={`View group ${group.name}`}
              onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); navigate(`/groups/${group.id}`); } }}
              sx={{
                cursor: 'pointer',
                transition: 'box-shadow 0.2s',
                '&:hover': { boxShadow: tokens.shadows.md },
              }}
              onClick={() => navigate(`/groups/${group.id}`)}
            >
              <CardContent>
                <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', mb: 1 }}>
                  <Typography variant="h6" fontWeight={600} noWrap sx={{ flex: 1, mr: 1 }}>
                    {group.name}
                  </Typography>
                  <Tooltip title="Delete group">
                    <IconButton size="small" onClick={(e) => handleDelete(group.id, e)} aria-label={`Delete group ${group.name}`}>
                      <DeleteIcon fontSize="small" />
                    </IconButton>
                  </Tooltip>
                </Box>

                {group.description && (
                  <Typography variant="body2" color="text.secondary" sx={{ mb: 1.5, display: '-webkit-box', WebkitLineClamp: 2, WebkitBoxOrient: 'vertical', overflow: 'hidden' }}>
                    {group.description}
                  </Typography>
                )}

                <Box sx={{ display: 'flex', gap: 1, mb: 2, flexWrap: 'wrap' }}>
                  <Chip label={getTypeLabel(group.assessmentTypeKey)} size="small" variant="outlined" />
                  <Chip label={`${group.memberCount} members`} size="small" />
                  {group.dueDate && (
                    <Chip
                      icon={<CalendarTodayIcon />}
                      label={new Date(group.dueDate).toLocaleDateString()}
                      size="small"
                      color={getDueDateColor(group.dueDate) as 'default' | 'warning' | 'error'}
                    />
                  )}
                </Box>

                <Box sx={{ mb: 0.5 }}>
                  <Box sx={{ display: 'flex', justifyContent: 'space-between', mb: 0.5 }}>
                    <Typography variant="caption" color="text.secondary">Completion</Typography>
                    <Typography variant="caption" fontWeight={600}>
                      {group.metrics?.completionRate ?? 0}%
                    </Typography>
                  </Box>
                  <LinearProgress
                    variant="determinate"
                    value={group.metrics?.completionRate ?? 0}
                    sx={{ height: 8, borderRadius: 4 }}
                  />
                </Box>

                {group.metrics?.averageScore != null && (
                  <Typography variant="caption" color="text.secondary">
                    Avg score: {group.metrics.averageScore}
                  </Typography>
                )}
              </CardContent>
              <CardActions sx={{ px: 2, pb: 1.5 }}>
                <Typography variant="caption" color="text.secondary" noWrap>
                  {group.metrics?.completedCount ?? 0} completed · {group.metrics?.inProgressCount ?? 0} in progress · {group.metrics?.invitedCount ?? 0} invited
                </Typography>
              </CardActions>
            </Card>
          ))}
        </Box>
      )}

      {/* Create Group Dialog */}
      <Dialog open={dialogOpen} onClose={() => setDialogOpen(false)} maxWidth="sm" fullWidth>
        <DialogTitle>Create Assessment Group</DialogTitle>
        <DialogContent sx={{ display: 'flex', flexDirection: 'column', gap: 2, pt: '8px !important' }}>
          <TextField
            label="Group Name"
            value={formName}
            onChange={e => setFormName(e.target.value)}
            required
            fullWidth
            autoFocus
          />
          <TextField
            label="Description"
            value={formDescription}
            onChange={e => setFormDescription(e.target.value)}
            multiline
            rows={2}
            fullWidth
          />
          <FormControl fullWidth required>
            <InputLabel>Assessment Type</InputLabel>
            <Select
              value={formTypeKey}
              onChange={e => setFormTypeKey(e.target.value)}
              label="Assessment Type"
            >
              {ASSESSMENT_TYPES.map(t => (
                <MenuItem key={t.key} value={t.key}>{t.label}</MenuItem>
              ))}
            </Select>
          </FormControl>
          <TextField
            label="Due Date"
            type="date"
            value={formDueDate}
            onChange={e => setFormDueDate(e.target.value)}
            fullWidth
            slotProps={{ inputLabel: { shrink: true } }}
          />
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setDialogOpen(false)}>Cancel</Button>
          <Button
            variant="contained"
            onClick={handleCreate}
            disabled={creating || !formName.trim() || !formTypeKey}
          >
            {creating ? 'Creating…' : 'Create'}
          </Button>
        </DialogActions>
      </Dialog>

      <Snackbar
        open={snackbar.open}
        autoHideDuration={4000}
        onClose={() => setSnackbar(prev => ({ ...prev, open: false }))}
      >
        <Alert severity={snackbar.severity} onClose={() => setSnackbar(prev => ({ ...prev, open: false }))}>
          {snackbar.message}
        </Alert>
      </Snackbar>
    </Box>
  );
}
