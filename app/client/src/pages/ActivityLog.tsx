import { useState, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Box, Typography, Paper, TextField, Select, MenuItem,
  InputAdornment, Table, TableBody, TableCell, TableContainer,
  TableHead, TableRow, TablePagination, Chip, Alert,
  Breadcrumbs, Link, FormControl, InputLabel, Stack,
} from '@mui/material';
import SearchIcon from '@mui/icons-material/Search';
import HistoryIcon from '@mui/icons-material/History';
import ArrowBackIcon from '@mui/icons-material/ArrowBack';
import { adminUsersApi, type ActivityRecord } from '@/api/admin-users';
import LoadingSpinner from '@/components/common/LoadingSpinner';
import StatusBadge from '@/components/common/StatusBadge';
import { tokens } from '@/theme/theme';

const ACTION_TYPES = [
  'LOGIN', 'ROLE_CHANGE', 'USER_DEACTIVATE', 'USER_ACTIVATE',
  'USER_REGISTER', 'ASSESSMENT_CREATE', 'ASSESSMENT_UPDATE', 'ASSESSMENT_DELETE',
];

function getActionColor(action: string): 'success' | 'warning' | 'error' | 'info' | 'default' {
  switch (action) {
    case 'LOGIN': return 'info';
    case 'USER_REGISTER': return 'success';
    case 'ROLE_CHANGE': return 'warning';
    case 'USER_DEACTIVATE': return 'error';
    case 'USER_ACTIVATE': return 'success';
    case 'ASSESSMENT_CREATE': return 'success';
    case 'ASSESSMENT_DELETE': return 'error';
    default: return 'default';
  }
}

function formatTimestamp(iso: string) {
  return new Date(iso).toLocaleDateString(undefined, {
    year: 'numeric', month: 'short', day: 'numeric',
    hour: '2-digit', minute: '2-digit', second: '2-digit',
  });
}

function describeActivity(record: ActivityRecord): string {
  const d = record.details || {};
  switch (record.action) {
    case 'USER_REGISTER':
      return `${d.displayName || 'User'} registered`;
    case 'ROLE_CHANGE':
      return `${d.targetUserName || 'User'}: ${d.oldRole?.replace('Assessment.', '') || '?'} → ${d.newRole?.replace('Assessment.', '') || '?'}`;
    case 'USER_DEACTIVATE':
      return `${d.targetUserName || 'User'} deactivated`;
    case 'USER_ACTIVATE':
      return `${d.targetUserName || 'User'} activated`;
    case 'LOGIN':
      return `${d.displayName || 'User'} logged in`;
    default:
      return JSON.stringify(d).slice(0, 100);
  }
}

export default function ActivityLog() {
  const navigate = useNavigate();
  const [activities, setActivities] = useState<ActivityRecord[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(0);
  const [pageSize, setPageSize] = useState(50);
  const [actionFilter, setActionFilter] = useState('');
  const [userFilter, setUserFilter] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchActivity = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const result = await adminUsersApi.getActivity({
        page: page + 1,
        pageSize,
        action: actionFilter || undefined,
        userId: userFilter || undefined,
      });
      setActivities(result.items);
      setTotal(result.total);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Failed to load activity');
    } finally {
      setLoading(false);
    }
  }, [page, pageSize, actionFilter, userFilter]);

  useEffect(() => { fetchActivity(); }, [fetchActivity]);

  return (
    <Box>
      <Paper
        elevation={0}
        sx={{
          p: { xs: 3, md: 4 }, mb: 3, borderRadius: 3,
          background: `linear-gradient(135deg, ${tokens.colors.tertiaryContainer} 0%, ${tokens.colors.surface} 100%)`,
        }}
      >
        <Breadcrumbs sx={{ mb: 1 }}>
          <Link component="button" underline="hover" onClick={() => navigate('/admin')} sx={{ display: 'flex', alignItems: 'center', gap: 0.5 }}>
            <ArrowBackIcon fontSize="small" /> Admin
          </Link>
          <Typography color="text.primary">Activity Log</Typography>
        </Breadcrumbs>
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 2 }}>
          <HistoryIcon sx={{ fontSize: 32, color: tokens.colors.tertiary }} />
          <Typography variant="h4" fontWeight={700}>Activity Log</Typography>
          <StatusBadge status="preview" />
        </Box>
        <Typography variant="body1" color="text.secondary" sx={{ mt: 1 }}>
          Track user activity including logins, role changes, and assessment operations.
        </Typography>
      </Paper>

      {error && <Alert severity="error" sx={{ mb: 2 }}>{error}</Alert>}

      <Paper elevation={0} sx={{ border: `1px solid ${tokens.colors.outlineVariant}`, borderRadius: 3 }}>
        <Box sx={{ p: 2 }}>
          <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2}>
            <TextField
              size="small"
              placeholder="Filter by user ID..."
              value={userFilter}
              onChange={(e) => { setUserFilter(e.target.value); setPage(0); }}
              slotProps={{
                input: {
                  startAdornment: <InputAdornment position="start"><SearchIcon /></InputAdornment>,
                }
              }}
              sx={{ minWidth: 220 }}
            />
            <FormControl size="small" sx={{ minWidth: 180 }}>
              <InputLabel>Action Type</InputLabel>
              <Select
                label="Action Type"
                value={actionFilter}
                onChange={(e) => { setActionFilter(e.target.value); setPage(0); }}
              >
                <MenuItem value="">All Actions</MenuItem>
                {ACTION_TYPES.map(action => (
                  <MenuItem key={action} value={action}>{action.replace(/_/g, ' ')}</MenuItem>
                ))}
              </Select>
            </FormControl>
          </Stack>
        </Box>

        {loading ? (
          <LoadingSpinner message="Loading activity..." />
        ) : (
          <>
            <TableContainer>
              <Table>
                <TableHead>
                  <TableRow>
                    <TableCell><strong>Timestamp</strong></TableCell>
                    <TableCell><strong>Action</strong></TableCell>
                    <TableCell><strong>User ID</strong></TableCell>
                    <TableCell><strong>Details</strong></TableCell>
                  </TableRow>
                </TableHead>
                <TableBody>
                  {activities.length === 0 ? (
                    <TableRow>
                      <TableCell colSpan={4} align="center">
                        <Typography color="text.secondary" sx={{ py: 4 }}>No activity records found</Typography>
                      </TableCell>
                    </TableRow>
                  ) : (
                    activities.map(record => (
                      <TableRow key={record.id} hover>
                        <TableCell sx={{ whiteSpace: 'nowrap' }}>{formatTimestamp(record.timestamp)}</TableCell>
                        <TableCell>
                          <Chip
                            label={record.action.replace(/_/g, ' ')}
                            size="small"
                            color={getActionColor(record.action)}
                          />
                        </TableCell>
                        <TableCell sx={{ fontFamily: 'monospace', fontSize: '0.8rem' }}>
                          {record.userId}
                        </TableCell>
                        <TableCell>{describeActivity(record)}</TableCell>
                      </TableRow>
                    ))
                  )}
                </TableBody>
              </Table>
            </TableContainer>
            <TablePagination
              component="div"
              count={total}
              page={page}
              onPageChange={(_, newPage) => setPage(newPage)}
              rowsPerPage={pageSize}
              onRowsPerPageChange={(e) => { setPageSize(parseInt(e.target.value)); setPage(0); }}
              rowsPerPageOptions={[25, 50, 100]}
            />
          </>
        )}
      </Paper>
    </Box>
  );
}
