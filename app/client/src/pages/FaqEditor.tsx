import { useState, useEffect } from 'react';
import {
  Box, Typography, Paper, Button, TextField, IconButton,
  Dialog, DialogTitle, DialogContent, DialogActions,
  Alert, Snackbar, Tooltip,
} from '@mui/material';
import AddIcon from '@mui/icons-material/Add';
import EditIcon from '@mui/icons-material/Edit';
import DeleteOutlineIcon from '@mui/icons-material/DeleteOutline';
import ArrowUpwardIcon from '@mui/icons-material/ArrowUpward';
import ArrowDownwardIcon from '@mui/icons-material/ArrowDownward';
import QuizIcon from '@mui/icons-material/Quiz';
import { faqApi, type FaqItem } from '@/api/documentation';
import LoadingSpinner from '@/components/common/LoadingSpinner';
import EmptyState from '@/components/common/EmptyState';
import { tokens, pageHeaderGradient } from '@/theme/theme';

export default function FaqEditor() {
  const [faqs, setFaqs] = useState<FaqItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editing, setEditing] = useState<FaqItem | null>(null);
  const [form, setForm] = useState({ q: '', a: '' });
  const [saving, setSaving] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<FaqItem | null>(null);
  const [snackbar, setSnackbar] = useState({ open: false, message: '', severity: 'success' as 'success' | 'error' });

  const loadFaqs = async () => {
    try {
      const data = await faqApi.getAll();
      setFaqs(data.sort((a, b) => a.order - b.order));
    } catch {
      setSnackbar({ open: true, message: 'Failed to load FAQs', severity: 'error' });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { loadFaqs(); }, []);

  const openAdd = () => {
    setEditing(null);
    setForm({ q: '', a: '' });
    setDialogOpen(true);
  };

  const openEdit = (faq: FaqItem) => {
    setEditing(faq);
    setForm({ q: faq.q, a: faq.a });
    setDialogOpen(true);
  };

  const handleSave = async () => {
    if (!form.q.trim() || !form.a.trim()) return;
    setSaving(true);
    try {
      if (editing) {
        await faqApi.update(editing.id, form);
        setSnackbar({ open: true, message: 'FAQ updated', severity: 'success' });
      } else {
        await faqApi.create({ id: '', ...form });
        setSnackbar({ open: true, message: 'FAQ created', severity: 'success' });
      }
      setDialogOpen(false);
      await loadFaqs();
    } catch {
      setSnackbar({ open: true, message: 'Failed to save FAQ', severity: 'error' });
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    try {
      await faqApi.remove(deleteTarget.id);
      setSnackbar({ open: true, message: 'FAQ deleted', severity: 'success' });
      setDeleteTarget(null);
      await loadFaqs();
    } catch {
      setSnackbar({ open: true, message: 'Failed to delete FAQ', severity: 'error' });
    }
  };

  const handleMove = async (index: number, direction: -1 | 1) => {
    const newFaqs = [...faqs];
    const targetIndex = index + direction;
    if (targetIndex < 0 || targetIndex >= newFaqs.length) return;

    const current = newFaqs[index];
    const target = newFaqs[targetIndex];
    if (!current || !target) return;

    // Swap order values
    const tempOrder = current.order;
    current.order = target.order;
    target.order = tempOrder;

    // Swap positions
    newFaqs[index] = target;
    newFaqs[targetIndex] = current;

    setFaqs(newFaqs);
    try {
      await faqApi.reorder(newFaqs);
    } catch {
      setSnackbar({ open: true, message: 'Failed to reorder', severity: 'error' });
      await loadFaqs();
    }
  };

  if (loading) return <LoadingSpinner message="Loading FAQs..." />;

  return (
    <Box>
      <Paper
        elevation={0}
        sx={{ p: { xs: 3, md: 4 }, mb: 3, borderRadius: 3, background: pageHeaderGradient(tokens.colors.tertiaryContainer) }}
      >
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 2, mb: 1 }}>
          <QuizIcon sx={{ fontSize: 32, color: tokens.colors.tertiary }} />
          <Typography variant="h4" fontWeight={700}>FAQ Editor</Typography>
        </Box>
        <Typography variant="body1" color="text.secondary">
          Manage frequently asked questions displayed in the Help Center.
        </Typography>
      </Paper>

      <Box sx={{ display: 'flex', justifyContent: 'flex-end', mb: 2 }}>
        <Button variant="contained" startIcon={<AddIcon />} onClick={openAdd}>
          Add FAQ
        </Button>
      </Box>

      {faqs.length === 0 ? (
        <EmptyState
          icon={QuizIcon}
          title="No FAQs yet"
          description="Add frequently asked questions to help your users."
          actionLabel="Add First FAQ"
          onAction={openAdd}
        />
      ) : (
        faqs.map((faq, i) => (
          <Paper
            key={faq.id}
            elevation={0}
            sx={{ p: 2.5, mb: 1.5, border: `1px solid ${tokens.colors.outlineVariant}`, borderRadius: 2 }}
          >
            <Box sx={{ display: 'flex', alignItems: 'flex-start', gap: 1 }}>
              <Box sx={{ flex: 1 }}>
                <Typography variant="subtitle2" fontWeight={600}>{faq.q}</Typography>
                <Typography variant="body2" color="text.secondary" sx={{ mt: 0.5, whiteSpace: 'pre-wrap' }}>
                  {faq.a}
                </Typography>
              </Box>
              <Box sx={{ display: 'flex', gap: 0.5, flexShrink: 0 }}>
                <Tooltip title="Move up">
                  <span>
                    <IconButton size="small" onClick={() => handleMove(i, -1)} disabled={i === 0} aria-label="Move up">
                      <ArrowUpwardIcon fontSize="small" />
                    </IconButton>
                  </span>
                </Tooltip>
                <Tooltip title="Move down">
                  <span>
                    <IconButton size="small" onClick={() => handleMove(i, 1)} disabled={i === faqs.length - 1} aria-label="Move down">
                      <ArrowDownwardIcon fontSize="small" />
                    </IconButton>
                  </span>
                </Tooltip>
                <Tooltip title="Edit">
                  <IconButton size="small" onClick={() => openEdit(faq)} aria-label="Edit FAQ">
                    <EditIcon fontSize="small" />
                  </IconButton>
                </Tooltip>
                <Tooltip title="Delete">
                  <IconButton size="small" onClick={() => setDeleteTarget(faq)} aria-label="Delete FAQ">
                    <DeleteOutlineIcon fontSize="small" color="error" />
                  </IconButton>
                </Tooltip>
              </Box>
            </Box>
          </Paper>
        ))
      )}

      {/* Add/Edit Dialog */}
      <Dialog open={dialogOpen} onClose={() => setDialogOpen(false)} maxWidth="sm" fullWidth aria-describedby="faq-dialog-desc">
        <DialogTitle>{editing ? 'Edit FAQ' : 'Add FAQ'}</DialogTitle>
        <DialogContent>
          <TextField
            autoFocus
            label="Question"
            fullWidth
            required
            value={form.q}
            onChange={e => setForm(prev => ({ ...prev, q: e.target.value }))}
            sx={{ mt: 1, mb: 2 }}
          />
          <TextField
            label="Answer"
            fullWidth
            required
            multiline
            rows={4}
            value={form.a}
            onChange={e => setForm(prev => ({ ...prev, a: e.target.value }))}
          />
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setDialogOpen(false)}>Cancel</Button>
          <Button onClick={handleSave} variant="contained" disabled={saving || !form.q.trim() || !form.a.trim()}>
            {saving ? 'Saving...' : editing ? 'Save' : 'Add'}
          </Button>
        </DialogActions>
      </Dialog>

      {/* Delete Confirmation */}
      <Dialog open={!!deleteTarget} onClose={() => setDeleteTarget(null)} aria-describedby="faq-delete-desc">
        <DialogTitle>Delete FAQ</DialogTitle>
        <DialogContent>
          <Typography id="faq-delete-desc">
            Are you sure you want to delete "{deleteTarget?.q}"?
          </Typography>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setDeleteTarget(null)}>Cancel</Button>
          <Button onClick={handleDelete} color="error" variant="contained">Delete</Button>
        </DialogActions>
      </Dialog>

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
