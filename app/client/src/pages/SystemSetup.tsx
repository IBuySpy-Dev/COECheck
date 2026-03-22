import { useState, useEffect, useCallback } from 'react';
import {
  Box, Typography, Paper, Grid, Card, CardContent,
  Button, Alert, CircularProgress, Chip, Dialog,
  DialogTitle, DialogContent, DialogContentText, DialogActions,
  Link,
} from '@mui/material';
import StorageIcon from '@mui/icons-material/Storage';
import PlayArrowIcon from '@mui/icons-material/PlayArrow';
import CategoryIcon from '@mui/icons-material/Category';
import ViewQuiltIcon from '@mui/icons-material/ViewQuilt';
import RestoreIcon from '@mui/icons-material/Restore';
import CheckCircleIcon from '@mui/icons-material/CheckCircle';
import MonitorHeartIcon from '@mui/icons-material/MonitorHeart';
import InfoOutlinedIcon from '@mui/icons-material/InfoOutlined';
import { adminApi } from '@/api/admin';
import type { DatabaseStatus, SeedResponse } from '@/api/admin';
import apiClient from '@/api/client';
import { tokens } from '@/theme/theme';

type ConfirmAction = 'seed' | 'seed-types' | 'seed-ui' | 'reset' | null;

interface AppInsightsStatus {
  configured: boolean;
  instrumentationKey: string | null;
}

export default function SystemSetup() {
  const [status, setStatus] = useState<DatabaseStatus | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [seedResult, setSeedResult] = useState<SeedResponse | null>(null);
  const [operating, setOperating] = useState(false);
  const [confirmAction, setConfirmAction] = useState<ConfirmAction>(null);
  const [resetConfirmed, setResetConfirmed] = useState(false);
  const [appInsights, setAppInsights] = useState<AppInsightsStatus | null>(null);
  const [appInsightsLoading, setAppInsightsLoading] = useState(true);

  const fetchStatus = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);
      const data = await adminApi.getDatabaseStatus();
      setStatus(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load database status');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { fetchStatus(); }, [fetchStatus]);

  useEffect(() => {
    apiClient.get<AppInsightsStatus>('admin/app-insights-status')
      .then(r => setAppInsights(r.data))
      .catch(() => setAppInsights(null))
      .finally(() => setAppInsightsLoading(false));
  }, []);

  const runOperation = async (op: () => Promise<SeedResponse>) => {
    try {
      setOperating(true);
      setError(null);
      setSeedResult(null);
      const result = await op();
      setSeedResult(result);
      await fetchStatus();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Operation failed');
    } finally {
      setOperating(false);
      setConfirmAction(null);
      setResetConfirmed(false);
    }
  };

  const handleConfirm = () => {
    switch (confirmAction) {
      case 'seed': return runOperation(() => adminApi.seedAll());
      case 'seed-types': return runOperation(() => adminApi.seedAssessmentTypes());
      case 'seed-ui': return runOperation(() => adminApi.seedUIDefinitions());
      case 'reset': return runOperation(() => adminApi.resetDefaults());
    }
  };

  const confirmMessages: Record<string, { title: string; body: string }> = {
    seed: { title: 'Seed Database', body: 'This will seed all assessment types, schemas, and UI definitions. Existing data will be updated (upsert).' },
    'seed-types': { title: 'Seed Assessment Types', body: 'This will seed assessment type metadata only.' },
    'seed-ui': { title: 'Seed UI Definitions', body: 'This will seed UI definition files only.' },
    reset: { title: 'Reset to Defaults', body: 'This will reset all data to default seed values. This action may overwrite manual changes.' },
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
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 2, mb: 1 }}>
          <StorageIcon sx={{ fontSize: 32, color: tokens.colors.primary }} />
          <Typography variant="h4" fontWeight={700}>System Setup</Typography>
        </Box>
        <Typography variant="body1" color="text.secondary">
          Database status, seed data management, and system configuration.
        </Typography>
      </Paper>

      {error && <Alert severity="error" sx={{ mb: 2 }} onClose={() => setError(null)}>{error}</Alert>}
      {seedResult && (
        <Alert severity="success" sx={{ mb: 2 }} icon={<CheckCircleIcon />} onClose={() => setSeedResult(null)}>
          {seedResult.message} — UI: {seedResult.summary.uiDefinitions}, Schemas: {seedResult.summary.schemas}, Types: {seedResult.summary.assessmentTypes}
        </Alert>
      )}

      {/* Database Status */}
      <Typography variant="h6" fontWeight={600} sx={{ mb: 2 }}>Database Status</Typography>
      {loading ? (
        <Box sx={{ display: 'flex', justifyContent: 'center', py: 4 }}>
          <CircularProgress />
        </Box>
      ) : status ? (
        <Grid container spacing={2} sx={{ mb: 4 }}>
          {Object.entries(status.collections).map(([name, col]) => (
            <Grid size={{ xs: 6, sm: 4, md: 3 }} key={name}>
              <Card elevation={0} sx={{ border: `1px solid ${tokens.colors.outlineVariant}` }}>
                <CardContent sx={{ textAlign: 'center', py: 2 }}>
                  <Typography variant="h4" fontWeight={700} color="primary">
                    {col.count}
                  </Typography>
                  <Typography variant="body2" color="text.secondary" sx={{ textTransform: 'capitalize' }}>
                    {name.replace(/([A-Z])/g, ' $1').trim()}
                  </Typography>
                  {col.error && <Chip label="Error" color="error" size="small" sx={{ mt: 0.5 }} />}
                </CardContent>
              </Card>
            </Grid>
          ))}
          <Grid size={{ xs: 12 }}>
            <Box sx={{ display: 'flex', gap: 1, flexWrap: 'wrap', mt: 1 }}>
              <Chip label={`Mode: ${status.mode}`} color="info" variant="outlined" />
              <Chip label={`${status.discoveredTypes.length} types discovered`} variant="outlined" />
              {status.discoveredTypes.map(t => (
                <Chip key={t} label={t} size="small" />
              ))}
            </Box>
          </Grid>
        </Grid>
      ) : null}

      {/* Seed Actions */}
      <Typography variant="h6" fontWeight={600} sx={{ mb: 2 }}>Seed Operations</Typography>
      <Grid container spacing={2}>
        <Grid size={{ xs: 12, sm: 6, md: 3 }}>
          <Button
            variant="contained" fullWidth startIcon={<PlayArrowIcon />}
            onClick={() => setConfirmAction('seed')}
            disabled={operating}
            sx={{ py: 1.5 }}
          >
            Seed Database
          </Button>
        </Grid>
        <Grid size={{ xs: 12, sm: 6, md: 3 }}>
          <Button
            variant="outlined" fullWidth startIcon={<CategoryIcon />}
            onClick={() => setConfirmAction('seed-types')}
            disabled={operating}
            sx={{ py: 1.5 }}
          >
            Seed Types
          </Button>
        </Grid>
        <Grid size={{ xs: 12, sm: 6, md: 3 }}>
          <Button
            variant="outlined" fullWidth startIcon={<ViewQuiltIcon />}
            onClick={() => setConfirmAction('seed-ui')}
            disabled={operating}
            sx={{ py: 1.5 }}
          >
            Seed UI Definitions
          </Button>
        </Grid>
        <Grid size={{ xs: 12, sm: 6, md: 3 }}>
          <Button
            variant="outlined" color="error" fullWidth startIcon={<RestoreIcon />}
            onClick={() => setConfirmAction('reset')}
            disabled={operating}
            sx={{ py: 1.5 }}
          >
            Reset to Defaults
          </Button>
        </Grid>
      </Grid>

      {operating && (
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 2, mt: 3 }}>
          <CircularProgress size={24} />
          <Typography>Running seed operation...</Typography>
        </Box>
      )}

      {/* Application Insights */}
      <Typography variant="h6" fontWeight={600} sx={{ mt: 4, mb: 2 }}>
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
          <MonitorHeartIcon color="primary" />
          Application Insights
        </Box>
      </Typography>
      <Paper elevation={0} sx={{ p: 3, border: `1px solid ${tokens.colors.outlineVariant}`, borderRadius: 2 }}>
        {appInsightsLoading ? (
          <Box sx={{ display: 'flex', justifyContent: 'center', py: 2 }}>
            <CircularProgress size={24} />
          </Box>
        ) : (
          <>
            <Box sx={{ display: 'flex', alignItems: 'center', gap: 2, mb: 2 }}>
              <Typography variant="body1" fontWeight={600}>Status:</Typography>
              <Chip
                label={appInsights?.configured ? 'Connected' : 'Not Configured'}
                color={appInsights?.configured ? 'success' : 'default'}
                size="small"
              />
              {appInsights?.instrumentationKey && (
                <Chip label="Instrumentation Key: ***configured***" size="small" variant="outlined" />
              )}
            </Box>
            <Typography variant="body2" color="text.secondary" sx={{ mb: 1 }}>
              Reference: <code>APPLICATIONINSIGHTS_CONNECTION_STRING</code> environment variable
            </Typography>
            <Alert severity="info" icon={<InfoOutlinedIcon />} sx={{ mt: 2, mb: 2 }}>
              Application Insights connection is configured via environment variables. Set{' '}
              <strong>APPLICATIONINSIGHTS_CONNECTION_STRING</strong> in your deployment settings.
            </Alert>
            <Link
              href="https://portal.azure.com/#blade/HubsExtension/BrowseResource/resourceType/microsoft.insights%2Fcomponents"
              target="_blank"
              rel="noopener noreferrer"
              variant="body2"
            >
              Open Application Insights in Azure Portal →
            </Link>
          </>
        )}
      </Paper>

      {/* Confirmation Dialog (non-reset actions and first reset confirmation) */}
      <Dialog open={confirmAction !== null && !resetConfirmed} onClose={() => setConfirmAction(null)} aria-describedby="confirm-dialog-desc">
        <DialogTitle>{confirmAction ? confirmMessages[confirmAction]?.title : ''}</DialogTitle>
        <DialogContent>
          <DialogContentText id="confirm-dialog-desc">
            {confirmAction ? confirmMessages[confirmAction]?.body : ''}
          </DialogContentText>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setConfirmAction(null)}>Cancel</Button>
          {confirmAction === 'reset' ? (
            <Button onClick={() => setResetConfirmed(true)} color="error">
              Confirm Reset
            </Button>
          ) : (
            <Button onClick={handleConfirm} variant="contained" disabled={operating}>
              Confirm
            </Button>
          )}
        </DialogActions>
      </Dialog>

      {/* Double confirmation for reset */}
      <Dialog open={confirmAction === 'reset' && resetConfirmed} onClose={() => { setConfirmAction(null); setResetConfirmed(false); }} aria-describedby="reset-confirm-desc">
        <DialogTitle>Are you absolutely sure?</DialogTitle>
        <DialogContent>
          <DialogContentText id="reset-confirm-desc">
            This will reset ALL data to defaults. This cannot be undone. Any manual changes will be overwritten.
          </DialogContentText>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => { setConfirmAction(null); setResetConfirmed(false); }}>Cancel</Button>
          <Button onClick={handleConfirm} color="error" variant="contained" disabled={operating}>
            Yes, Reset Everything
          </Button>
        </DialogActions>
      </Dialog>
    </Box>
  );
}
