import { useState, useCallback } from 'react';
import {
  Box, Typography, IconButton, TextField, Button,
  Accordion, AccordionSummary, AccordionDetails,
  LinearProgress, Tooltip,
} from '@mui/material';
import ExpandMoreIcon from '@mui/icons-material/ExpandMore';
import AddIcon from '@mui/icons-material/Add';
import DeleteOutlineIcon from '@mui/icons-material/DeleteOutline';
import ArrowUpwardIcon from '@mui/icons-material/ArrowUpward';
import ArrowDownwardIcon from '@mui/icons-material/ArrowDownward';
import { tokens } from '@/theme/theme';
import type { AuthoringSection } from './types';
import { createSection } from './types';

interface SectionBuilderProps {
  sections: AuthoringSection[];
  selectedSectionId: string | null;
  onSectionsChange: (sections: AuthoringSection[]) => void;
  onSelectSection: (sectionId: string | null) => void;
}

export default function SectionBuilder({
  sections,
  selectedSectionId,
  onSectionsChange,
  onSelectSection,
}: SectionBuilderProps) {
  const [expandedIds, setExpandedIds] = useState<Set<string>>(
    new Set(sections.filter(s => s.expanded).map(s => s.id))
  );

  const totalWeight = sections.reduce((sum, s) => sum + s.weight, 0);
  const weightValid = sections.length === 0 || totalWeight === 100;

  const handleAddSection = useCallback(() => {
    const newSection = createSection();
    onSectionsChange([...sections, newSection]);
    onSelectSection(newSection.id);
    setExpandedIds(prev => new Set(prev).add(newSection.id));
  }, [sections, onSectionsChange, onSelectSection]);

  const handleRemoveSection = useCallback((id: string) => {
    const updated = sections.filter(s => s.id !== id);
    onSectionsChange(updated);
    if (selectedSectionId === id) {
      onSelectSection(updated.length > 0 ? (updated[0]?.id ?? null) : null);
    }
  }, [sections, selectedSectionId, onSectionsChange, onSelectSection]);

  const handleMoveSection = useCallback((index: number, direction: 'up' | 'down') => {
    const newIndex = direction === 'up' ? index - 1 : index + 1;
    if (newIndex < 0 || newIndex >= sections.length) return;
    const updated = [...sections];
    const a = updated[index]!;
    const b = updated[newIndex]!;
    updated[index] = b;
    updated[newIndex] = a;
    onSectionsChange(updated);
  }, [sections, onSectionsChange]);

  const handleSectionFieldChange = useCallback((
    id: string,
    field: 'title' | 'description' | 'weight',
    value: string | number,
  ) => {
    onSectionsChange(
      sections.map(s => s.id === id ? { ...s, [field]: value } : s)
    );
  }, [sections, onSectionsChange]);

  const toggleExpanded = (id: string) => {
    setExpandedIds(prev => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const getWeightColor = () => {
    if (sections.length === 0) return tokens.colors.outline;
    if (totalWeight === 100) return tokens.status.success;
    if (totalWeight > 100) return tokens.colors.error;
    return tokens.status.warning;
  };

  return (
    <Box sx={{ display: 'flex', flexDirection: 'column', height: '100%' }}>
      {/* Header */}
      <Box sx={{ px: 2, py: 1.5, borderBottom: `1px solid ${tokens.colors.outlineVariant}` }}>
        <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 1 }}>
          <Typography variant="subtitle2" fontWeight={600}>Sections</Typography>
          <Tooltip title="Add section">
            <IconButton size="small" onClick={handleAddSection} aria-label="Add section">
              <AddIcon fontSize="small" />
            </IconButton>
          </Tooltip>
        </Box>

        {/* Weight indicator */}
        <Box sx={{ mb: 0.5 }}>
          <Box sx={{ display: 'flex', justifyContent: 'space-between', mb: 0.5 }}>
            <Typography variant="caption" color="text.secondary">Total Weight</Typography>
            <Typography
              variant="caption"
              fontWeight={600}
              sx={{ color: getWeightColor() }}
              data-testid="weight-total"
            >
              {totalWeight}%
            </Typography>
          </Box>
          <LinearProgress
            variant="determinate"
            value={Math.min(totalWeight, 100)}
            sx={{
              height: 6,
              borderRadius: 3,
              backgroundColor: tokens.colors.surfaceContainerHigh,
              '& .MuiLinearProgress-bar': {
                borderRadius: 3,
                backgroundColor: getWeightColor(),
              },
            }}
          />
          {!weightValid && (
            <Typography variant="caption" sx={{ color: getWeightColor(), mt: 0.5, display: 'block' }}>
              {totalWeight > 100 ? 'Weights exceed 100%' : `${100 - totalWeight}% remaining`}
            </Typography>
          )}
        </Box>
      </Box>

      {/* Section list */}
      <Box sx={{ flex: 1, overflow: 'auto', px: 1, py: 1 }}>
        {sections.length === 0 ? (
          <Box sx={{ textAlign: 'center', py: 4 }}>
            <Typography variant="body2" color="text.secondary" sx={{ mb: 1 }}>
              No sections yet
            </Typography>
            <Button size="small" startIcon={<AddIcon />} onClick={handleAddSection}>
              Add Section
            </Button>
          </Box>
        ) : (
          sections.map((section, index) => (
            <Accordion
              key={section.id}
              expanded={expandedIds.has(section.id)}
              onChange={() => toggleExpanded(section.id)}
              disableGutters
              elevation={0}
              sx={{
                mb: 0.5,
                border: `1px solid ${
                  selectedSectionId === section.id
                    ? tokens.colors.primary
                    : tokens.colors.outlineVariant
                }`,
                borderRadius: '8px !important',
                '&:before': { display: 'none' },
                overflow: 'hidden',
              }}
            >
              <AccordionSummary
                expandIcon={<ExpandMoreIcon />}
                onClick={(e) => {
                  e.stopPropagation();
                  onSelectSection(section.id);
                }}
                sx={{
                  minHeight: 44,
                  backgroundColor: selectedSectionId === section.id
                    ? tokens.colors.primaryContainer
                    : 'transparent',
                  '& .MuiAccordionSummary-content': { my: 0.5 },
                }}
              >
                <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, flex: 1, mr: 1 }}>
                  <Typography variant="body2" fontWeight={500} noWrap sx={{ flex: 1 }}>
                    {section.title || 'Untitled Section'}
                  </Typography>
                  <Typography variant="caption" color="text.secondary">
                    {section.questions.length} Q · {section.weight}%
                  </Typography>
                </Box>
              </AccordionSummary>
              <AccordionDetails sx={{ pt: 1, pb: 1.5, px: 1.5 }}>
                <TextField
                  label="Title"
                  size="small"
                  fullWidth
                  value={section.title}
                  onChange={e => handleSectionFieldChange(section.id, 'title', e.target.value)}
                  sx={{ mb: 1 }}
                />
                <TextField
                  label="Description"
                  size="small"
                  fullWidth
                  multiline
                  rows={2}
                  value={section.description}
                  onChange={e => handleSectionFieldChange(section.id, 'description', e.target.value)}
                  sx={{ mb: 1 }}
                />
                <TextField
                  label="Weight (%)"
                  size="small"
                  type="number"
                  value={section.weight}
                  onChange={e => handleSectionFieldChange(
                    section.id, 'weight', Math.max(0, Math.min(100, parseInt(e.target.value) || 0))
                  )}
                  inputProps={{ min: 0, max: 100 }}
                  sx={{ mb: 1, width: 120 }}
                />
                <Box sx={{ display: 'flex', gap: 0.5, justifyContent: 'flex-end' }}>
                  <Tooltip title="Move up">
                    <span>
                      <IconButton
                        size="small"
                        disabled={index === 0}
                        onClick={(e) => { e.stopPropagation(); handleMoveSection(index, 'up'); }}
                        aria-label="Move section up"
                      >
                        <ArrowUpwardIcon fontSize="small" />
                      </IconButton>
                    </span>
                  </Tooltip>
                  <Tooltip title="Move down">
                    <span>
                      <IconButton
                        size="small"
                        disabled={index === sections.length - 1}
                        onClick={(e) => { e.stopPropagation(); handleMoveSection(index, 'down'); }}
                        aria-label="Move section down"
                      >
                        <ArrowDownwardIcon fontSize="small" />
                      </IconButton>
                    </span>
                  </Tooltip>
                  <Tooltip title="Remove section">
                    <IconButton
                      size="small"
                      color="error"
                      onClick={(e) => { e.stopPropagation(); handleRemoveSection(section.id); }}
                      aria-label="Remove section"
                    >
                      <DeleteOutlineIcon fontSize="small" />
                    </IconButton>
                  </Tooltip>
                </Box>
              </AccordionDetails>
            </Accordion>
          ))
        )}
      </Box>
    </Box>
  );
}
