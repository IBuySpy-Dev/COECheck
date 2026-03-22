import { useState } from 'react';
import {
  Box, Typography, Paper, Button, Chip, Collapse,
  List, ListItem, ListItemText, ListItemSecondaryAction,
  IconButton, Tooltip, Dialog, DialogTitle, DialogContent,
  DialogActions, Divider, Alert,
} from '@mui/material';
import ExpandMoreIcon from '@mui/icons-material/ExpandMore';
import ExpandLessIcon from '@mui/icons-material/ExpandLess';
import HistoryIcon from '@mui/icons-material/History';
import VisibilityIcon from '@mui/icons-material/Visibility';
import RestoreIcon from '@mui/icons-material/Restore';
import { tokens } from '@/theme/theme';
import type { VersionHistoryEntry } from './types';

interface VersionHistoryProps {
  versions: VersionHistoryEntry[];
  currentVersion: number;
  publishedVersion: number;
  onViewVersion: (version: number) => void;
  onRollback: (version: number) => void;
  loading?: boolean;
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

export default function VersionHistory({
  versions,
  currentVersion,
  publishedVersion,
  onViewVersion,
  onRollback,
  loading,
}: VersionHistoryProps) {
  const [expanded, setExpanded] = useState(false);
  const [rollbackTarget, setRollbackTarget] = useState<number | null>(null);

  const sorted = [...versions].sort((a, b) => b.version - a.version);

  const handleConfirmRollback = () => {
    if (rollbackTarget !== null) {
      onRollback(rollbackTarget);
      setRollbackTarget(null);
    }
  };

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
          {expanded ? <ExpandLessIcon /> : <ExpandMoreIcon />}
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
                      {entry.snapshot && (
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
                      {entry.version !== publishedVersion && entry.snapshot && (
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
    </>
  );
}
