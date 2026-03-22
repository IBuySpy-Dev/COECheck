import { useState, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Box, Typography, Button, Paper, Table, TableBody, TableCell,
  TableContainer, TableHead, TableRow, Chip, IconButton,
  Dialog, DialogTitle, DialogContent, DialogActions, TextField,
  Alert, Tooltip, Menu, MenuItem, ListItemIcon, ListItemText,
} from '@mui/material';
import ArrowBackIcon from '@mui/icons-material/ArrowBack';
import AddIcon from '@mui/icons-material/Add';
import MoreVertIcon from '@mui/icons-material/MoreVert';
import StarIcon from '@mui/icons-material/Star';
import PublishIcon from '@mui/icons-material/Publish';
import UnpublishedIcon from '@mui/icons-material/Unpublished';
import EditIcon from '@mui/icons-material/Edit';
import EditNoteIcon from '@mui/icons-material/EditNote';
import DeleteOutlineIcon from '@mui/icons-material/DeleteOutline';
import { assessmentTypeApi } from '@/api/types';
import { useRbac } from '@/hooks/useRbac';
import LoadingSpinner from '@/components/common/LoadingSpinner';
import { tokens } from '@/theme/theme';
import type { AssessmentType } from '@/types/assessment';

export default function AssessmentTypes() {
  const navigate = useNavigate();
  const { canManageUsers } = useRbac();
  const [types, setTypes] = useState<AssessmentType[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);
  const [menuAnchor, setMenuAnchor] = useState<{ el: HTMLElement; type: AssessmentType } | null>(null);
  const [deleteConfirm, setDeleteConfirm] = useState<AssessmentType | null>(null);
  const [editDialog, setEditDialog] = useState<AssessmentType | null>(null);
  const [createDialog, setCreateDialog] = useState(false);
  const [formData, setFormData] = useState({ title: '', description: '', id: '' });

  const loadTypes = useCallback(async () => {
    setLoading(true);
    try {
      const data = await assessmentTypeApi.getAll();
      setTypes(Array.isArray(data) ? data : []);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load types');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { loadTypes(); }, [loadTypes]);

  const handleSetDefault = async (type: AssessmentType) => {
    try {
      await assessmentTypeApi.setDefault(type.id);
      setSuccessMsg(`${type.title} set as default`);
      loadTypes();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to set default');
    }
    setMenuAnchor(null);
  };

  const handlePublish = async (type: AssessmentType) => {
    try {
      await assessmentTypeApi.publish(type.id);
      setSuccessMsg(`${type.title} published`);
      loadTypes();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to publish');
    }
    setMenuAnchor(null);
  };

  const handleUnpublish = async (type: AssessmentType) => {
    try {
      await assessmentTypeApi.unpublish(type.id);
      setSuccessMsg(`${type.title} unpublished`);
      loadTypes();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to unpublish');
    }
    setMenuAnchor(null);
  };

  const handleDelete = async () => {
    if (!deleteConfirm) return;
    try {
      await assessmentTypeApi.delete(deleteConfirm.id);
      setSuccessMsg(`${deleteConfirm.title} deleted`);
      setDeleteConfirm(null);
      loadTypes();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to delete');
    }
  };

  const handleCreate = async () => {
    if (!formData.title.trim()) {
      setError('Title is required');
      return;
    }
    try {
      const id = formData.id.trim() || formData.title.toLowerCase().replace(/[^a-z0-9]+/g, '-');
      await assessmentTypeApi.create({
        id,
        title: formData.title.trim(),
        description: formData.description.trim(),
        isActive: false,
        isDefault: false,
        sections: [],
      });
      setSuccessMsg(`${formData.title} created`);
      setCreateDialog(false);
      setFormData({ title: '', description: '', id: '' });
      loadTypes();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to create');
    }
  };

  const handleEdit = async () => {
    if (!editDialog || !formData.title.trim()) return;
    try {
      await assessmentTypeApi.update(editDialog.id, {
        title: formData.title.trim(),
        description: formData.description.trim(),
      });
      setSuccessMsg(`${formData.title} updated`);
      setEditDialog(null);
      loadTypes();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to update');
    }
  };

  const openEditDialog = (type: AssessmentType) => {
    setFormData({ title: type.title, description: type.description, id: type.id });
    setEditDialog(type);
    setMenuAnchor(null);
  };

  const isPublished = (type: AssessmentType) => type.isActive;

  if (loading) return <LoadingSpinner message="Loading assessment types..." />;

  return (
    <Box>
      <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 3, flexWrap: 'wrap', gap: 2 }}>
        <Box>
          <Button startIcon={<ArrowBackIcon />} onClick={() => navigate('/admin')} sx={{ mb: 1 }}>
            Back to Admin
          </Button>
          <Typography variant="h4" fontWeight={700}>Assessment Types</Typography>
          <Typography variant="body2" color="text.secondary">
            {types.length} assessment type(s) configured
          </Typography>
        </Box>
        {canManageUsers && (
          <Button
            variant="contained"
            startIcon={<AddIcon />}
            onClick={() => { setFormData({ title: '', description: '', id: '' }); setCreateDialog(true); }}
          >
            New Assessment Type
          </Button>
        )}
      </Box>

      {error && <Alert severity="error" sx={{ mb: 2 }} onClose={() => setError(null)}>{error}</Alert>}
      {successMsg && <Alert severity="success" sx={{ mb: 2 }} onClose={() => setSuccessMsg(null)}>{successMsg}</Alert>}

      <TableContainer component={Paper} elevation={0} sx={{ border: `1px solid ${tokens.colors.outlineVariant}` }}>
        <Table>
          <TableHead>
            <TableRow sx={{ backgroundColor: tokens.colors.surfaceContainerLow }}>
              <TableCell><strong>Title</strong></TableCell>
              <TableCell><strong>Description</strong></TableCell>
              <TableCell><strong>Status</strong></TableCell>
              <TableCell><strong>Sections</strong></TableCell>
              {canManageUsers && <TableCell align="right"><strong>Actions</strong></TableCell>}
            </TableRow>
          </TableHead>
          <TableBody>
            {types.length === 0 ? (
              <TableRow>
                <TableCell colSpan={5} align="center" sx={{ py: 4 }}>
                  <Typography color="text.secondary">No assessment types found.</Typography>
                  {canManageUsers && (
                    <Button startIcon={<AddIcon />} sx={{ mt: 1 }} onClick={() => { setFormData({ title: '', description: '', id: '' }); setCreateDialog(true); }}>
                      Create your first assessment type
                    </Button>
                  )}
                </TableCell>
              </TableRow>
            ) : (
              types.map(type => (
                <TableRow key={type.id} hover>
                  <TableCell>
                    <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                      <Typography fontWeight={500}>{type.title}</Typography>
                      {type.isDefault && (
                        <Tooltip title="Default assessment type">
                          <StarIcon sx={{ fontSize: 16, color: tokens.status.warning }} />
                        </Tooltip>
                      )}
                    </Box>
                  </TableCell>
                  <TableCell>
                    <Typography variant="body2" color="text.secondary" sx={{ maxWidth: 300, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                      {type.description}
                    </Typography>
                  </TableCell>
                  <TableCell>
                    <Chip
                      label={isPublished(type) ? 'Published' : 'Draft'}
                      color={isPublished(type) ? 'success' : 'default'}
                      size="small"
                      variant="outlined"
                    />
                  </TableCell>
                  <TableCell>{type.sections?.length || 0}</TableCell>
                  {canManageUsers && (
                    <TableCell align="right">
                      <IconButton onClick={(e) => setMenuAnchor({ el: e.currentTarget, type })}>
                        <MoreVertIcon />
                      </IconButton>
                    </TableCell>
                  )}
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>
      </TableContainer>

      {/* Actions menu */}
      <Menu
        anchorEl={menuAnchor?.el}
        open={Boolean(menuAnchor)}
        onClose={() => setMenuAnchor(null)}
      >
        <MenuItem onClick={() => menuAnchor && openEditDialog(menuAnchor.type)}>
          <ListItemIcon><EditIcon fontSize="small" /></ListItemIcon>
          <ListItemText>Edit</ListItemText>
        </MenuItem>
        <MenuItem onClick={() => { if (menuAnchor) { navigate(`/admin/assessment-types/${menuAnchor.type.id}/edit`); setMenuAnchor(null); } }}>
          <ListItemIcon><EditNoteIcon fontSize="small" /></ListItemIcon>
          <ListItemText>Edit Schema</ListItemText>
        </MenuItem>
        <MenuItem onClick={() => menuAnchor && handleSetDefault(menuAnchor.type)}>
          <ListItemIcon><StarIcon fontSize="small" /></ListItemIcon>
          <ListItemText>Set as Default</ListItemText>
        </MenuItem>
        {menuAnchor && isPublished(menuAnchor.type) ? (
          <MenuItem onClick={() => menuAnchor && handleUnpublish(menuAnchor.type)}>
            <ListItemIcon><UnpublishedIcon fontSize="small" /></ListItemIcon>
            <ListItemText>Unpublish</ListItemText>
          </MenuItem>
        ) : (
          <MenuItem onClick={() => menuAnchor && handlePublish(menuAnchor.type)}>
            <ListItemIcon><PublishIcon fontSize="small" /></ListItemIcon>
            <ListItemText>Publish</ListItemText>
          </MenuItem>
        )}
        <MenuItem onClick={() => { setDeleteConfirm(menuAnchor?.type || null); setMenuAnchor(null); }}>
          <ListItemIcon><DeleteOutlineIcon fontSize="small" color="error" /></ListItemIcon>
          <ListItemText sx={{ color: 'error.main' }}>Delete</ListItemText>
        </MenuItem>
      </Menu>

      {/* Create dialog */}
      <Dialog open={createDialog} onClose={() => setCreateDialog(false)} maxWidth="sm" fullWidth aria-describedby="create-dialog-desc">
        <DialogTitle>New Assessment Type</DialogTitle>
        <DialogContent>
          <TextField
            autoFocus
            label="Title"
            fullWidth
            required
            value={formData.title}
            onChange={e => setFormData(prev => ({ ...prev, title: e.target.value }))}
            sx={{ mt: 1, mb: 2 }}
          />
          <TextField
            label="ID (optional — auto-generated from title)"
            fullWidth
            value={formData.id}
            onChange={e => setFormData(prev => ({ ...prev, id: e.target.value }))}
            helperText="Unique identifier. Leave blank to generate from title."
            sx={{ mb: 2 }}
          />
          <TextField
            label="Description"
            fullWidth
            multiline
            rows={3}
            value={formData.description}
            onChange={e => setFormData(prev => ({ ...prev, description: e.target.value }))}
          />
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setCreateDialog(false)}>Cancel</Button>
          <Button onClick={handleCreate} variant="contained" disabled={!formData.title.trim()}>Create</Button>
        </DialogActions>
      </Dialog>

      {/* Edit dialog */}
      <Dialog open={Boolean(editDialog)} onClose={() => setEditDialog(null)} maxWidth="sm" fullWidth aria-describedby="edit-dialog-desc">
        <DialogTitle>Edit Assessment Type</DialogTitle>
        <DialogContent>
          <TextField
            autoFocus
            label="Title"
            fullWidth
            required
            value={formData.title}
            onChange={e => setFormData(prev => ({ ...prev, title: e.target.value }))}
            sx={{ mt: 1, mb: 2 }}
          />
          <TextField
            label="Description"
            fullWidth
            multiline
            rows={3}
            value={formData.description}
            onChange={e => setFormData(prev => ({ ...prev, description: e.target.value }))}
          />
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setEditDialog(null)}>Cancel</Button>
          <Button onClick={handleEdit} variant="contained" disabled={!formData.title.trim()}>Save</Button>
        </DialogActions>
      </Dialog>

      {/* Delete confirmation */}
      <Dialog open={Boolean(deleteConfirm)} onClose={() => setDeleteConfirm(null)} aria-describedby="delete-dialog-desc">
        <DialogTitle>Delete Assessment Type</DialogTitle>
        <DialogContent>
          <Typography id="delete-dialog-desc">
            Are you sure you want to delete <strong>{deleteConfirm?.title}</strong>? This action cannot be undone.
          </Typography>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setDeleteConfirm(null)}>Cancel</Button>
          <Button onClick={handleDelete} color="error" variant="contained">Delete</Button>
        </DialogActions>
      </Dialog>
    </Box>
  );
}
