import { useState, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Box, Typography, Paper, Chip, Switch, Alert, Snackbar,
  Table, TableBody, TableCell, TableContainer, TableHead, TableRow,
  Select, MenuItem, Breadcrumbs, Link, FormControl,
} from '@mui/material';
import ArrowBackIcon from '@mui/icons-material/ArrowBack';
import FlagIcon from '@mui/icons-material/Flag';
import { featureFlagApi, type FeatureFlagConfig } from '@/api/feature-flags';
import { useFeatureFlags } from '@/hooks/useFeatureFlags';
import LoadingSpinner from '@/components/common/LoadingSpinner';
import { tokens } from '@/theme/theme';

type FlagStatus = 'ga' | 'preview' | 'experimental' | 'hidden';

function getStatusColor(status: string): 'success' | 'info' | 'warning' | 'default' {
  switch (status) {
    case 'ga': return 'success';
    case 'preview': return 'info';
    case 'experimental': return 'warning';
    case 'hidden': return 'default';
    default: return 'default';
  }
}

function getStatusLabel(status: string): string {
  switch (status) {
    case 'ga': return 'GA';
    case 'preview': return 'Preview';
    case 'experimental': return 'Experimental';
    case 'hidden': return 'Hidden';
    default: return status;
  }
}

function formatTimestamp(iso: string | undefined) {
  if (!iso) return '—';
  return new Date(iso).toLocaleDateString(undefined, {
    year: 'numeric', month: 'short', day: 'numeric',
    hour: '2-digit', minute: '2-digit',
  });
}

export default function FeatureFlags() {
  const navigate = useNavigate();
  const { refresh: refreshGlobalFlags } = useFeatureFlags();

  const [flagConfig, setFlagConfig] = useState<FeatureFlagConfig | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState<string | null>(null);
  const [snackbar, setSnackbar] = useState<{ open: boolean; message: string; severity: 'success' | 'error' }>({
    open: false, message: '', severity: 'success',
  });

  const fetchFlags = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);
      const data = await featureFlagApi.getAdminFlags();
      setFlagConfig(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load feature flags');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchFlags();
  }, [fetchFlags]);

  const handleToggle = async (flagId: string, currentEnabled: boolean) => {
    try {
      setSaving(flagId);
      await featureFlagApi.updateFlag(flagId, { enabled: !currentEnabled });
      setSnackbar({ open: true, message: `Flag "${flagId}" ${!currentEnabled ? 'enabled' : 'disabled'}`, severity: 'success' });
      fetchFlags();
      await refreshGlobalFlags();
    } catch {
      setSnackbar({ open: true, message: 'Failed to update flag', severity: 'error' });
    } finally {
      setSaving(null);
    }
  };

  const handleStatusChange = async (flagId: string, newStatus: FlagStatus) => {
    try {
      setSaving(flagId);
      await featureFlagApi.updateFlag(flagId, { status: newStatus });
      setSnackbar({ open: true, message: `Flag "${flagId}" status changed to ${getStatusLabel(newStatus)}`, severity: 'success' });
      fetchFlags();
      await refreshGlobalFlags();
    } catch {
      setSnackbar({ open: true, message: 'Failed to update flag status', severity: 'error' });
    } finally {
      setSaving(null);
    }
  };

  if (loading) return <LoadingSpinner message="Loading feature flags..." />;

  const flags = flagConfig?.flags || {};
  const flagEntries = Object.entries(flags);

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
          <Typography color="text.primary">Feature Flags</Typography>
        </Breadcrumbs>
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 2 }}>
          <FlagIcon sx={{ fontSize: 32, color: tokens.colors.primary }} />
          <Typography variant="h4" fontWeight={700}>Feature Flags</Typography>
        </Box>
        <Typography variant="body1" color="text.secondary" sx={{ mt: 1 }}>
          Enable or disable features and set their release status. Changes take effect immediately.
        </Typography>
      </Paper>

      {error && <Alert severity="error" sx={{ mb: 2 }}>{error}</Alert>}

      <Paper elevation={0} sx={{ border: `1px solid ${tokens.colors.outlineVariant}`, borderRadius: 3 }}>
        <TableContainer>
          <Table>
            <TableHead>
              <TableRow>
                <TableCell sx={{ fontWeight: 600 }}>Flag ID</TableCell>
                <TableCell sx={{ fontWeight: 600 }}>Label</TableCell>
                <TableCell sx={{ fontWeight: 600 }}>Status</TableCell>
                <TableCell sx={{ fontWeight: 600 }} align="center">Enabled</TableCell>
                <TableCell sx={{ fontWeight: 600 }}>Last Modified</TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {flagEntries.map(([id, flag]) => (
                <TableRow key={id} hover sx={{ '&:last-child td': { borderBottom: 0 } }}>
                  <TableCell>
                    <Typography variant="body2" fontFamily="monospace" fontWeight={600}>
                      {id}
                    </Typography>
                  </TableCell>
                  <TableCell>{flag.label}</TableCell>
                  <TableCell>
                    <FormControl size="small" variant="standard">
                      <Select
                        value={flag.status}
                        onChange={(e) => handleStatusChange(id, e.target.value as FlagStatus)}
                        disabled={saving === id}
                        disableUnderline
                        renderValue={(value) => (
                          <Chip
                            label={getStatusLabel(value as string)}
                            color={getStatusColor(value as string)}
                            size="small"
                            variant="outlined"
                          />
                        )}
                      >
                        <MenuItem value="ga">GA</MenuItem>
                        <MenuItem value="preview">Preview</MenuItem>
                        <MenuItem value="experimental">Experimental</MenuItem>
                        <MenuItem value="hidden">Hidden</MenuItem>
                      </Select>
                    </FormControl>
                  </TableCell>
                  <TableCell align="center">
                    <Switch
                      checked={flag.enabled}
                      onChange={() => handleToggle(id, flag.enabled)}
                      disabled={saving === id}
                      color="primary"
                    />
                  </TableCell>
                  <TableCell>
                    <Typography variant="body2" color="text.secondary">
                      {formatTimestamp(flag.updatedAt)}
                    </Typography>
                  </TableCell>
                </TableRow>
              ))}
              {flagEntries.length === 0 && (
                <TableRow>
                  <TableCell colSpan={5} align="center" sx={{ py: 4 }}>
                    <Typography color="text.secondary">No feature flags configured</Typography>
                  </TableCell>
                </TableRow>
              )}
            </TableBody>
          </Table>
        </TableContainer>
      </Paper>

      <Snackbar
        open={snackbar.open}
        autoHideDuration={4000}
        onClose={() => setSnackbar(prev => ({ ...prev, open: false }))}
        anchorOrigin={{ vertical: 'bottom', horizontal: 'center' }}
      >
        <Alert severity={snackbar.severity} onClose={() => setSnackbar(prev => ({ ...prev, open: false }))}>
          {snackbar.message}
        </Alert>
      </Snackbar>
    </Box>
  );
}
