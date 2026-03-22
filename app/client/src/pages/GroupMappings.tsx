import { useState, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Box, Typography, Paper, Button, Alert, Snackbar, Breadcrumbs, Link,
  Table, TableBody, TableCell, TableContainer, TableHead, TableRow,
  Dialog, DialogTitle, DialogContent, DialogActions,
  TextField, Select, MenuItem, FormControl, InputLabel,
  Switch, FormControlLabel, RadioGroup, Radio, FormLabel,
  IconButton, Tooltip,
} from '@mui/material';
import ArrowBackIcon from '@mui/icons-material/ArrowBack';
import GroupsIcon from '@mui/icons-material/Groups';
import AddIcon from '@mui/icons-material/Add';
import DeleteIcon from '@mui/icons-material/Delete';
import EditIcon from '@mui/icons-material/Edit';
import InfoOutlinedIcon from '@mui/icons-material/InfoOutlined';
import { groupMappingsApi, type GroupRoleMapping, type GroupMappingSettings } from '@/api/group-mappings';
import LoadingSpinner from '@/components/common/LoadingSpinner';
import StatusBadge from '@/components/common/StatusBadge';
import { tokens } from '@/theme/theme';

const VALID_ROLES = ['Assessment.Admin', 'Assessment.Contributor', 'Assessment.Reader'];
const UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

const DEFAULT_SETTINGS: GroupMappingSettings = {
  enabled: true,
  source: 'groups',
  fallbackToDirectRoles: true,
};

const EMPTY_MAPPING: GroupRoleMapping = {
  groupId: '',
  groupName: '',
  role: 'Assessment.Reader',
  description: '',
};

export default function GroupMappings() {
  const navigate = useNavigate();

  const [mappings, setMappings] = useState<GroupRoleMapping[]>([]);
  const [settings, setSettings] = useState<GroupMappingSettings>(DEFAULT_SETTINGS);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [snackbar, setSnackbar] = useState<{ open: boolean; message: string; severity: 'success' | 'error' }>({
    open: false, message: '', severity: 'success',
  });

  // Dialog state
  const [dialogOpen, setDialogOpen] = useState(false);
  const [dialogMode, setDialogMode] = useState<'add' | 'edit'>('add');
  const [dialogMapping, setDialogMapping] = useState<GroupRoleMapping>(EMPTY_MAPPING);
  const [dialogErrors, setDialogErrors] = useState<Record<string, string>>({});
  const [saving, setSaving] = useState(false);

  // Delete confirmation
  const [deleteTarget, setDeleteTarget] = useState<GroupRoleMapping | null>(null);

  const fetchData = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);
      const data = await groupMappingsApi.getAll();
      setMappings(data.mappings || []);
      setSettings(data.settings || DEFAULT_SETTINGS);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load group mappings');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { fetchData(); }, [fetchData]);

  const handleSettingsChange = async (updated: GroupMappingSettings) => {
    try {
      setSettings(updated);
      await groupMappingsApi.updateSettings(updated);
      setSnackbar({ open: true, message: 'Settings updated', severity: 'success' });
    } catch {
      setSnackbar({ open: true, message: 'Failed to update settings', severity: 'error' });
      fetchData(); // revert on failure
    }
  };

  const openAddDialog = () => {
    setDialogMode('add');
    setDialogMapping({ ...EMPTY_MAPPING });
    setDialogErrors({});
    setDialogOpen(true);
  };

  const openEditDialog = (mapping: GroupRoleMapping) => {
    setDialogMode('edit');
    setDialogMapping({ ...mapping });
    setDialogErrors({});
    setDialogOpen(true);
  };

  const validateMapping = (): boolean => {
    const errors: Record<string, string> = {};
    if (!dialogMapping.groupId.trim()) {
      errors.groupId = 'Group ID is required';
    } else if (!UUID_REGEX.test(dialogMapping.groupId.trim())) {
      errors.groupId = 'Must be a valid UUID format';
    }
    if (!dialogMapping.groupName.trim()) {
      errors.groupName = 'Group name is required';
    }
    if (!dialogMapping.role) {
      errors.role = 'Role is required';
    }
    setDialogErrors(errors);
    return Object.keys(errors).length === 0;
  };

  const handleSave = async () => {
    if (!validateMapping()) return;
    try {
      setSaving(true);
      if (dialogMode === 'add') {
        await groupMappingsApi.create(dialogMapping);
        setSnackbar({ open: true, message: 'Mapping added successfully', severity: 'success' });
      } else {
        await groupMappingsApi.update(dialogMapping.groupId, dialogMapping);
        setSnackbar({ open: true, message: 'Mapping updated successfully', severity: 'success' });
      }
      setDialogOpen(false);
      fetchData();
    } catch {
      setSnackbar({ open: true, message: `Failed to ${dialogMode} mapping`, severity: 'error' });
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    try {
      await groupMappingsApi.remove(deleteTarget.groupId);
      setSnackbar({ open: true, message: 'Mapping deleted', severity: 'success' });
      setDeleteTarget(null);
      fetchData();
    } catch {
      setSnackbar({ open: true, message: 'Failed to delete mapping', severity: 'error' });
    }
  };

  const getRoleLabel = (role: string) => role.replace('Assessment.', '');

  if (loading) return <LoadingSpinner message="Loading group mappings..." />;

  return (
    <Box>
      {/* Header */}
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
          <Typography color="text.primary">Group Mappings</Typography>
        </Breadcrumbs>
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 2 }}>
          <GroupsIcon sx={{ fontSize: 32, color: tokens.colors.primary }} />
          <Typography variant="h4" fontWeight={700}>Group-Role Mappings</Typography>
          <StatusBadge status="experimental" />
        </Box>
        <Typography variant="body1" color="text.secondary" sx={{ mt: 1 }}>
          Map Entra ID security groups to application roles. Users inherit roles based on group membership.
        </Typography>
      </Paper>

      {error && <Alert severity="error" sx={{ mb: 2 }}>{error}</Alert>}

      {/* Settings */}
      <Paper elevation={0} sx={{ border: `1px solid ${tokens.colors.outlineVariant}`, borderRadius: 3, p: 3, mb: 3 }}>
        <Typography variant="h6" fontWeight={600} sx={{ mb: 2 }}>Settings</Typography>
        <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
          <FormControl component="fieldset">
            <FormLabel component="legend">Role Source</FormLabel>
            <RadioGroup
              row
              value={settings.source}
              onChange={(e) => handleSettingsChange({ ...settings, source: e.target.value as 'groups' | 'direct' })}
            >
              <FormControlLabel value="groups" control={<Radio />} label="Entra Groups" />
              <FormControlLabel value="direct" control={<Radio />} label="Direct App Roles" />
            </RadioGroup>
          </FormControl>
          <FormControlLabel
            control={
              <Switch
                checked={settings.fallbackToDirectRoles}
                onChange={(e) => handleSettingsChange({ ...settings, fallbackToDirectRoles: e.target.checked })}
              />
            }
            label="Fallback to direct roles when no group mapping matches"
          />
        </Box>
      </Paper>

      {/* Mappings Table */}
      <Paper elevation={0} sx={{ border: `1px solid ${tokens.colors.outlineVariant}`, borderRadius: 3 }}>
        <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', p: 2 }}>
          <Typography variant="h6" fontWeight={600}>Mappings</Typography>
          <Button variant="contained" startIcon={<AddIcon />} onClick={openAddDialog} size="small">
            Add Mapping
          </Button>
        </Box>
        <TableContainer>
          <Table>
            <TableHead>
              <TableRow>
                <TableCell sx={{ fontWeight: 600 }}>Group ID</TableCell>
                <TableCell sx={{ fontWeight: 600 }}>Group Name</TableCell>
                <TableCell sx={{ fontWeight: 600 }}>Role</TableCell>
                <TableCell sx={{ fontWeight: 600 }}>Description</TableCell>
                <TableCell sx={{ fontWeight: 600 }} align="right">Actions</TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {mappings.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={5} align="center">
                    <Typography color="text.secondary" sx={{ py: 4 }}>
                      No group mappings configured. Click "Add Mapping" to create one.
                    </Typography>
                  </TableCell>
                </TableRow>
              ) : (
                mappings.map((mapping) => (
                  <TableRow key={mapping.groupId} hover>
                    <TableCell>
                      <Typography variant="body2" fontFamily="monospace" sx={{ maxWidth: 200, overflow: 'hidden', textOverflow: 'ellipsis' }}>
                        {mapping.groupId}
                      </Typography>
                    </TableCell>
                    <TableCell>{mapping.groupName}</TableCell>
                    <TableCell>{getRoleLabel(mapping.role)}</TableCell>
                    <TableCell>
                      <Typography variant="body2" color="text.secondary">
                        {mapping.description || '—'}
                      </Typography>
                    </TableCell>
                    <TableCell align="right">
                      <Tooltip title="Edit mapping">
                        <IconButton size="small" onClick={() => openEditDialog(mapping)} aria-label="Edit mapping">
                          <EditIcon fontSize="small" />
                        </IconButton>
                      </Tooltip>
                      <Tooltip title="Delete mapping">
                        <IconButton size="small" onClick={() => setDeleteTarget(mapping)} color="error" aria-label="Delete mapping">
                          <DeleteIcon fontSize="small" />
                        </IconButton>
                      </Tooltip>
                    </TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
        </TableContainer>
      </Paper>

      {/* Info banner */}
      <Alert severity="info" icon={<InfoOutlinedIcon />} sx={{ mt: 3, borderRadius: 2 }}>
        Roles are derived from Entra ID security group membership.
        Users inherit roles when added to mapped groups in Microsoft Entra admin center.
      </Alert>

      {/* Add/Edit Dialog */}
      <Dialog open={dialogOpen} onClose={() => setDialogOpen(false)} maxWidth="sm" fullWidth aria-describedby="group-dialog-desc">
        <DialogTitle>{dialogMode === 'add' ? 'Add Group Mapping' : 'Edit Group Mapping'}</DialogTitle>
        <DialogContent>
          <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2, mt: 1 }}>
            <TextField
              autoFocus
              label="Group ID"
              value={dialogMapping.groupId}
              onChange={(e) => setDialogMapping(m => ({ ...m, groupId: e.target.value }))}
              error={!!dialogErrors.groupId}
              helperText={dialogErrors.groupId || 'Entra security group Object ID (UUID format)'}
              disabled={dialogMode === 'edit'}
              fullWidth
              required
            />
            <TextField
              label="Group Name"
              value={dialogMapping.groupName}
              onChange={(e) => setDialogMapping(m => ({ ...m, groupName: e.target.value }))}
              error={!!dialogErrors.groupName}
              helperText={dialogErrors.groupName}
              fullWidth
              required
            />
            <FormControl fullWidth required error={!!dialogErrors.role}>
              <InputLabel>Role</InputLabel>
              <Select
                value={dialogMapping.role}
                label="Role"
                onChange={(e) => setDialogMapping(m => ({ ...m, role: e.target.value }))}
              >
                {VALID_ROLES.map(role => (
                  <MenuItem key={role} value={role}>{getRoleLabel(role)}</MenuItem>
                ))}
              </Select>
            </FormControl>
            <TextField
              label="Description"
              value={dialogMapping.description || ''}
              onChange={(e) => setDialogMapping(m => ({ ...m, description: e.target.value }))}
              fullWidth
              multiline
              rows={2}
            />
          </Box>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setDialogOpen(false)}>Cancel</Button>
          <Button onClick={handleSave} variant="contained" disabled={saving}>
            {saving ? 'Saving...' : dialogMode === 'add' ? 'Add' : 'Save'}
          </Button>
        </DialogActions>
      </Dialog>

      {/* Delete Confirmation Dialog */}
      <Dialog open={!!deleteTarget} onClose={() => setDeleteTarget(null)} aria-describedby="delete-group-desc">
        <DialogTitle>Delete Group Mapping</DialogTitle>
        <DialogContent>
          <Typography id="delete-group-desc">
            Are you sure you want to delete the mapping for group "{deleteTarget?.groupName}"?
            Users in this group will no longer receive the {deleteTarget ? getRoleLabel(deleteTarget.role) : ''} role.
          </Typography>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setDeleteTarget(null)}>Cancel</Button>
          <Button onClick={handleDelete} color="error" variant="contained">Delete</Button>
        </DialogActions>
      </Dialog>

      {/* Snackbar */}
      <Snackbar
        open={snackbar.open}
        autoHideDuration={4000}
        onClose={() => setSnackbar(s => ({ ...s, open: false }))}
        anchorOrigin={{ vertical: 'bottom', horizontal: 'center' }}
      >
        <Alert severity={snackbar.severity} onClose={() => setSnackbar(s => ({ ...s, open: false }))}>
          {snackbar.message}
        </Alert>
      </Snackbar>
    </Box>
  );
}
