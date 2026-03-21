import { useCallback } from 'react';
import {
  Box, Typography, TextField, IconButton, Button,
  Tooltip, Paper,
} from '@mui/material';
import AddIcon from '@mui/icons-material/Add';
import DeleteOutlineIcon from '@mui/icons-material/DeleteOutline';
import LinkIcon from '@mui/icons-material/Link';
import { tokens } from '@/theme/theme';
import type { AuthoringRubricLevel, AuthoringResource } from './types';
import { createRubricLevel } from './types';

interface RubricLevelEditorProps {
  levels: AuthoringRubricLevel[];
  onLevelsChange: (levels: AuthoringRubricLevel[]) => void;
}

/** Color gradient from red to green for level progression */
const LEVEL_COLORS = [
  '#d32f2f', // red
  '#ed6c02', // orange
  '#2e7d32', // green
  '#1565c0', // blue (for 4+ levels)
  '#7b1fa2', // purple
];

function getLevelColor(index: number, total: number): string {
  if (total <= 1) return LEVEL_COLORS[2]!;
  const colorIndex = Math.round((index / (total - 1)) * 2);
  return LEVEL_COLORS[Math.min(colorIndex, LEVEL_COLORS.length - 1)] ?? LEVEL_COLORS[0]!;
}

export default function RubricLevelEditor({ levels, onLevelsChange }: RubricLevelEditorProps) {
  const handleAddLevel = useCallback(() => {
    const nextValue = levels.length > 0
      ? Math.max(...levels.map(l => l.value)) + 100
      : 100;
    const label = `L${nextValue}`;
    onLevelsChange([...levels, createRubricLevel(nextValue, label)]);
  }, [levels, onLevelsChange]);

  const handleRemoveLevel = useCallback((id: string) => {
    onLevelsChange(levels.filter(l => l.id !== id));
  }, [levels, onLevelsChange]);

  const handleLevelChange = useCallback((
    id: string,
    field: keyof AuthoringRubricLevel,
    value: unknown,
  ) => {
    onLevelsChange(
      levels.map(l => l.id === id ? { ...l, [field]: value } : l)
    );
  }, [levels, onLevelsChange]);

  const handleAddResource = useCallback((levelId: string) => {
    onLevelsChange(
      levels.map(l => l.id === levelId
        ? { ...l, resources: [...l.resources, { title: '', url: '' }] }
        : l
      )
    );
  }, [levels, onLevelsChange]);

  const handleRemoveResource = useCallback((levelId: string, resourceIndex: number) => {
    onLevelsChange(
      levels.map(l => l.id === levelId
        ? { ...l, resources: l.resources.filter((_, i) => i !== resourceIndex) }
        : l
      )
    );
  }, [levels, onLevelsChange]);

  const handleResourceChange = useCallback((
    levelId: string,
    resourceIndex: number,
    field: keyof AuthoringResource,
    value: string,
  ) => {
    onLevelsChange(
      levels.map(l => l.id === levelId
        ? {
            ...l,
            resources: l.resources.map((r, i) =>
              i === resourceIndex ? { ...r, [field]: value } : r
            ),
          }
        : l
      )
    );
  }, [levels, onLevelsChange]);

  return (
    <Box>
      <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 1.5 }}>
        <Typography variant="subtitle2" fontWeight={600}>Rubric Levels</Typography>
        <Button size="small" startIcon={<AddIcon />} onClick={handleAddLevel}>
          Add Level
        </Button>
      </Box>

      {/* Visual progression indicator */}
      {levels.length > 0 && (
        <Box
          sx={{ display: 'flex', gap: 0.5, mb: 2 }}
          data-testid="level-progression"
        >
          {levels.map((level, index) => (
            <Tooltip key={level.id} title={level.label}>
              <Box
                sx={{
                  flex: 1,
                  height: 8,
                  borderRadius: 4,
                  backgroundColor: getLevelColor(index, levels.length),
                  opacity: 0.8,
                }}
              />
            </Tooltip>
          ))}
        </Box>
      )}

      {levels.length === 0 ? (
        <Typography variant="body2" color="text.secondary" sx={{ mb: 1 }}>
          No rubric levels defined
        </Typography>
      ) : (
        levels.map((level, index) => (
          <Paper
            key={level.id}
            elevation={0}
            sx={{
              p: 1.5,
              mb: 1,
              borderLeft: `4px solid ${getLevelColor(index, levels.length)}`,
              backgroundColor: tokens.colors.surfaceContainerLow,
              borderRadius: 1,
            }}
          >
            <Box sx={{ display: 'flex', gap: 1, mb: 1, alignItems: 'center' }}>
              <TextField
                label="Value"
                size="small"
                type="number"
                value={level.value}
                onChange={e => handleLevelChange(level.id, 'value', parseInt(e.target.value) || 0)}
                sx={{ width: 90 }}
              />
              <TextField
                label="Label"
                size="small"
                value={level.label}
                onChange={e => handleLevelChange(level.id, 'label', e.target.value)}
                sx={{ width: 120 }}
              />
              <Box sx={{ flex: 1 }} />
              <Tooltip title="Remove level">
                <IconButton
                  size="small"
                  color="error"
                  onClick={() => handleRemoveLevel(level.id)}
                  aria-label="Remove level"
                >
                  <DeleteOutlineIcon fontSize="small" />
                </IconButton>
              </Tooltip>
            </Box>

            <TextField
              label="Description"
              size="small"
              fullWidth
              multiline
              rows={2}
              value={level.description}
              onChange={e => handleLevelChange(level.id, 'description', e.target.value)}
              sx={{ mb: 1 }}
            />

            {/* Resources */}
            <Box sx={{ ml: 1 }}>
              <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.5, mb: 0.5 }}>
                <LinkIcon sx={{ fontSize: 14, color: tokens.colors.outline }} />
                <Typography variant="caption" color="text.secondary">Resources</Typography>
                <Tooltip title="Add resource">
                  <IconButton
                    size="small"
                    onClick={() => handleAddResource(level.id)}
                    aria-label="Add resource"
                    sx={{ ml: 'auto' }}
                  >
                    <AddIcon sx={{ fontSize: 16 }} />
                  </IconButton>
                </Tooltip>
              </Box>
              {level.resources.map((resource, ri) => (
                <Box key={ri} sx={{ display: 'flex', gap: 0.5, mb: 0.5, alignItems: 'center' }}>
                  <TextField
                    placeholder="Title"
                    size="small"
                    value={resource.title}
                    onChange={e => handleResourceChange(level.id, ri, 'title', e.target.value)}
                    sx={{ flex: 1 }}
                  />
                  <TextField
                    placeholder="URL"
                    size="small"
                    value={resource.url}
                    onChange={e => handleResourceChange(level.id, ri, 'url', e.target.value)}
                    sx={{ flex: 2 }}
                  />
                  <IconButton
                    size="small"
                    onClick={() => handleRemoveResource(level.id, ri)}
                    aria-label="Remove resource"
                  >
                    <DeleteOutlineIcon sx={{ fontSize: 16 }} />
                  </IconButton>
                </Box>
              ))}
            </Box>
          </Paper>
        ))
      )}
    </Box>
  );
}
