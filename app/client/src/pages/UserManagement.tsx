import { useState, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Box, Typography, Paper, TextField, InputAdornment,
  Table, TableBody, TableCell, TableContainer, TableHead, TableRow,
  TablePagination, Select, MenuItem, Chip, IconButton,
  Alert, Snackbar, Tooltip, Breadcrumbs, Link,
} from '@mui/material';
import SearchIcon from '@mui/icons-material/Search';
import PeopleIcon from '@mui/icons-material/People';
import ArrowBackIcon from '@mui/icons-material/ArrowBack';
import { adminUsersApi, type ManagedUser } from '@/api/admin-users';
import LoadingSpinner from '@/components/common/LoadingSpinner';
import StatusBadge from '@/components/common/StatusBadge';
import { tokens } from '@/theme/theme';

const VALID_ROLES = ['Assessment.Admin', 'Assessment.Contributor', 'Assessment.Reader'];

function getRoleColor(role: string) {
  switch (role) {
    case 'Assessment.Admin': return 'error';
    case 'Assessment.Contributor': return 'primary';
    default: return 'default';
  }
}

function formatDate(iso: string | null | undefined) {
  if (!iso) return '—';
  return new Date(iso).toLocaleDateString(undefined, {
    year: 'numeric', month: 'short', day: 'numeric',
    hour: '2-digit', minute: '2-digit',
  });
}

export default function UserManagement() {
  const navigate = useNavigate();
  const [users, setUsers] = useState<ManagedUser[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(0);
  const [pageSize, setPageSize] = useState(25);
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [snackbar, setSnackbar] = useState<{ open: boolean; message: string; severity: 'success' | 'error' }>({
    open: false, message: '', severity: 'success',
  });

  const fetchUsers = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const result = await adminUsersApi.getUsers({ page: page + 1, pageSize, search: search || undefined });
      setUsers(result.items);
      setTotal(result.total);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Failed to load users');
    } finally {
      setLoading(false);
    }
  }, [page, pageSize, search]);

  useEffect(() => { fetchUsers(); }, [fetchUsers]);

  const handleRoleChange = async (userId: string, newRole: string) => {
    try {
      await adminUsersApi.updateRole(userId, newRole);
      setSnackbar({ open: true, message: 'Role updated successfully', severity: 'success' });
      fetchUsers();
    } catch {
      setSnackbar({ open: true, message: 'Failed to update role', severity: 'error' });
    }
  };

  const handleStatusToggle = async (user: ManagedUser) => {
    const newStatus = user.status === 'active' ? 'inactive' : 'active';
    try {
      await adminUsersApi.updateStatus(user.id, newStatus);
      setSnackbar({ open: true, message: `User ${newStatus === 'active' ? 'activated' : 'deactivated'}`, severity: 'success' });
      fetchUsers();
    } catch {
      setSnackbar({ open: true, message: 'Failed to update status', severity: 'error' });
    }
  };

  return (
    <Box>
      <Paper
        elevation={0}
        sx={{
          p: { xs: 3, md: 4 }, mb: 3, borderRadius: 3,
          background: `linear-gradient(135deg, ${tokens.colors.primaryContainer} 0%, ${tokens.colors.surface} 100%)`,
        }}
      >
        <Breadcrumbs sx={{ mb: 1 }}>
          <Link component="button" underline="hover" onClick={() => navigate('/admin')} sx={{ display: 'flex', alignItems: 'center', gap: 0.5 }}>
            <ArrowBackIcon fontSize="small" /> Admin
          </Link>
          <Typography color="text.primary">User Management</Typography>
        </Breadcrumbs>
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 2 }}>
          <PeopleIcon sx={{ fontSize: 32, color: tokens.colors.primary }} />
          <Typography variant="h4" fontWeight={700}>User Management</Typography>
          <StatusBadge status="experimental" />
        </Box>
        <Typography variant="body1" color="text.secondary" sx={{ mt: 1 }}>
          Manage user roles and account status. Users are auto-registered on first login.
        </Typography>
      </Paper>

      {error && <Alert severity="error" sx={{ mb: 2 }}>{error}</Alert>}

      <Paper elevation={0} sx={{ border: `1px solid ${tokens.colors.outlineVariant}`, borderRadius: 3 }}>
        <Box sx={{ p: 2 }}>
          <TextField
            size="small"
            placeholder="Search users by name or email..."
            value={search}
            onChange={(e) => { setSearch(e.target.value); setPage(0); }}
            slotProps={{
              input: {
                startAdornment: <InputAdornment position="start"><SearchIcon /></InputAdornment>,
              }
            }}
            sx={{ width: { xs: '100%', sm: 320 } }}
          />
        </Box>

        {loading ? (
          <LoadingSpinner message="Loading users..." />
        ) : (
          <>
            <TableContainer>
              <Table>
                <TableHead>
                  <TableRow>
                    <TableCell><strong>Name</strong></TableCell>
                    <TableCell><strong>Email</strong></TableCell>
                    <TableCell><strong>Role</strong></TableCell>
                    <TableCell><strong>Status</strong></TableCell>
                    <TableCell><strong>Last Login</strong></TableCell>
                  </TableRow>
                </TableHead>
                <TableBody>
                  {users.length === 0 ? (
                    <TableRow>
                      <TableCell colSpan={5} align="center">
                        <Typography color="text.secondary" sx={{ py: 4 }}>No users found</Typography>
                      </TableCell>
                    </TableRow>
                  ) : (
                    users.map(user => (
                      <TableRow key={user.id} hover>
                        <TableCell>{user.displayName}</TableCell>
                        <TableCell>{user.email}</TableCell>
                        <TableCell>
                          <Select
                            size="small"
                            value={user.role}
                            onChange={(e) => handleRoleChange(user.id, e.target.value)}
                            sx={{ minWidth: 180 }}
                          >
                            {VALID_ROLES.map(role => (
                              <MenuItem key={role} value={role}>
                                <Chip label={role.replace('Assessment.', '')} size="small" color={getRoleColor(role)} />
                              </MenuItem>
                            ))}
                          </Select>
                        </TableCell>
                        <TableCell>
                          <Tooltip title={`Click to ${user.status === 'active' ? 'deactivate' : 'activate'}`}>
                            <IconButton size="small" onClick={() => handleStatusToggle(user)}>
                              <Chip
                                label={user.status}
                                size="small"
                                color={user.status === 'active' ? 'success' : 'default'}
                                variant={user.status === 'active' ? 'filled' : 'outlined'}
                              />
                            </IconButton>
                          </Tooltip>
                        </TableCell>
                        <TableCell>{formatDate(user.lastLogin)}</TableCell>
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
              rowsPerPageOptions={[10, 25, 50]}
            />
          </>
        )}
      </Paper>

      <Snackbar
        open={snackbar.open}
        autoHideDuration={4000}
        onClose={() => setSnackbar(s => ({ ...s, open: false }))}
      >
        <Alert severity={snackbar.severity} onClose={() => setSnackbar(s => ({ ...s, open: false }))}>
          {snackbar.message}
        </Alert>
      </Snackbar>
    </Box>
  );
}
