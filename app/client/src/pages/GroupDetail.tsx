import { useState, useEffect, useCallback } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import {
  Box, Typography, Button, Paper, Chip, LinearProgress,
  Table, TableBody, TableCell, TableContainer, TableHead, TableRow,
  Dialog, DialogTitle, DialogContent, DialogActions, TextField,
  IconButton, Tooltip, Snackbar, Alert,
  Breadcrumbs, Link, Divider,
} from '@mui/material';
import ArrowBackIcon from '@mui/icons-material/ArrowBack';
import PersonAddIcon from '@mui/icons-material/PersonAdd';
import PersonRemoveIcon from '@mui/icons-material/PersonRemove';
import GroupsIcon from '@mui/icons-material/Groups';
import CalendarTodayIcon from '@mui/icons-material/CalendarToday';
import CheckCircleIcon from '@mui/icons-material/CheckCircle';
import HourglassEmptyIcon from '@mui/icons-material/HourglassEmpty';
import MailOutlineIcon from '@mui/icons-material/MailOutline';
import { groupCoordinatorApi, AssessmentGroup } from '@/api/group-coordinator';
import LoadingSpinner from '@/components/common/LoadingSpinner';
import EmptyState from '@/components/common/EmptyState';
import { tokens } from '@/theme/theme';

const STATUS_CONFIG = {
  completed: { label: 'Completed', color: 'success' as const, icon: <CheckCircleIcon fontSize="small" /> },
  in_progress: { label: 'In Progress', color: 'warning' as const, icon: <HourglassEmptyIcon fontSize="small" /> },
  invited: { label: 'Invited', color: 'default' as const, icon: <MailOutlineIcon fontSize="small" /> },
};

function ScoreBar({ label, value, total, color }: { label: string; value: number; total: number; color: string }) {
  const pct = total > 0 ? (value / total) * 100 : 0;
  return (
    <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mb: 0.75 }}>
      <Typography variant="caption" sx={{ minWidth: 70 }}>{label}</Typography>
      <Box
        role="progressbar"
        aria-valuenow={Math.round(pct)}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-label={`${label}: ${value} of ${total}`}
        sx={{ flex: 1, height: 16, bgcolor: 'grey.100', borderRadius: 2, overflow: 'hidden' }}
      >
        <Box sx={{ width: `${pct}%`, height: '100%', bgcolor: color, borderRadius: 2, transition: 'width 0.4s' }} />
      </Box>
      <Typography variant="caption" fontWeight={600} sx={{ minWidth: 24, textAlign: 'right' }}>{value}</Typography>
    </Box>
  );
}

export default function GroupDetail() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [group, setGroup] = useState<AssessmentGroup | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [inviteOpen, setInviteOpen] = useState(false);
  const [inviteEmails, setInviteEmails] = useState('');
  const [inviting, setInviting] = useState(false);
  const [snackbar, setSnackbar] = useState<{ open: boolean; message: string; severity: 'success' | 'error' }>({
    open: false, message: '', severity: 'success',
  });

  const fetchGroup = useCallback(async (signal?: AbortSignal) => {
    if (!id) return;
    try {
      setLoading(true);
      const data = await groupCoordinatorApi.getGroup(id);
      if (signal?.aborted) return;
      setGroup(data);
      setError(null);
    } catch (err) {
      if (signal?.aborted) return;
      setError(err instanceof Error ? err.message : 'Failed to load group');
    } finally {
      if (!signal?.aborted) setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    const controller = new AbortController();
    fetchGroup(controller.signal);
    return () => controller.abort();
  }, [fetchGroup]);

  const handleInvite = async () => {
    if (!id || !inviteEmails.trim()) return;
    const emails = inviteEmails.split(/[,;\n]+/).map(e => e.trim()).filter(Boolean);
    if (emails.length === 0) return;

    try {
      setInviting(true);
      const result = await groupCoordinatorApi.inviteMembers(id, emails);
      setInviteOpen(false);
      setInviteEmails('');
      setSnackbar({
        open: true,
        message: `Invited ${result.added.length} member(s)${result.skipped.length > 0 ? `, ${result.skipped.length} already in group` : ''}`,
        severity: 'success',
      });
      fetchGroup();
    } catch {
      setSnackbar({ open: true, message: 'Failed to invite members', severity: 'error' });
    } finally {
      setInviting(false);
    }
  };

  const handleRemoveMember = async (userId: string, displayName: string) => {
    if (!id) return;
    if (!confirm(`Remove ${displayName} from this group?`)) return;
    try {
      await groupCoordinatorApi.removeMember(id, userId);
      setSnackbar({ open: true, message: 'Member removed', severity: 'success' });
      fetchGroup();
    } catch {
      setSnackbar({ open: true, message: 'Failed to remove member', severity: 'error' });
    }
  };

  if (loading) {
    return <LoadingSpinner message="Loading group…" />;
  }

  if (error || !group) {
    return (
      <Box sx={{ maxWidth: 1200, mx: 'auto', p: 3 }}>
        <Alert severity="error">{error || 'Group not found'}</Alert>
        <Button sx={{ mt: 2 }} onClick={() => navigate('/groups')}>Back to Groups</Button>
      </Box>
    );
  }

  const { metrics } = group;
  const scoreDist = metrics?.scoreDistribution ?? { low: 0, medium: 0, high: 0, excellent: 0 };
  const totalScored = scoreDist.low + scoreDist.medium + scoreDist.high + scoreDist.excellent;

  return (
    <Box sx={{ maxWidth: 1200, mx: 'auto', p: 3 }}>
      <Breadcrumbs sx={{ mb: 2 }}>
        <Link
          underline="hover"
          color="inherit"
          href="#/groups"
          sx={{ display: 'flex', alignItems: 'center', gap: 0.5 }}
        >
          <ArrowBackIcon fontSize="small" /> Groups
        </Link>
        <Typography color="text.primary" noWrap sx={{ maxWidth: 200 }}>{group.name}</Typography>
      </Breadcrumbs>

      {/* Header */}
      <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', mb: 3 }}>
        <Box>
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mb: 0.5 }}>
            <GroupsIcon color="primary" />
            <Typography variant="h5" fontWeight={600} noWrap sx={{ maxWidth: 500 }}>{group.name}</Typography>
          </Box>
          {group.description && (
            <Typography color="text.secondary" sx={{ mb: 1, display: '-webkit-box', WebkitLineClamp: 3, WebkitBoxOrient: 'vertical', overflow: 'hidden' }}>{group.description}</Typography>
          )}
          <Box sx={{ display: 'flex', gap: 1, flexWrap: 'wrap' }}>
            <Chip label={group.assessmentTypeKey} size="small" variant="outlined" />
            {group.dueDate && (
              <Chip
                icon={<CalendarTodayIcon />}
                label={`Due ${new Date(group.dueDate).toLocaleDateString()}`}
                size="small"
                color={new Date(group.dueDate).getTime() < Date.now() ? 'error' : 'default'}
              />
            )}
          </Box>
        </Box>
        <Button variant="contained" startIcon={<PersonAddIcon />} onClick={() => setInviteOpen(true)}>
          Invite Members
        </Button>
      </Box>

      {/* Metrics Dashboard */}
      <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', md: '1fr 1fr 1fr' }, gap: 2, mb: 3 }}>
        {/* Completion */}
        <Paper sx={{ p: 2.5 }}>
          <Typography variant="subtitle2" color="text.secondary" gutterBottom>Completion</Typography>
          <Box sx={{ display: 'flex', alignItems: 'baseline', gap: 0.5, mb: 1 }}>
            <Typography variant="h3" fontWeight={700}>{metrics?.completionRate ?? 0}%</Typography>
            <Typography variant="body2" color="text.secondary">
              ({metrics?.completedCount ?? 0}/{metrics?.totalMembers ?? 0})
            </Typography>
          </Box>
          <LinearProgress
            variant="determinate"
            value={metrics?.completionRate ?? 0}
            sx={{ height: 10, borderRadius: 5 }}
          />
        </Paper>

        {/* Average Score */}
        <Paper sx={{ p: 2.5 }}>
          <Typography variant="subtitle2" color="text.secondary" gutterBottom>Average Score</Typography>
          <Typography variant="h3" fontWeight={700}>
            {metrics?.averageScore != null ? metrics.averageScore : '—'}
          </Typography>
          <Typography variant="body2" color="text.secondary">
            {metrics?.averageScore != null
              ? `Based on ${metrics.completedCount ?? 0} completed assessment${(metrics.completedCount ?? 0) !== 1 ? 's' : ''}`
              : 'No completed assessments'}
          </Typography>
        </Paper>

        {/* Score Distribution */}
        <Paper sx={{ p: 2.5 }}>
          <Typography variant="subtitle2" color="text.secondary" gutterBottom>Score Distribution</Typography>
          {totalScored > 0 ? (
            <>
              <ScoreBar label="Excellent" value={scoreDist.excellent} total={totalScored} color={tokens.colors.primary} />
              <ScoreBar label="High" value={scoreDist.high} total={totalScored} color="#4caf50" />
              <ScoreBar label="Medium" value={scoreDist.medium} total={totalScored} color="#ff9800" />
              <ScoreBar label="Low" value={scoreDist.low} total={totalScored} color="#f44336" />
            </>
          ) : (
            <Typography variant="body2" color="text.secondary">No scores yet</Typography>
          )}
        </Paper>
      </Box>

      <Divider sx={{ mb: 3 }} />

      {/* Members Table */}
      <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 2 }}>
        <Typography variant="h6" fontWeight={600}>
          Members ({group.members?.length || 0})
        </Typography>
      </Box>

      {(!group.members || group.members.length === 0) ? (
        <EmptyState
          icon={GroupsIcon}
          title="No members yet"
          description="Invite people to get started."
          actionLabel="Invite Members"
          onAction={() => setInviteOpen(true)}
        />
      ) : (
        <TableContainer component={Paper}>
          <Table>
            <TableHead>
              <TableRow>
                <TableCell>Name</TableCell>
                <TableCell>Email</TableCell>
                <TableCell>Status</TableCell>
                <TableCell align="right">Score</TableCell>
                <TableCell>Invited</TableCell>
                <TableCell>Completed</TableCell>
                <TableCell align="right">Actions</TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {group.members.map(member => {
                const statusCfg = STATUS_CONFIG[member.status] || STATUS_CONFIG.invited;
                return (
                  <TableRow key={member.userId}>
                    <TableCell>
                      <Tooltip title={member.displayName ?? ''} placement="top-start">
                        <Typography noWrap sx={{ maxWidth: 180 }}>{member.displayName ?? '—'}</Typography>
                      </Tooltip>
                    </TableCell>
                    <TableCell>
                      <Tooltip title={member.email ?? ''} placement="top-start">
                        <Typography noWrap sx={{ maxWidth: 200 }}>{member.email ?? '—'}</Typography>
                      </Tooltip>
                    </TableCell>
                    <TableCell>
                      <Chip
                        icon={statusCfg.icon}
                        label={statusCfg.label}
                        size="small"
                        color={statusCfg.color}
                        variant="outlined"
                      />
                    </TableCell>
                    <TableCell align="right">
                      {member.score != null ? member.score : '—'}
                    </TableCell>
                    <TableCell>
                      {member.invitedAt ? new Date(member.invitedAt).toLocaleDateString() : '—'}
                    </TableCell>
                    <TableCell>
                      {member.completedAt ? new Date(member.completedAt).toLocaleDateString() : '—'}
                    </TableCell>
                    <TableCell align="right">
                      <Tooltip title="Remove member">
                        <IconButton
                          size="small"
                          onClick={() => handleRemoveMember(member.userId, member.displayName)}
                          aria-label={`Remove ${member.displayName}`}
                        >
                          <PersonRemoveIcon fontSize="small" />
                        </IconButton>
                      </Tooltip>
                    </TableCell>
                  </TableRow>
                );
              })}
            </TableBody>
          </Table>
        </TableContainer>
      )}

      {/* Invite Dialog */}
      <Dialog open={inviteOpen} onClose={() => setInviteOpen(false)} maxWidth="sm" fullWidth>
        <DialogTitle>Invite Members</DialogTitle>
        <DialogContent sx={{ pt: '8px !important' }}>
          <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
            Enter email addresses separated by commas, semicolons, or new lines.
          </Typography>
          <TextField
            label="Email Addresses"
            value={inviteEmails}
            onChange={e => setInviteEmails(e.target.value)}
            multiline
            rows={4}
            fullWidth
            placeholder="alice@example.com, bob@example.com"
            autoFocus
          />
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setInviteOpen(false)}>Cancel</Button>
          <Button
            variant="contained"
            onClick={handleInvite}
            disabled={inviting || !inviteEmails.trim()}
          >
            {inviting ? 'Inviting…' : 'Invite'}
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
