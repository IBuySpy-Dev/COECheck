import { useState, useMemo } from 'react';
import {
  Box, Typography, Paper, Button, Chip, Collapse,
  List, ListItem, ListItemText, ListItemSecondaryAction,
  IconButton, Tooltip, Dialog, DialogTitle, DialogContent,
  DialogActions, Divider, Alert, Select, MenuItem, FormControl,
  InputLabel, Stack,
} from '@mui/material';
import ExpandMoreIcon from '@mui/icons-material/ExpandMore';
import ExpandLessIcon from '@mui/icons-material/ExpandLess';
import HistoryIcon from '@mui/icons-material/History';
import VisibilityIcon from '@mui/icons-material/Visibility';
import RestoreIcon from '@mui/icons-material/Restore';
import CompareArrowsIcon from '@mui/icons-material/CompareArrows';
import AddCircleOutlineIcon from '@mui/icons-material/AddCircleOutline';
import RemoveCircleOutlineIcon from '@mui/icons-material/RemoveCircleOutline';
import EditIcon from '@mui/icons-material/Edit';
import { tokens } from '@/theme/theme';
import type { VersionHistoryEntry } from './types';

interface VersionHistoryProps {
  versions: VersionHistoryEntry[];
  currentVersion: number;
  publishedVersion: number;
  onViewVersion: (version: number) => void;
  onRollback: (version: number) => void;
  onCompareVersions?: (v1: number, v2: number) => Promise<[VersionHistoryEntry, VersionHistoryEntry]>;
  loading?: boolean;
}

interface DiffResult {
  metadata: { field: string; from: string; to: string }[];
  sectionsAdded: string[];
  sectionsRemoved: string[];
  questionsAdded: { section: string; question: string }[];
  questionsRemoved: { section: string; question: string }[];
}

function formatDate(iso: string): string {
  try {
    return new Date(iso).toLocaleDateString(undefined, {
      year: 'numeric', month: 'short', day: 'numeric',
      hour: '2-digit', minute: '2-digit',
    });
  } catch {
    return iso;
  }
}

function computeDiff(older: VersionHistoryEntry, newer: VersionHistoryEntry): DiffResult {
  const result: DiffResult = {
    metadata: [],
    sectionsAdded: [],
    sectionsRemoved: [],
    questionsAdded: [],
    questionsRemoved: [],
  };

  const oldSnap = older.snapshot;
  const newSnap = newer.snapshot;
  if (!oldSnap || !newSnap) return result;

  if (oldSnap.title !== newSnap.title) {
    result.metadata.push({ field: 'Title', from: oldSnap.title, to: newSnap.title });
  }
  if (oldSnap.description !== newSnap.description) {
    result.metadata.push({ field: 'Description', from: oldSnap.description || '(empty)', to: newSnap.description || '(empty)' });
  }
  if (oldSnap.icon !== newSnap.icon) {
    result.metadata.push({ field: 'Icon', from: oldSnap.icon || '(none)', to: newSnap.icon || '(none)' });
  }

  // Compare sections by title (using a key-based approach)
  const oldSectionKeys = new Set((oldSnap.sections || []).map(s => ('key' in s ? (s as Record<string, unknown>).key : s.title) as string));
  const newSectionKeys = new Set((newSnap.sections || []).map(s => ('key' in s ? (s as Record<string, unknown>).key : s.title) as string));

  for (const key of newSectionKeys) {
    if (!oldSectionKeys.has(key)) {
      const sec = (newSnap.sections || []).find(s => (('key' in s ? (s as Record<string, unknown>).key : s.title) as string) === key);
      result.sectionsAdded.push(sec?.title || key);
    }
  }
  for (const key of oldSectionKeys) {
    if (!newSectionKeys.has(key)) {
      const sec = (oldSnap.sections || []).find(s => (('key' in s ? (s as Record<string, unknown>).key : s.title) as string) === key);
      result.sectionsRemoved.push(sec?.title || key);
    }
  }

  // Compare questions via schema values
  const oldSchema = oldSnap.schema as Record<string, unknown> | undefined;
  const newSchema = newSnap.schema as Record<string, unknown> | undefined;
  const oldValues = (oldSchema?.values || {}) as Record<string, Record<string, unknown>>;
  const newValues = (newSchema?.values || {}) as Record<string, Record<string, unknown>>;
  const oldQKeys = new Set(Object.keys(oldValues));
  const newQKeys = new Set(Object.keys(newValues));

  for (const qk of newQKeys) {
    if (!oldQKeys.has(qk)) {
      const name = (newValues[qk]?.name as string) || qk;
      const sectionKey = qk.split('_').slice(0, -1).join('_');
      result.questionsAdded.push({ section: sectionKey, question: name });
    }
  }
  for (const qk of oldQKeys) {
    if (!newQKeys.has(qk)) {
      const name = (oldValues[qk]?.name as string) || qk;
      const sectionKey = qk.split('_').slice(0, -1).join('_');
      result.questionsRemoved.push({ section: sectionKey, question: name });
    }
  }

  return result;
}

function hasVersionSnapshot(entry: VersionHistoryEntry): boolean {
  return !!(entry.snapshot || entry.hasSnapshot);
}

export default function VersionHistory({
  versions,
  currentVersion,
  publishedVersion,
  onViewVersion,
  onRollback,
  onCompareVersions,
  loading,
}: VersionHistoryProps) {
  const [expanded, setExpanded] = useState(false);
  const [rollbackTarget, setRollbackTarget] = useState<number | null>(null);
  const [compareDialog, setCompareDialog] = useState(false);
  const [compareFrom, setCompareFrom] = useState<number | ''>('');
  const [compareTo, setCompareTo] = useState<number | ''>('');
  const [diffResult, setDiffResult] = useState<DiffResult | null>(null);
  const [comparing, setComparing] = useState(false);

  const sorted = useMemo(() => [...versions].sort((a, b) => b.version - a.version), [versions]);

  const handleConfirmRollback = () => {
    if (rollbackTarget !== null) {
      onRollback(rollbackTarget);
      setRollbackTarget(null);
    }
  };

  const handleCompare = async () => {
    if (compareFrom === '' || compareTo === '' || !onCompareVersions) return;
    setComparing(true);
    setDiffResult(null);
    try {
      const [older, newer] = await onCompareVersions(
        Math.min(compareFrom, compareTo),
        Math.max(compareFrom, compareTo),
      );
      setDiffResult(computeDiff(older, newer));
    } catch {
      setDiffResult({ metadata: [], sectionsAdded: [], sectionsRemoved: [], questionsAdded: [], questionsRemoved: [] });
    } finally {
      setComparing(false);
    }
  };

  const hasDiffChanges = diffResult && (
    diffResult.metadata.length > 0 ||
    diffResult.sectionsAdded.length > 0 ||
    diffResult.sectionsRemoved.length > 0 ||
    diffResult.questionsAdded.length > 0 ||
    diffResult.questionsRemoved.length > 0
  );

  return (
    <>
      <Paper
        elevation={0}
        sx={{
          border: `1px solid ${tokens.colors.outlineVariant}`,
          borderRadius: 2,
          overflow: 'hidden',
        }}
      >
        {/* Header toggle */}
        <Box
          sx={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            px: 2,
            py: 1.5,
            cursor: 'pointer',
            backgroundColor: tokens.colors.surfaceContainerLow,
            '&:hover': { backgroundColor: tokens.colors.surfaceContainerHigh },
          }}
          onClick={() => setExpanded(prev => !prev)}
        >
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
            <HistoryIcon fontSize="small" />
            <Typography variant="subtitle2" fontWeight={600}>
              Version History
            </Typography>
            <Chip
              label={`v${currentVersion}`}
              size="small"
              variant="outlined"
              sx={{ height: 20, fontSize: '0.75rem' }}
            />
            {publishedVersion > 0 && (
              <Chip
                label={`Published: v${publishedVersion}`}
                size="small"
                color="success"
                variant="outlined"
                sx={{ height: 20, fontSize: '0.75rem' }}
              />
            )}
          </Box>
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
            {sorted.length >= 2 && onCompareVersions && (
              <Tooltip title="Compare versions">
                <IconButton
                  size="small"
                  onClick={(e) => { e.stopPropagation(); setCompareDialog(true); }}
                  disabled={loading}
                >
                  <CompareArrowsIcon fontSize="small" />
                </IconButton>
              </Tooltip>
            )}
            {expanded ? <ExpandLessIcon /> : <ExpandMoreIcon />}
          </Box>
        </Box>

        {/* Version list */}
        <Collapse in={expanded}>
          <Divider />
          {sorted.length === 0 ? (
            <Box sx={{ p: 3, textAlign: 'center' }}>
              <Typography variant="body2" color="text.secondary">
                No published versions yet. Publish to create version history.
              </Typography>
            </Box>
          ) : (
            <List dense disablePadding>
              {sorted.map((entry, idx) => (
                <ListItem
                  key={entry.version}
                  sx={{
                    borderBottom: idx < sorted.length - 1
                      ? `1px solid ${tokens.colors.outlineVariant}`
                      : 'none',
                    py: 1.5,
                    px: 2,
                  }}
                >
                  <ListItemText
                    primary={
                      <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                        <Typography variant="body2" fontWeight={600}>
                          v{entry.version}
                        </Typography>
                        {entry.version === publishedVersion && (
                          <Chip
                            label="Current"
                            size="small"
                            color="success"
                            sx={{ height: 18, fontSize: '0.7rem' }}
                          />
                        )}
                      </Box>
                    }
                    secondary={
                      <Box component="span">
                        <Typography variant="caption" component="span" color="text.secondary">
                          {formatDate(entry.publishedAt)} by {entry.publishedBy}
                        </Typography>
                        {entry.changeNotes && (
                          <Typography variant="caption" component="span" display="block" sx={{ mt: 0.25, fontStyle: 'italic' }}>
                            {entry.changeNotes}
                          </Typography>
                        )}
                      </Box>
                    }
                  />
                  <ListItemSecondaryAction>
                    <Box sx={{ display: 'flex', gap: 0.5 }}>
                      {hasVersionSnapshot(entry) && (
                        <Tooltip title="View this version">
                          <IconButton
                            size="small"
                            onClick={() => onViewVersion(entry.version)}
                            disabled={loading}
                          >
                            <VisibilityIcon fontSize="small" />
                          </IconButton>
                        </Tooltip>
                      )}
                      {entry.version !== publishedVersion && hasVersionSnapshot(entry) && (
                        <Tooltip title="Rollback to this version">
                          <IconButton
                            size="small"
                            color="warning"
                            onClick={() => setRollbackTarget(entry.version)}
                            disabled={loading}
                          >
                            <RestoreIcon fontSize="small" />
                          </IconButton>
                        </Tooltip>
                      )}
                    </Box>
                  </ListItemSecondaryAction>
                </ListItem>
              ))}
            </List>
          )}
        </Collapse>
      </Paper>

      {/* Rollback confirmation dialog */}
      <Dialog
        open={rollbackTarget !== null}
        onClose={() => setRollbackTarget(null)}
        maxWidth="xs"
        fullWidth
        aria-describedby="rollback-dialog-desc"
      >
        <DialogTitle>Rollback to v{rollbackTarget}?</DialogTitle>
        <DialogContent>
          <Alert severity="warning" sx={{ mt: 1 }} id="rollback-dialog-desc">
            This will create a new draft from version {rollbackTarget}.
            Your current draft changes will be replaced.
          </Alert>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setRollbackTarget(null)}>Cancel</Button>
          <Button
            onClick={handleConfirmRollback}
            variant="contained"
            color="warning"
            disabled={loading}
          >
            Rollback
          </Button>
        </DialogActions>
      </Dialog>

      {/* Version comparison dialog */}
      <Dialog
        open={compareDialog}
        onClose={() => { setCompareDialog(false); setDiffResult(null); }}
        maxWidth="sm"
        fullWidth
      >
        <DialogTitle>Compare Versions</DialogTitle>
        <DialogContent>
          <Stack direction="row" spacing={2} sx={{ mt: 1, mb: 2 }}>
            <FormControl size="small" fullWidth>
              <InputLabel>From version</InputLabel>
              <Select
                value={compareFrom}
                label="From version"
                onChange={(e) => { setCompareFrom(e.target.value as number); setDiffResult(null); }}
              >
                {sorted.map(v => (
                  <MenuItem key={v.version} value={v.version}>v{v.version}</MenuItem>
                ))}
              </Select>
            </FormControl>
            <FormControl size="small" fullWidth>
              <InputLabel>To version</InputLabel>
              <Select
                value={compareTo}
                label="To version"
                onChange={(e) => { setCompareTo(e.target.value as number); setDiffResult(null); }}
              >
                {sorted.map(v => (
                  <MenuItem key={v.version} value={v.version}>v{v.version}</MenuItem>
                ))}
              </Select>
            </FormControl>
            <Button
              variant="contained"
              size="small"
              onClick={handleCompare}
              disabled={compareFrom === '' || compareTo === '' || compareFrom === compareTo || comparing}
              sx={{ minWidth: 100 }}
            >
              {comparing ? 'Comparing…' : 'Compare'}
            </Button>
          </Stack>

          {diffResult && (
            <Box>
              {!hasDiffChanges && (
                <Alert severity="info">No differences found between these versions.</Alert>
              )}
              {diffResult.metadata.length > 0 && (
                <Box sx={{ mb: 2 }}>
                  <Typography variant="subtitle2" sx={{ mb: 1, display: 'flex', alignItems: 'center', gap: 0.5 }}>
                    <EditIcon fontSize="small" /> Metadata Changes
                  </Typography>
                  {diffResult.metadata.map((m, i) => (
                    <Box key={i} sx={{ pl: 2, mb: 0.5 }}>
                      <Typography variant="body2">
                        <strong>{m.field}:</strong>{' '}
                        <Box component="span" sx={{ color: 'error.main', textDecoration: 'line-through' }}>{m.from}</Box>
                        {' → '}
                        <Box component="span" sx={{ color: 'success.main' }}>{m.to}</Box>
                      </Typography>
                    </Box>
                  ))}
                </Box>
              )}
              {diffResult.sectionsAdded.length > 0 && (
                <Box sx={{ mb: 2 }}>
                  <Typography variant="subtitle2" sx={{ mb: 1, display: 'flex', alignItems: 'center', gap: 0.5 }}>
                    <AddCircleOutlineIcon fontSize="small" color="success" /> Sections Added
                  </Typography>
                  {diffResult.sectionsAdded.map((s, i) => (
                    <Typography key={i} variant="body2" sx={{ pl: 2, color: 'success.main' }}>+ {s}</Typography>
                  ))}
                </Box>
              )}
              {diffResult.sectionsRemoved.length > 0 && (
                <Box sx={{ mb: 2 }}>
                  <Typography variant="subtitle2" sx={{ mb: 1, display: 'flex', alignItems: 'center', gap: 0.5 }}>
                    <RemoveCircleOutlineIcon fontSize="small" color="error" /> Sections Removed
                  </Typography>
                  {diffResult.sectionsRemoved.map((s, i) => (
                    <Typography key={i} variant="body2" sx={{ pl: 2, color: 'error.main' }}>− {s}</Typography>
                  ))}
                </Box>
              )}
              {diffResult.questionsAdded.length > 0 && (
                <Box sx={{ mb: 2 }}>
                  <Typography variant="subtitle2" sx={{ mb: 1, display: 'flex', alignItems: 'center', gap: 0.5 }}>
                    <AddCircleOutlineIcon fontSize="small" color="success" /> Questions Added
                  </Typography>
                  {diffResult.questionsAdded.map((q, i) => (
                    <Typography key={i} variant="body2" sx={{ pl: 2, color: 'success.main' }}>+ {q.question}</Typography>
                  ))}
                </Box>
              )}
              {diffResult.questionsRemoved.length > 0 && (
                <Box sx={{ mb: 2 }}>
                  <Typography variant="subtitle2" sx={{ mb: 1, display: 'flex', alignItems: 'center', gap: 0.5 }}>
                    <RemoveCircleOutlineIcon fontSize="small" color="error" /> Questions Removed
                  </Typography>
                  {diffResult.questionsRemoved.map((q, i) => (
                    <Typography key={i} variant="body2" sx={{ pl: 2, color: 'error.main' }}>− {q.question}</Typography>
                  ))}
                </Box>
              )}
            </Box>
          )}
        </DialogContent>
        <DialogActions>
          <Button onClick={() => { setCompareDialog(false); setDiffResult(null); }}>Close</Button>
        </DialogActions>
      </Dialog>
    </>
  );
}
