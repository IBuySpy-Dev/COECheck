import { useState, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Box, Typography, Button, Paper, Table, TableBody, TableCell,
  TableContainer, TableHead, TableRow, Chip, IconButton,
  Dialog, DialogTitle, DialogContent, DialogActions,
  Alert, Tooltip, Menu, MenuItem,
} from '@mui/material';
import ArrowBackIcon from '@mui/icons-material/ArrowBack';
import MoreVertIcon from '@mui/icons-material/MoreVert';
import StarIcon from '@mui/icons-material/Star';
import PublishIcon from '@mui/icons-material/Publish';
import DeleteOutlineIcon from '@mui/icons-material/DeleteOutline';
import { assessmentTypeApi } from '@/api/types';
import LoadingSpinner from '@/components/common/LoadingSpinner';
import { tokens } from '@/theme/theme';
import type { AssessmentType } from '@/types/assessment';

export default function AssessmentTypes() {
  const navigate = useNavigate();
  const [types, setTypes] = useState<AssessmentType[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);
  const [menuAnchor, setMenuAnchor] = useState<{ el: HTMLElement; type: AssessmentType } | null>(null);
  const [deleteConfirm, setDeleteConfirm] = useState<AssessmentType | null>(null);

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
              <TableCell align="right"><strong>Actions</strong></TableCell>
            </TableRow>
          </TableHead>
          <TableBody>
            {types.length === 0 ? (
              <TableRow>
                <TableCell colSpan={5} align="center" sx={{ py: 4 }}>
                  <Typography color="text.secondary">No assessment types found.</Typography>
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
                          <StarIcon sx={{ fontSize: 16, color: '#ed6c02' }} />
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
                      label={type.isActive ? 'Active' : 'Inactive'}
                      color={type.isActive ? 'success' : 'default'}
                      size="small"
                      variant="outlined"
                    />
                  </TableCell>
                  <TableCell>{type.sections?.length || 0}</TableCell>
                  <TableCell align="right">
                    <IconButton onClick={(e) => setMenuAnchor({ el: e.currentTarget, type })}>
                      <MoreVertIcon />
                    </IconButton>
                  </TableCell>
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
        <MenuItem onClick={() => menuAnchor && handleSetDefault(menuAnchor.type)}>
          <StarIcon fontSize="small" sx={{ mr: 1 }} /> Set as Default
        </MenuItem>
        <MenuItem onClick={() => menuAnchor && handlePublish(menuAnchor.type)}>
          <PublishIcon fontSize="small" sx={{ mr: 1 }} /> Publish
        </MenuItem>
        <MenuItem onClick={() => { setDeleteConfirm(menuAnchor?.type || null); setMenuAnchor(null); }}>
          <DeleteOutlineIcon fontSize="small" sx={{ mr: 1 }} color="error" />
          <Typography color="error">Delete</Typography>
        </MenuItem>
      </Menu>

      {/* Delete confirmation */}
      <Dialog open={Boolean(deleteConfirm)} onClose={() => setDeleteConfirm(null)}>
        <DialogTitle>Delete Assessment Type</DialogTitle>
        <DialogContent>
          <Typography>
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
