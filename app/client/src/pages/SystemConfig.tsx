import { useState, useEffect, useCallback } from 'react';
import {
  Box, Typography, Paper, Tabs, Tab, TextField, Switch,
  FormControlLabel, Select, MenuItem, Button, Alert,
  CircularProgress, Dialog, DialogTitle, DialogContent,
  DialogContentText, DialogActions, Snackbar, InputLabel,
  FormControl,
} from '@mui/material';
import TuneIcon from '@mui/icons-material/Tune';
import SaveIcon from '@mui/icons-material/Save';
import RestoreIcon from '@mui/icons-material/Restore';
import { adminConfigApi } from '@/api/admin-config';
import type { SystemConfig as SystemConfigType } from '@/api/admin-config';
import LoadingSpinner from '@/components/common/LoadingSpinner';
import { tokens, pageHeaderGradient } from '@/theme/theme';

const DEFAULT_CONFIG: SystemConfigType = {
  display: {
    appName: 'NextRung',
    tagline: 'Maturity Assessment Platform',
    logoUrl: '',
    primaryColor: '#1976d2',
    defaultViewMode: 'card',
  },
  features: {
    enableAIAssistant: false,
    enableGroupAssessments: false,
    enableExport: true,
    enablePrintPreview: true,
    maxAssessmentsPerUser: 0,
  },
  assessment: {
    defaultLevelDisplay: 'descriptive',
    showScoreNumbers: true,
    allowSelfAssessment: true,
    requireApproval: false,
    allowEditCompleted: false,
  },
};

interface ValidationErrors {
  appName?: string;
  maxAssessmentsPerUser?: string;
  primaryColor?: string;
}

function validate(config: SystemConfigType): ValidationErrors {
  const errors: ValidationErrors = {};
  if (!config.display.appName.trim()) {
    errors.appName = 'Application name is required';
  }
  if (config.features.maxAssessmentsPerUser < 0) {
    errors.maxAssessmentsPerUser = 'Must be 0 (unlimited) or a positive number';
  }
  if (config.display.primaryColor && !/^#[0-9A-Fa-f]{6}$/.test(config.display.primaryColor)) {
    errors.primaryColor = 'Must be a valid hex color (e.g. #1976d2)';
  }
  return errors;
}

interface TabPanelProps {
  children: React.ReactNode;
  value: number;
  index: number;
}

function TabPanel({ children, value, index }: TabPanelProps) {
  return (
    <Box
      role="tabpanel"
      hidden={value !== index}
      id={`config-tabpanel-${index}`}
      aria-labelledby={`config-tab-${index}`}
      sx={{ py: 3 }}
    >
      {value === index && children}
    </Box>
  );
}

export default function SystemConfig() {
  const [config, setConfig] = useState<SystemConfigType>(DEFAULT_CONFIG);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [tabIndex, setTabIndex] = useState(0);
  const [snackbar, setSnackbar] = useState<{ open: boolean; message: string; severity: 'success' | 'error' }>({
    open: false, message: '', severity: 'success',
  });
  const [resetDialogOpen, setResetDialogOpen] = useState(false);
  const [validationErrors, setValidationErrors] = useState<ValidationErrors>({});

  const fetchConfig = useCallback(async (signal?: AbortSignal) => {
    try {
      setLoading(true);
      setError(null);
      const data = await adminConfigApi.getConfig();
      if (signal?.aborted) return;
      setConfig(data);
    } catch (err) {
      if (signal?.aborted) return;
      setError(err instanceof Error ? err.message : 'Failed to load configuration');
    } finally {
      if (!signal?.aborted) setLoading(false);
    }
  }, []);

  useEffect(() => {
    const controller = new AbortController();
    fetchConfig(controller.signal);
    return () => controller.abort();
  }, [fetchConfig]);

  const handleSaveSection = async (section: 'display' | 'features' | 'assessment') => {
    const errors = validate(config);
    setValidationErrors(errors);
    if (Object.keys(errors).length > 0) {
      setSnackbar({ open: true, message: 'Please fix validation errors before saving', severity: 'error' });
      return;
    }
    try {
      setSaving(true);
      await adminConfigApi.updateSection(section, config[section] as unknown as Record<string, unknown>);
      setSnackbar({ open: true, message: `${section.charAt(0).toUpperCase() + section.slice(1)} settings saved successfully`, severity: 'success' });
    } catch (err) {
      setSnackbar({ open: true, message: err instanceof Error ? err.message : 'Failed to save settings', severity: 'error' });
    } finally {
      setSaving(false);
    }
  };

  const handleResetDefaults = async () => {
    try {
      setSaving(true);
      setResetDialogOpen(false);
      await adminConfigApi.updateConfig(DEFAULT_CONFIG);
      setConfig(DEFAULT_CONFIG);
      setValidationErrors({});
      setSnackbar({ open: true, message: 'Configuration reset to defaults', severity: 'success' });
    } catch (err) {
      setSnackbar({ open: true, message: err instanceof Error ? err.message : 'Failed to reset defaults', severity: 'error' });
    } finally {
      setSaving(false);
    }
  };

  const updateDisplay = (field: string, value: string) => {
    setConfig(prev => ({ ...prev, display: { ...prev.display, [field]: value } }));
    if (field === 'appName') setValidationErrors(prev => ({ ...prev, appName: undefined }));
    if (field === 'primaryColor') setValidationErrors(prev => ({ ...prev, primaryColor: undefined }));
  };

  const updateFeature = (field: string, value: boolean | number) => {
    setConfig(prev => ({ ...prev, features: { ...prev.features, [field]: value } }));
    if (field === 'maxAssessmentsPerUser') setValidationErrors(prev => ({ ...prev, maxAssessmentsPerUser: undefined }));
  };

  const updateAssessment = (field: string, value: string | boolean) => {
    setConfig(prev => ({ ...prev, assessment: { ...prev.assessment, [field]: value } }));
  };

  if (loading) {
    return <LoadingSpinner message="Loading configuration…" />;
  }

  const sectionNames = ['display', 'features', 'assessment'] as const;
  const currentSection = sectionNames[tabIndex] ?? 'display';

  return (
    <Box>
      <Paper
        elevation={0}
        sx={{
          p: { xs: 3, md: 4 }, mb: 3, borderRadius: 3,
          background: pageHeaderGradient(),
        }}
      >
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 2, mb: 1 }}>
          <TuneIcon sx={{ fontSize: 32, color: tokens.colors.primary }} />
          <Typography variant="h4" fontWeight={700}>System Configuration</Typography>
        </Box>
        <Typography variant="body1" color="text.secondary">
          Manage display settings, feature flags, and assessment configuration.
        </Typography>
      </Paper>

      {error && <Alert severity="error" sx={{ mb: 2 }} onClose={() => setError(null)}>{error}</Alert>}

      <Paper elevation={0} sx={{ border: `1px solid ${tokens.colors.outlineVariant}`, borderRadius: 2 }}>
        <Tabs
          value={tabIndex}
          onChange={(_e, v) => setTabIndex(v)}
          sx={{ borderBottom: `1px solid ${tokens.colors.outlineVariant}`, px: 2 }}
        >
          <Tab label="Display" id="config-tab-0" aria-controls="config-tabpanel-0" />
          <Tab label="Features" id="config-tab-1" aria-controls="config-tabpanel-1" />
          <Tab label="Assessment" id="config-tab-2" aria-controls="config-tabpanel-2" />
        </Tabs>

        {/* Display Tab */}
        <TabPanel value={tabIndex} index={0}>
          <Box sx={{ px: 3, display: 'flex', flexDirection: 'column', gap: 3 }}>
            <TextField
              label="Application Name"
              value={config.display.appName}
              onChange={e => updateDisplay('appName', e.target.value)}
              fullWidth
              required
              error={!!validationErrors.appName}
              helperText={validationErrors.appName}
            />
            <TextField
              label="Tagline"
              value={config.display.tagline}
              onChange={e => updateDisplay('tagline', e.target.value)}
              fullWidth
            />
            <TextField
              label="Logo URL"
              value={config.display.logoUrl}
              onChange={e => updateDisplay('logoUrl', e.target.value)}
              fullWidth
              placeholder="https://example.com/logo.png"
            />
            <Box sx={{ display: 'flex', gap: 2, alignItems: 'flex-start' }}>
              <TextField
                label="Primary Color"
                value={config.display.primaryColor}
                onChange={e => updateDisplay('primaryColor', e.target.value)}
                placeholder="#1976d2"
                error={!!validationErrors.primaryColor}
                helperText={validationErrors.primaryColor || 'Hex color code for the primary theme color'}
                sx={{ width: 250 }}
                slotProps={{
                  input: {
                    startAdornment: (
                      <Box
                        sx={{
                          width: 24,
                          height: 24,
                          borderRadius: 1,
                          mr: 1,
                          flexShrink: 0,
                          border: '1px solid',
                          borderColor: 'divider',
                          backgroundColor: /^#[0-9A-Fa-f]{6}$/.test(config.display.primaryColor)
                            ? config.display.primaryColor
                            : 'transparent',
                        }}
                      />
                    ),
                  },
                }}
              />
            </Box>
            <FormControl sx={{ width: 250 }}>
              <InputLabel id="view-mode-label">Default View Mode</InputLabel>
              <Select
                labelId="view-mode-label"
                label="Default View Mode"
                value={config.display.defaultViewMode}
                onChange={e => updateDisplay('defaultViewMode', e.target.value)}
              >
                <MenuItem value="card">Card</MenuItem>
                <MenuItem value="list">List</MenuItem>
                <MenuItem value="table">Table</MenuItem>
              </Select>
            </FormControl>
          </Box>
        </TabPanel>

        {/* Features Tab */}
        <TabPanel value={tabIndex} index={1}>
          <Box sx={{ px: 3, display: 'flex', flexDirection: 'column', gap: 1 }}>
            <FormControlLabel
              control={<Switch checked={config.features.enableAIAssistant} onChange={e => updateFeature('enableAIAssistant', e.target.checked)} />}
              label="Enable AI Assistant"
            />
            <FormControlLabel
              control={<Switch checked={config.features.enableGroupAssessments} onChange={e => updateFeature('enableGroupAssessments', e.target.checked)} />}
              label="Enable Group Assessments"
            />
            <FormControlLabel
              control={<Switch checked={config.features.enableExport} onChange={e => updateFeature('enableExport', e.target.checked)} />}
              label="Enable Export"
            />
            <FormControlLabel
              control={<Switch checked={config.features.enablePrintPreview} onChange={e => updateFeature('enablePrintPreview', e.target.checked)} />}
              label="Enable Print Preview"
            />
            <TextField
              label="Max Assessments Per User"
              type="number"
              value={config.features.maxAssessmentsPerUser}
              onChange={e => {
                const val = parseInt(e.target.value, 10);
                updateFeature('maxAssessmentsPerUser', isNaN(val) ? 0 : val);
              }}
              error={!!validationErrors.maxAssessmentsPerUser}
              helperText={validationErrors.maxAssessmentsPerUser || '0 = unlimited'}
              sx={{ width: 250, mt: 1 }}
              slotProps={{ htmlInput: { min: 0 } }}
            />
          </Box>
        </TabPanel>

        {/* Assessment Tab */}
        <TabPanel value={tabIndex} index={2}>
          <Box sx={{ px: 3, display: 'flex', flexDirection: 'column', gap: 2 }}>
            <FormControl sx={{ width: 250 }}>
              <InputLabel id="level-display-label">Default Level Display</InputLabel>
              <Select
                labelId="level-display-label"
                label="Default Level Display"
                value={config.assessment.defaultLevelDisplay}
                onChange={e => updateAssessment('defaultLevelDisplay', e.target.value)}
              >
                <MenuItem value="descriptive">Descriptive</MenuItem>
                <MenuItem value="numeric">Numeric</MenuItem>
                <MenuItem value="both">Both</MenuItem>
              </Select>
            </FormControl>
            <FormControlLabel
              control={<Switch checked={config.assessment.showScoreNumbers} onChange={e => updateAssessment('showScoreNumbers', e.target.checked)} />}
              label="Show Score Numbers"
            />
            <FormControlLabel
              control={<Switch checked={config.assessment.allowSelfAssessment} onChange={e => updateAssessment('allowSelfAssessment', e.target.checked)} />}
              label="Allow Self Assessment"
            />
            <FormControlLabel
              control={<Switch checked={config.assessment.requireApproval} onChange={e => updateAssessment('requireApproval', e.target.checked)} />}
              label="Require Approval"
            />
            <FormControlLabel
              control={<Switch checked={config.assessment.allowEditCompleted} onChange={e => updateAssessment('allowEditCompleted', e.target.checked)} />}
              label="Allow Editing Completed Assessments"
            />
            <Typography variant="caption" color="text.secondary" sx={{ ml: 4, mt: -1 }}>
              This is the global default. Individual assessment types can override this setting via the Authoring Toolkit.
            </Typography>
          </Box>
        </TabPanel>

        {/* Action Buttons */}
        <Box sx={{ px: 3, pb: 3, display: 'flex', gap: 2 }}>
          <Button
            variant="contained"
            startIcon={saving ? <CircularProgress size={18} color="inherit" /> : <SaveIcon />}
            onClick={() => handleSaveSection(currentSection)}
            disabled={saving}
          >
            Save {currentSection.charAt(0).toUpperCase() + currentSection.slice(1)}
          </Button>
          <Button
            variant="outlined"
            color="error"
            startIcon={<RestoreIcon />}
            onClick={() => setResetDialogOpen(true)}
            disabled={saving}
          >
            Reset to Defaults
          </Button>
        </Box>
      </Paper>

      {/* Reset Confirmation Dialog */}
      <Dialog open={resetDialogOpen} onClose={() => setResetDialogOpen(false)} aria-describedby="reset-dialog-description">
        <DialogTitle>Reset to Defaults</DialogTitle>
        <DialogContent>
          <DialogContentText id="reset-dialog-description">
            This will reset all configuration sections to their default values. Any custom settings will be lost.
          </DialogContentText>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setResetDialogOpen(false)}>Cancel</Button>
          <Button onClick={handleResetDefaults} color="error" variant="contained" disabled={saving}>
            Reset All Settings
          </Button>
        </DialogActions>
      </Dialog>

      {/* Snackbar for success/error feedback */}
      <Snackbar
        open={snackbar.open}
        autoHideDuration={4000}
        onClose={() => setSnackbar(prev => ({ ...prev, open: false }))}
        anchorOrigin={{ vertical: 'bottom', horizontal: 'center' }}
      >
        <Alert
          severity={snackbar.severity}
          onClose={() => setSnackbar(prev => ({ ...prev, open: false }))}
          variant="filled"
        >
          {snackbar.message}
        </Alert>
      </Snackbar>
    </Box>
  );
}
