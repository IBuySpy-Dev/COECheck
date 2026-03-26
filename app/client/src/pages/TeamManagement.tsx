import { useState, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Box, Typography, Paper, TextField, Button, IconButton,
  Card, CardContent, CardActions, Chip, Alert, Snackbar,
  Dialog, DialogTitle, DialogContent, DialogActions, DialogContentText,
  Breadcrumbs, Link, List, ListItem, ListItemText, ListItemAvatar,
  Avatar, Divider, Grid, InputAdornment,
} from '@mui/material';
import GroupsIcon from '@mui/icons-material/Groups';
import AddIcon from '@mui/icons-material/Add';
import EditIcon from '@mui/icons-material/Edit';
import DeleteIcon from '@mui/icons-material/Delete';
import PersonAddIcon from '@mui/icons-material/PersonAdd';
import PersonRemoveIcon from '@mui/icons-material/PersonRemove';
import ArrowBackIcon from '@mui/icons-material/ArrowBack';
import SearchIcon from '@mui/icons-material/Search';
import { adminTeamsApi, type Team, type TeamSummary, type TeamMember } from '@/api/admin-teams';
import { adminUsersApi, type ManagedUser } from '@/api/admin-users';
import LoadingSpinner from '@/components/common/LoadingSpinner';
import StatusBadge from '@/components/common/StatusBadge';
import { tokens, pageHeaderGradient } from '@/theme/theme';

function formatDate(iso: string | null | undefined) {
  if (!iso) return '—';
  return new Date(iso).toLocaleDateString(undefined, {
    year: 'numeric', month: 'short', day: 'numeric',
  });
}

export default function TeamManagement() {
  const navigate = useNavigate();

  // List view state
  const [teams, setTeams] = useState<TeamSummary[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Detail view state
  const [selectedTeam, setSelectedTeam] = useState<Team | null>(null);
  const [detailLoading, setDetailLoading] = useState(false);

  // Create/Edit dialog
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editingTeam, setEditingTeam] = useState<Team | null>(null);
  const [teamName, setTeamName] = useState('');
  const [teamDescription, setTeamDescription] = useState('');

  // Delete confirmation
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [teamToDelete, setTeamToDelete] = useState<TeamSummary | null>(null);

  // Add member dialog
  const [addMemberOpen, setAddMemberOpen] = useState(false);
  const [availableUsers, setAvailableUsers] = useState<ManagedUser[]>([]);
  const [userSearch, setUserSearch] = useState('');
  const [usersLoading, setUsersLoading] = useState(false);

  // Snackbar
  const [snackbar, setSnackbar] = useState<{ open: boolean; message: string; severity: 'success' | 'error' }>({
    open: false, message: '', severity: 'success',
  });

  const showSnackbar = (message: string, severity: 'success' | 'error' = 'success') => {
    setSnackbar({ open: true, message, severity });
  };

  // ── Fetch teams ──────────────────────────────────────────────────────

  const fetchTeams = useCallback(async (signal?: AbortSignal) => {
    setLoading(true);
    setError(null);
    try {
      const result = await adminTeamsApi.getTeams();
      if (signal?.aborted) return;
      setTeams(result);
    } catch (err: unknown) {
      if (signal?.aborted) return;
      setError(err instanceof Error ? err.message : 'Failed to load teams');
    } finally {
      if (!signal?.aborted) setLoading(false);
    }
  }, []);

  useEffect(() => {
    const controller = new AbortController();
    fetchTeams(controller.signal);
    return () => controller.abort();
  }, [fetchTeams]);

  // ── Team detail ──────────────────────────────────────────────────────

  const openTeamDetail = async (teamId: string) => {
    setDetailLoading(true);
    try {
      const team = await adminTeamsApi.getTeam(teamId);
      setSelectedTeam(team);
    } catch {
      showSnackbar('Failed to load team details', 'error');
    } finally {
      setDetailLoading(false);
    }
  };

  const refreshTeamDetail = async () => {
    if (!selectedTeam) return;
    try {
      const team = await adminTeamsApi.getTeam(selectedTeam.id);
      setSelectedTeam(team);
    } catch {
      showSnackbar('Failed to refresh team', 'error');
    }
  };

  // ── Create / Edit ────────────────────────────────────────────────────

  const openCreateDialog = () => {
    setEditingTeam(null);
    setTeamName('');
    setTeamDescription('');
    setDialogOpen(true);
  };

  const openEditDialog = (team: Team) => {
    setEditingTeam(team);
    setTeamName(team.name);
    setTeamDescription(team.description);
    setDialogOpen(true);
  };

  const handleSaveTeam = async () => {
    try {
      if (editingTeam) {
        await adminTeamsApi.updateTeam(editingTeam.id, { name: teamName, description: teamDescription });
        showSnackbar('Team updated');
        await refreshTeamDetail();
      } else {
        await adminTeamsApi.createTeam({ name: teamName, description: teamDescription });
        showSnackbar('Team created');
      }
      setDialogOpen(false);
      fetchTeams();
    } catch {
      showSnackbar('Failed to save team', 'error');
    }
  };

  // ── Delete ───────────────────────────────────────────────────────────

  const handleDeleteConfirm = async () => {
    if (!teamToDelete) return;
    try {
      await adminTeamsApi.deleteTeam(teamToDelete.id);
      showSnackbar('Team deleted');
      setDeleteDialogOpen(false);
      setTeamToDelete(null);
      if (selectedTeam?.id === teamToDelete.id) setSelectedTeam(null);
      fetchTeams();
    } catch {
      showSnackbar('Failed to delete team', 'error');
    }
  };

  // ── Add member ───────────────────────────────────────────────────────

  const openAddMemberDialog = async () => {
    setAddMemberOpen(true);
    setUserSearch('');
    setUsersLoading(true);
    try {
      const result = await adminUsersApi.getUsers({ pageSize: 100 });
      const memberIds = new Set((selectedTeam?.members || []).map(m => m.userId));
      setAvailableUsers(result.items.filter(u => !memberIds.has(u.id)));
    } catch {
      showSnackbar('Failed to load users', 'error');
    } finally {
      setUsersLoading(false);
    }
  };

  const handleAddMember = async (userId: string) => {
    if (!selectedTeam) return;
    try {
      await adminTeamsApi.addMember(selectedTeam.id, userId);
      showSnackbar('Member added');
      setAddMemberOpen(false);
      await refreshTeamDetail();
      fetchTeams();
    } catch {
      showSnackbar('Failed to add member', 'error');
    }
  };

  const handleRemoveMember = async (userId: string) => {
    if (!selectedTeam) return;
    try {
      await adminTeamsApi.removeMember(selectedTeam.id, userId);
      showSnackbar('Member removed');
      await refreshTeamDetail();
      fetchTeams();
    } catch {
      showSnackbar('Failed to remove member', 'error');
    }
  };

  // ── Filtered users for add member dialog ─────────────────────────────

  const filteredUsers = availableUsers.filter(u =>
    !userSearch ||
    u.displayName.toLowerCase().includes(userSearch.toLowerCase()) ||
    u.email.toLowerCase().includes(userSearch.toLowerCase())
  );

  // ── Detail view ──────────────────────────────────────────────────────

  if (selectedTeam) {
    return (
      <Box>
        <Paper elevation={0} sx={{ p: { xs: 3, md: 4 }, mb: 3, borderRadius: 3, background: pageHeaderGradient() }}>
          <Breadcrumbs sx={{ mb: 1 }}>
            <Link component="button" underline="hover" onClick={() => navigate('/admin')} sx={{ display: 'flex', alignItems: 'center', gap: 0.5 }}>
              <ArrowBackIcon fontSize="small" /> Admin
            </Link>
            <Link component="button" underline="hover" onClick={() => setSelectedTeam(null)}>
              Teams
            </Link>
            <Typography color="text.primary">{selectedTeam.name}</Typography>
          </Breadcrumbs>
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 2 }}>
            <GroupsIcon sx={{ fontSize: 32, color: tokens.colors.primary }} />
            <Typography variant="h4" fontWeight={700} noWrap sx={{ maxWidth: 400 }}>{selectedTeam.name}</Typography>
            <IconButton onClick={() => openEditDialog(selectedTeam)} size="small" aria-label="Edit team"><EditIcon /></IconButton>
          </Box>
          {selectedTeam.description && (
            <Typography variant="body1" color="text.secondary" sx={{ mt: 1, display: '-webkit-box', WebkitLineClamp: 3, WebkitBoxOrient: 'vertical', overflow: 'hidden' }}>{selectedTeam.description}</Typography>
          )}
          <Typography variant="caption" color="text.secondary" sx={{ mt: 1, display: 'block' }}>
            Created {formatDate(selectedTeam.createdAt)} · Updated {formatDate(selectedTeam.updatedAt)}
          </Typography>
        </Paper>

        <Paper elevation={0} sx={{ border: `1px solid ${tokens.colors.outlineVariant}`, borderRadius: 3 }}>
          <Box sx={{ p: 2, display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <Typography variant="h6" fontWeight={600}>
              Members ({(selectedTeam.members || []).length})
            </Typography>
            <Button startIcon={<PersonAddIcon />} variant="contained" size="small" onClick={openAddMemberDialog}>
              Add Member
            </Button>
          </Box>
          <Divider />
          <List>
            {(selectedTeam.members || []).length === 0 ? (
              <ListItem>
                <ListItemText primary="No members yet" secondary="Add members to this team to get started." />
              </ListItem>
            ) : (
              (selectedTeam.members || []).map((member: TeamMember) => (
                <ListItem
                  key={member.userId}
                  secondaryAction={
                    <IconButton edge="end" onClick={() => handleRemoveMember(member.userId)} aria-label={`Remove ${member.displayName}`}>
                      <PersonRemoveIcon />
                    </IconButton>
                  }
                >
                  <ListItemAvatar>
                    <Avatar sx={{ bgcolor: tokens.colors.primaryContainer, color: tokens.colors.onPrimaryContainer }}>
                      {(member.displayName || '?').charAt(0).toUpperCase()}
                    </Avatar>
                  </ListItemAvatar>
                  <ListItemText
                    primary={member.displayName}
                    secondary={`${member.email || ''}${member.joinedAt ? ` · Joined ${formatDate(member.joinedAt)}` : ''}`}
                  />
                </ListItem>
              ))
            )}
          </List>
        </Paper>

        {/* Add Member Dialog */}
        <Dialog open={addMemberOpen} onClose={() => setAddMemberOpen(false)} maxWidth="sm" fullWidth>
          <DialogTitle>Add Member</DialogTitle>
          <DialogContent>
            <TextField
              autoFocus
              fullWidth
              size="small"
              placeholder="Search users..."
              aria-label="Search users"
              value={userSearch}
              onChange={(e) => setUserSearch(e.target.value)}
              slotProps={{
                input: {
                  startAdornment: <InputAdornment position="start"><SearchIcon /></InputAdornment>,
                }
              }}
              sx={{ mt: 1, mb: 2 }}
            />
            {usersLoading ? (
              <LoadingSpinner message="Loading users..." />
            ) : filteredUsers.length === 0 ? (
              <Typography color="text.secondary" sx={{ textAlign: 'center', py: 2 }}>No available users found</Typography>
            ) : (
              <List sx={{ maxHeight: 300, overflow: 'auto' }}>
                {filteredUsers.map(user => (
                  <ListItem key={user.id} disablePadding>
                    <Button
                      fullWidth
                      sx={{ justifyContent: 'flex-start', textTransform: 'none', px: 2, py: 1 }}
                      onClick={() => handleAddMember(user.id)}
                    >
                      <Avatar sx={{ mr: 2, width: 32, height: 32, fontSize: '0.875rem', bgcolor: tokens.colors.primaryContainer, color: tokens.colors.onPrimaryContainer }}>
                        {(user.displayName || '?').charAt(0).toUpperCase()}
                      </Avatar>
                      <Box sx={{ textAlign: 'left' }}>
                        <Typography variant="body2" fontWeight={500}>{user.displayName}</Typography>
                        <Typography variant="caption" color="text.secondary">{user.email}</Typography>
                      </Box>
                    </Button>
                  </ListItem>
                ))}
              </List>
            )}
          </DialogContent>
          <DialogActions>
            <Button onClick={() => setAddMemberOpen(false)}>Cancel</Button>
          </DialogActions>
        </Dialog>

        {/* Edit Dialog */}
        <Dialog open={dialogOpen} onClose={() => setDialogOpen(false)} maxWidth="sm" fullWidth>
          <DialogTitle>{editingTeam ? 'Edit Team' : 'Create Team'}</DialogTitle>
          <DialogContent>
            <TextField
              autoFocus
              fullWidth
              label="Team Name"
              value={teamName}
              onChange={(e) => setTeamName(e.target.value)}
              sx={{ mt: 1, mb: 2 }}
            />
            <TextField
              fullWidth
              label="Description"
              value={teamDescription}
              onChange={(e) => setTeamDescription(e.target.value)}
              multiline
              rows={3}
            />
          </DialogContent>
          <DialogActions>
            <Button onClick={() => setDialogOpen(false)}>Cancel</Button>
            <Button variant="contained" onClick={handleSaveTeam} disabled={!teamName.trim()}>Save</Button>
          </DialogActions>
        </Dialog>

        <Snackbar open={snackbar.open} autoHideDuration={4000} onClose={() => setSnackbar(s => ({ ...s, open: false }))}>
          <Alert severity={snackbar.severity} onClose={() => setSnackbar(s => ({ ...s, open: false }))}>{snackbar.message}</Alert>
        </Snackbar>
      </Box>
    );
  }

  // ── List view ────────────────────────────────────────────────────────

  return (
    <Box>
      <Paper elevation={0} sx={{ p: { xs: 3, md: 4 }, mb: 3, borderRadius: 3, background: pageHeaderGradient() }}>
        <Breadcrumbs sx={{ mb: 1 }}>
          <Link component="button" underline="hover" onClick={() => navigate('/admin')} sx={{ display: 'flex', alignItems: 'center', gap: 0.5 }}>
            <ArrowBackIcon fontSize="small" /> Admin
          </Link>
          <Typography color="text.primary">Team Management</Typography>
        </Breadcrumbs>
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 2 }}>
          <GroupsIcon sx={{ fontSize: 32, color: tokens.colors.primary }} />
          <Typography variant="h4" fontWeight={700}>Team Management</Typography>
          <StatusBadge status="experimental" />
        </Box>
        <Typography variant="body1" color="text.secondary" sx={{ mt: 1 }}>
          Create and manage teams. Assign users to teams for collaborative assessments.
        </Typography>
      </Paper>

      {error && <Alert severity="error" sx={{ mb: 2 }}>{error}</Alert>}

      <Box sx={{ mb: 3, display: 'flex', justifyContent: 'flex-end' }}>
        <Button variant="contained" startIcon={<AddIcon />} onClick={openCreateDialog}>
          Create Team
        </Button>
      </Box>

      {loading ? (
        <LoadingSpinner message="Loading teams..." />
      ) : detailLoading ? (
        <LoadingSpinner message="Loading team details..." />
      ) : teams.length === 0 ? (
        <Paper elevation={0} sx={{ p: 4, textAlign: 'center', border: `1px solid ${tokens.colors.outlineVariant}`, borderRadius: 3 }}>
          <GroupsIcon sx={{ fontSize: 48, color: tokens.colors.onSurfaceVariant, mb: 2 }} />
          <Typography variant="h6" color="text.secondary">No teams yet</Typography>
          <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>Create your first team to start organizing users.</Typography>
          <Button variant="contained" startIcon={<AddIcon />} onClick={openCreateDialog}>Create Team</Button>
        </Paper>
      ) : (
        <Grid container spacing={2}>
          {teams.map(team => (
            <Grid size={{ xs: 12, sm: 6, md: 4 }} key={team.id}>
              <Card
                elevation={0}
                role="button"
                tabIndex={0}
                aria-label={`View team ${team.name}`}
                onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); openTeamDetail(team.id); } }}
                sx={{
                  border: `1px solid ${tokens.colors.outlineVariant}`,
                  borderRadius: 3,
                  cursor: 'pointer',
                  transition: 'box-shadow 0.2s',
                  '&:hover': { boxShadow: tokens.shadows.md },
                }}
                onClick={() => openTeamDetail(team.id)}
              >
                <CardContent>
                  <Typography variant="h6" fontWeight={600} noWrap>{team.name}</Typography>
                  <Typography variant="body2" color="text.secondary" sx={{ mb: 1.5, minHeight: 40, display: '-webkit-box', WebkitLineClamp: 2, WebkitBoxOrient: 'vertical', overflow: 'hidden' }}>
                    {team.description || 'No description'}
                  </Typography>
                  <Chip
                    label={`${team.memberCount} member${team.memberCount !== 1 ? 's' : ''}`}
                    size="small"
                    variant="outlined"
                  />
                </CardContent>
                <CardActions sx={{ px: 2, pb: 2 }}>
                  <Typography variant="caption" color="text.secondary">
                    Created {formatDate(team.createdAt)}
                  </Typography>
                  <Box sx={{ ml: 'auto' }}>
                    <IconButton
                      size="small"
                      onClick={(e) => { e.stopPropagation(); setTeamToDelete(team); setDeleteDialogOpen(true); }}
                      aria-label={`Delete team ${team.name}`}
                    >
                      <DeleteIcon fontSize="small" />
                    </IconButton>
                  </Box>
                </CardActions>
              </Card>
            </Grid>
          ))}
        </Grid>
      )}

      {/* Create Dialog */}
      <Dialog open={dialogOpen} onClose={() => setDialogOpen(false)} maxWidth="sm" fullWidth>
        <DialogTitle>Create Team</DialogTitle>
        <DialogContent>
          <TextField
            autoFocus
            fullWidth
            label="Team Name"
            value={teamName}
            onChange={(e) => setTeamName(e.target.value)}
            sx={{ mt: 1, mb: 2 }}
          />
          <TextField
            fullWidth
            label="Description"
            value={teamDescription}
            onChange={(e) => setTeamDescription(e.target.value)}
            multiline
            rows={3}
          />
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setDialogOpen(false)}>Cancel</Button>
          <Button variant="contained" onClick={handleSaveTeam} disabled={!teamName.trim()}>Create</Button>
        </DialogActions>
      </Dialog>

      {/* Delete Confirmation */}
      <Dialog open={deleteDialogOpen} onClose={() => setDeleteDialogOpen(false)}>
        <DialogTitle>Delete Team</DialogTitle>
        <DialogContent>
          <DialogContentText>
            Are you sure you want to delete <strong>{teamToDelete?.name}</strong>? This action cannot be undone.
          </DialogContentText>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setDeleteDialogOpen(false)}>Cancel</Button>
          <Button color="error" variant="contained" onClick={handleDeleteConfirm}>Delete</Button>
        </DialogActions>
      </Dialog>

      <Snackbar open={snackbar.open} autoHideDuration={4000} onClose={() => setSnackbar(s => ({ ...s, open: false }))}>
        <Alert severity={snackbar.severity} onClose={() => setSnackbar(s => ({ ...s, open: false }))}>{snackbar.message}</Alert>
      </Snackbar>
    </Box>
  );
}
