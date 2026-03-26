import { useState, useEffect, useCallback } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import {
  Box, Typography, Button, Paper, TextField, Chip, Alert,
  Accordion, AccordionSummary, AccordionDetails, IconButton,
  Dialog, DialogTitle, DialogContent, DialogActions, Divider,
  Tabs, Tab, Card, CardContent, Stack, Tooltip,
} from '@mui/material';
import ArrowBackIcon from '@mui/icons-material/ArrowBack';
import ExpandMoreIcon from '@mui/icons-material/ExpandMore';
import AddIcon from '@mui/icons-material/Add';
import DeleteOutlineIcon from '@mui/icons-material/DeleteOutline';
import SaveIcon from '@mui/icons-material/Save';
import PublishIcon from '@mui/icons-material/Publish';
import PreviewIcon from '@mui/icons-material/Preview';
import DragIndicatorIcon from '@mui/icons-material/DragIndicator';
import { assessmentTypeAuthoringApi } from '@/api/types';
import LoadingSpinner from '@/components/common/LoadingSpinner';
import StatusBadge from '@/components/common/StatusBadge';
import VersionHistory from '@/components/authoring/VersionHistory';
import type { VersionHistoryEntry } from '@/components/authoring/types';

interface RubricLevel {
  value: number;
  description: string;
  suggestedActions: string[];
  resources: string[];
}

interface Question {
  name: string;
  description: string;
  level_100: RubricLevel;
  level_200: RubricLevel;
  level_300: RubricLevel;
  level_400: RubricLevel;
}

interface Section {
  key: string;
  title: string;
  description: string;
  questionKeys: string[];
}

interface SchemaData {
  version: number;
  scoring: {
    scale: { min: number; max: number; divideBy: number };
    labels: Record<string, string>;
  };
  values: Record<string, Question>;
}

interface AssessmentTypeDraft {
  id: string;
  title: string;
  description: string;
  icon: string;
  isActive: boolean;
  isDefault: boolean;
  status: string;
  sections: Section[];
  schema: SchemaData;
}

const EMPTY_LEVEL: RubricLevel = { value: 0, description: '', suggestedActions: [], resources: [] };

const DEFAULT_SCHEMA: SchemaData = {
  version: 1,
  scoring: {
    scale: { min: 100, max: 400, divideBy: 1 },
    labels: { '100': 'Ad Hoc (L100)', '200': 'Establishing (L200)', '300': 'Optimizing (L300)', '400': 'Leading (L400)' },
  },
  values: {},
};

const LEVEL_KEYS = ['level_100', 'level_200', 'level_300', 'level_400'] as const;
const LEVEL_VALUES = [100, 200, 300, 400];

function makeKey(text: string): string {
  return text.toLowerCase().replace(/[^a-z0-9]+/g, '_').replace(/^_|_$/g, '');
}

export default function AssessmentTypeEditor() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const isNew = !id || id === 'new';

  const [draft, setDraft] = useState<AssessmentTypeDraft>({
    id: '', title: '', description: '', icon: '',
    isActive: false, isDefault: false, status: 'draft',
    sections: [], schema: { ...DEFAULT_SCHEMA },
  });
  const [loading, setLoading] = useState(!isNew);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const [previewOpen, setPreviewOpen] = useState(false);
  const [activeTab, setActiveTab] = useState(0);

  // Version state
  const [publishDialog, setPublishDialog] = useState(false);
  const [changeNotes, setChangeNotes] = useState('');
  const [versionHistory, setVersionHistory] = useState<VersionHistoryEntry[]>([]);
  const [versionViewDialog, setVersionViewDialog] = useState(false);
  const [viewingVersion, setViewingVersion] = useState<VersionHistoryEntry | null>(null);
  const [versionLoading, setVersionLoading] = useState(false);

  // Section dialog
  const [sectionDialog, setSectionDialog] = useState(false);
  const [sectionForm, setSectionForm] = useState({ title: '', description: '' });
  const [editingSectionKey, setEditingSectionKey] = useState<string | null>(null);

  // Question dialog
  const [questionDialog, setQuestionDialog] = useState<string | null>(null); // sectionKey
  const [questionForm, setQuestionForm] = useState({ name: '', description: '' });

  const loadDraft = useCallback(async () => {
    if (isNew) return;
    setLoading(true);
    try {
      const data = await assessmentTypeAuthoringApi.getDraft(id!);
      setDraft({
        id: data.id,
        title: data.title || '',
        description: data.description || '',
        icon: data.icon || '',
        isActive: data.isActive || false,
        isDefault: data.isDefault || false,
        status: data.status || (data.isActive ? 'active' : 'draft'),
        sections: (data.sections || []).map((s: Section) => ({
          ...s,
          questionKeys: s.questionKeys || [],
        })),
        schema: data.schema || { ...DEFAULT_SCHEMA },
      });
      setVersionHistory(data.versionHistory || []);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load assessment type');
    } finally {
      setLoading(false);
    }
  }, [id, isNew]);

  useEffect(() => { loadDraft(); }, [loadDraft]);

  // ── Save / Publish ───────────────────────────────────────────────────────

  const handleSave = async () => {
    if (!draft.title.trim()) { setError('Title is required'); return; }
    setSaving(true);
    setError(null);
    try {
      if (isNew) {
        const typeId = makeKey(draft.title);
        const created = await assessmentTypeAuthoringApi.create({
          id: typeId,
          title: draft.title,
          description: draft.description,
          icon: draft.icon,
          sections: draft.sections,
          schema: draft.schema,
        });
        setSuccess('Assessment type created');
        navigate(`/admin/assessment-types/${created.id}/edit`, { replace: true });
      } else {
        await assessmentTypeAuthoringApi.update(id!, {
          title: draft.title,
          description: draft.description,
          icon: draft.icon,
          sections: draft.sections,
          schema: draft.schema,
        });
        setSuccess('Draft saved');
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to save');
    } finally {
      setSaving(false);
    }
  };

  const handlePublish = async () => {
    if (isNew || !id) return;
    setSaving(true);
    try {
      // Save first, then publish with change notes
      await assessmentTypeAuthoringApi.update(id, {
        title: draft.title,
        description: draft.description,
        icon: draft.icon,
        sections: draft.sections,
        schema: draft.schema,
      });
      const result = await assessmentTypeAuthoringApi.publish(id, changeNotes || undefined);
      setDraft(prev => ({ ...prev, isActive: true, status: 'active' }));
      setVersionHistory(result.versionHistory || []);
      setSuccess('Assessment type published');
      setPublishDialog(false);
      setChangeNotes('');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to publish');
    } finally {
      setSaving(false);
    }
  };

  // ── Version management ───────────────────────────────────────────────────

  const handleViewVersion = async (version: number) => {
    setVersionLoading(true);
    try {
      const entry = await assessmentTypeAuthoringApi.getVersion(id!, version);
      setViewingVersion(entry);
      setVersionViewDialog(true);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load version');
    } finally {
      setVersionLoading(false);
    }
  };

  const handleRollback = async (version: number) => {
    if (!id) return;
    setVersionLoading(true);
    try {
      await assessmentTypeAuthoringApi.rollback(id, version);
      setSuccess(`Rolled back to version ${version}. A new draft has been created.`);
      await loadDraft();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to rollback');
    } finally {
      setVersionLoading(false);
    }
  };

  // ── Section management ───────────────────────────────────────────────────

  const handleAddSection = () => {
    if (!sectionForm.title.trim()) return;
    const key = makeKey(sectionForm.title);
    if (draft.sections.find(s => s.key === key)) {
      setError(`Section '${key}' already exists`);
      return;
    }
    setDraft(prev => ({
      ...prev,
      sections: [...prev.sections, { key, title: sectionForm.title, description: sectionForm.description, questionKeys: [] }],
    }));
    setSectionForm({ title: '', description: '' });
    setSectionDialog(false);
  };

  const handleUpdateSection = () => {
    if (!editingSectionKey || !sectionForm.title.trim()) return;
    setDraft(prev => ({
      ...prev,
      sections: prev.sections.map(s =>
        s.key === editingSectionKey ? { ...s, title: sectionForm.title, description: sectionForm.description } : s
      ),
    }));
    setEditingSectionKey(null);
    setSectionForm({ title: '', description: '' });
    setSectionDialog(false);
  };

  const handleDeleteSection = (sectionKey: string) => {
    setDraft(prev => {
      const section = prev.sections.find(s => s.key === sectionKey);
      const newValues = { ...prev.schema.values };
      // Remove associated questions
      if (section?.questionKeys) {
        for (const qk of section.questionKeys) {
          delete newValues[qk];
        }
      }
      return {
        ...prev,
        sections: prev.sections.filter(s => s.key !== sectionKey),
        schema: { ...prev.schema, values: newValues },
      };
    });
  };

  const handleMoveSection = (idx: number, direction: 'up' | 'down') => {
    const newIdx = direction === 'up' ? idx - 1 : idx + 1;
    if (newIdx < 0 || newIdx >= draft.sections.length) return;
    setDraft(prev => {
      const sections = [...prev.sections];
      if (idx < 0 || idx >= sections.length || newIdx < 0 || newIdx >= sections.length) return prev;
      const a = sections[idx]!;
      const b = sections[newIdx]!;
      sections[idx] = b;
      sections[newIdx] = a;
      return { ...prev, sections };
    });
  };

  // ── Question management ──────────────────────────────────────────────────

  const handleAddQuestion = (sectionKey: string) => {
    if (!questionForm.name.trim()) return;
    const qKey = makeKey(questionForm.name);
    if (draft.schema.values[qKey]) {
      setError(`Question '${qKey}' already exists`);
      return;
    }
    setDraft(prev => {
      const newQuestion: Question = {
        name: questionForm.name,
        description: questionForm.description,
        level_100: { ...EMPTY_LEVEL, value: 100 },
        level_200: { ...EMPTY_LEVEL, value: 200 },
        level_300: { ...EMPTY_LEVEL, value: 300 },
        level_400: { ...EMPTY_LEVEL, value: 400 },
      };
      return {
        ...prev,
        sections: prev.sections.map(s =>
          s.key === sectionKey ? { ...s, questionKeys: [...s.questionKeys, qKey] } : s
        ),
        schema: {
          ...prev.schema,
          values: {
            ...prev.schema.values,
            [qKey]: newQuestion,
          },
        },
      };
    });
    setQuestionForm({ name: '', description: '' });
    setQuestionDialog(null);
  };

  const handleDeleteQuestion = (sectionKey: string, qKey: string) => {
    setDraft(prev => {
      const newValues = { ...prev.schema.values };
      delete newValues[qKey];
      return {
        ...prev,
        sections: prev.sections.map(s =>
          s.key === sectionKey ? { ...s, questionKeys: s.questionKeys.filter(k => k !== qKey) } : s
        ),
        schema: { ...prev.schema, values: newValues },
      };
    });
  };

  const handleUpdateQuestion = (qKey: string, field: string, value: string) => {
    setDraft(prev => {
      const existing = prev.schema.values[qKey];
      if (!existing) return prev;
      const updated: Question = { ...existing, [field]: value };
      return {
        ...prev,
        schema: {
          ...prev.schema,
          values: { ...prev.schema.values, [qKey]: updated },
        },
      };
    });
  };

  const handleUpdateLevel = (qKey: string, levelKey: string, field: string, value: string | string[]) => {
    setDraft(prev => {
      const existing = prev.schema.values[qKey];
      if (!existing) return prev;
      const existingLevel = existing[levelKey as keyof Question] as RubricLevel | undefined;
      if (!existingLevel) return prev;
      const updatedLevel: RubricLevel = { ...existingLevel, [field]: value };
      const updated: Question = { ...existing, [levelKey]: updatedLevel };
      return {
        ...prev,
        schema: {
          ...prev.schema,
          values: { ...prev.schema.values, [qKey]: updated },
        },
      };
    });
  };

  // ── Render ───────────────────────────────────────────────────────────────

  if (loading) return <LoadingSpinner message="Loading assessment type..." />;

  const questionCount = Object.keys(draft.schema?.values || {}).length;

  return (
    <Box>
      {/* Header */}
      <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', mb: 3, flexWrap: 'wrap', gap: 2 }}>
        <Box>
          <Button startIcon={<ArrowBackIcon />} onClick={() => navigate('/admin/types')} sx={{ mb: 1 }}>
            Back to Assessment Types
          </Button>
          <Typography variant="h4" fontWeight={700}>
            {isNew ? 'New Assessment Type' : `Edit: ${draft.title}`}
          </Typography>
          <Box sx={{ display: 'flex', gap: 1, mt: 0.5, alignItems: 'center' }}>
            <StatusBadge status="preview" />
            <Chip
              label={draft.status === 'active' ? 'Published' : 'Draft'}
              color={draft.status === 'active' ? 'success' : 'default'}
              size="small"
              variant="outlined"
            />
            {!isNew && (
              <Chip
                label={draft.status === 'active'
                  ? `v${versionHistory.length > 0 ? versionHistory[versionHistory.length - 1]?.version ?? 1 : 1} (Published)`
                  : `v${(versionHistory.length > 0 ? (versionHistory[versionHistory.length - 1]?.version ?? 0) : 0) + 1} (Draft)`}
                size="small"
                variant="outlined"
                color="info"
              />
            )}
            <Typography variant="body2" color="text.secondary">
              {draft.sections.length} section(s) · {questionCount} question(s)
            </Typography>
          </Box>
        </Box>
        <Box sx={{ display: 'flex', gap: 1 }}>
          <Button startIcon={<PreviewIcon />} onClick={() => setPreviewOpen(true)} variant="outlined" disabled={questionCount === 0}>
            Preview
          </Button>
          <Button startIcon={<SaveIcon />} onClick={handleSave} variant="outlined" disabled={saving || !draft.title.trim()}>
            {saving ? 'Saving...' : 'Save Draft'}
          </Button>
          {!isNew && (
            <Button startIcon={<PublishIcon />} onClick={() => setPublishDialog(true)} variant="contained" disabled={saving || questionCount === 0}>
              Publish
            </Button>
          )}
        </Box>
      </Box>

      {error && <Alert severity="error" sx={{ mb: 2 }} onClose={() => setError(null)}>{error}</Alert>}
      {success && <Alert severity="success" sx={{ mb: 2 }} onClose={() => setSuccess(null)}>{success}</Alert>}

      {/* Version History Panel */}
      {!isNew && (
        <Box sx={{ mb: 3 }}>
          <VersionHistory
            versions={versionHistory}
            currentVersion={(versionHistory.length > 0 ? (versionHistory[versionHistory.length - 1]?.version ?? 0) : 0) + 1}
            publishedVersion={versionHistory.length > 0 ? versionHistory[versionHistory.length - 1]?.version ?? 0 : 0}
            onViewVersion={handleViewVersion}
            onRollback={handleRollback}
            onCompareVersions={(v1, v2) => assessmentTypeAuthoringApi.compareVersions(id!, v1, v2)}
            loading={versionLoading}
          />
        </Box>
      )}

      {/* Tabs */}
      <Tabs value={activeTab} onChange={(_, v) => setActiveTab(v)} sx={{ mb: 3 }}>
        <Tab label="Metadata" />
        <Tab label="Sections & Questions" />
      </Tabs>

      {/* Metadata Tab */}
      {activeTab === 0 && (
        <Paper sx={{ p: 3 }}>
          <Typography variant="h6" gutterBottom>Assessment Type Details</Typography>
          <Stack spacing={2}>
            <TextField
              label="Title"
              fullWidth
              required
              value={draft.title}
              onChange={e => setDraft(prev => ({ ...prev, title: e.target.value }))}
            />
            <TextField
              label="Description"
              fullWidth
              multiline
              rows={3}
              value={draft.description}
              onChange={e => setDraft(prev => ({ ...prev, description: e.target.value }))}
            />
            <TextField
              label="Icon (MUI icon name)"
              fullWidth
              value={draft.icon}
              onChange={e => setDraft(prev => ({ ...prev, icon: e.target.value }))}
              helperText="Optional. e.g., Assessment, Speed, Code"
            />
            <TextField
              label="Status"
              fullWidth
              value={draft.status}
              InputProps={{ readOnly: true }}
              helperText="Use Publish button to change status"
            />
          </Stack>
        </Paper>
      )}

      {/* Sections & Questions Tab */}
      {activeTab === 1 && (
        <Box>
          <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 2 }}>
            <Typography variant="h6">Sections</Typography>
            <Button
              startIcon={<AddIcon />}
              variant="outlined"
              size="small"
              onClick={() => {
                setEditingSectionKey(null);
                setSectionForm({ title: '', description: '' });
                setSectionDialog(true);
              }}
            >
              Add Section
            </Button>
          </Box>

          {draft.sections.length === 0 ? (
            <Paper sx={{ p: 4, textAlign: 'center' }}>
              <Typography color="text.secondary" gutterBottom>No sections yet</Typography>
              <Button
                startIcon={<AddIcon />}
                onClick={() => {
                  setEditingSectionKey(null);
                  setSectionForm({ title: '', description: '' });
                  setSectionDialog(true);
                }}
              >
                Add your first section
              </Button>
            </Paper>
          ) : (
            draft.sections.map((section, sIdx) => (
              <Accordion key={section.key} defaultExpanded>
                <AccordionSummary expandIcon={<ExpandMoreIcon />}>
                  <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, width: '100%', pr: 2 }}>
                    <DragIndicatorIcon sx={{ color: 'text.disabled', cursor: 'grab' }} />
                    <Box sx={{ flex: 1 }}>
                      <Typography fontWeight={600}>{section.title}</Typography>
                      <Typography variant="body2" color="text.secondary">
                        {section.questionKeys.length} question(s) · Key: {section.key}
                      </Typography>
                    </Box>
                    <Box sx={{ display: 'flex', gap: 0.5 }} onClick={e => e.stopPropagation()}>
                      <Tooltip title="Move up">
                        <span>
                          <IconButton size="small" disabled={sIdx === 0} onClick={() => handleMoveSection(sIdx, 'up')}>↑</IconButton>
                        </span>
                      </Tooltip>
                      <Tooltip title="Move down">
                        <span>
                          <IconButton size="small" disabled={sIdx === draft.sections.length - 1} onClick={() => handleMoveSection(sIdx, 'down')}>↓</IconButton>
                        </span>
                      </Tooltip>
                      <Tooltip title="Edit section">
                        <IconButton
                          size="small"
                          onClick={() => {
                            setEditingSectionKey(section.key);
                            setSectionForm({ title: section.title, description: section.description });
                            setSectionDialog(true);
                          }}
                        >✎</IconButton>
                      </Tooltip>
                      <Tooltip title="Delete section">
                        <IconButton size="small" color="error" onClick={() => handleDeleteSection(section.key)}>
                          <DeleteOutlineIcon fontSize="small" />
                        </IconButton>
                      </Tooltip>
                    </Box>
                  </Box>
                </AccordionSummary>
                <AccordionDetails>
                  {section.description && (
                    <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>{section.description}</Typography>
                  )}

                  {/* Questions list */}
                  {section.questionKeys.map(qKey => {
                    const question = draft.schema.values[qKey];
                    if (!question) return null;
                    return (
                      <Card key={qKey} variant="outlined" sx={{ mb: 2 }}>
                        <CardContent>
                          <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', mb: 1 }}>
                            <Typography variant="subtitle1" fontWeight={600}>{question.name}</Typography>
                            <IconButton size="small" color="error" onClick={() => handleDeleteQuestion(section.key, qKey)}>
                              <DeleteOutlineIcon fontSize="small" />
                            </IconButton>
                          </Box>

                          <TextField
                            label="Question Name"
                            fullWidth
                            size="small"
                            value={question.name}
                            onChange={e => handleUpdateQuestion(qKey, 'name', e.target.value)}
                            sx={{ mb: 1 }}
                          />
                          <TextField
                            label="Description"
                            fullWidth
                            size="small"
                            multiline
                            rows={2}
                            value={question.description}
                            onChange={e => handleUpdateQuestion(qKey, 'description', e.target.value)}
                            sx={{ mb: 2 }}
                          />

                          <Divider sx={{ mb: 2 }} />
                          <Typography variant="subtitle2" gutterBottom>Rubric Levels</Typography>

                          {LEVEL_KEYS.map((levelKey, lvlIdx) => {
                            const level = question[levelKey] || { ...EMPTY_LEVEL, value: LEVEL_VALUES[lvlIdx] };
                            const labelKey = String(LEVEL_VALUES[lvlIdx]);
                            const label = draft.schema.scoring?.labels?.[labelKey] || `Level ${LEVEL_VALUES[lvlIdx]}`;
                            return (
                              <Box key={levelKey} sx={{ mb: 2, pl: 2, borderLeft: '3px solid', borderColor: 'divider' }}>
                                <Chip label={label} size="small" sx={{ mb: 1 }} />
                                <TextField
                                  label="Level Description"
                                  fullWidth
                                  size="small"
                                  multiline
                                  rows={2}
                                  value={level.description}
                                  onChange={e => handleUpdateLevel(qKey, levelKey, 'description', e.target.value)}
                                  sx={{ mb: 1 }}
                                />
                                <TextField
                                  label="Suggested Actions (one per line)"
                                  fullWidth
                                  size="small"
                                  multiline
                                  rows={2}
                                  value={(level.suggestedActions || []).join('\n')}
                                  onChange={e => handleUpdateLevel(qKey, levelKey, 'suggestedActions', e.target.value.split('\n').filter(Boolean))}
                                  sx={{ mb: 1 }}
                                />
                                <TextField
                                  label="Resources (one URL per line)"
                                  fullWidth
                                  size="small"
                                  multiline
                                  rows={2}
                                  value={(level.resources || []).join('\n')}
                                  onChange={e => handleUpdateLevel(qKey, levelKey, 'resources', e.target.value.split('\n').filter(Boolean))}
                                />
                              </Box>
                            );
                          })}
                        </CardContent>
                      </Card>
                    );
                  })}

                  <Button
                    startIcon={<AddIcon />}
                    size="small"
                    onClick={() => {
                      setQuestionForm({ name: '', description: '' });
                      setQuestionDialog(section.key);
                    }}
                  >
                    Add Question
                  </Button>
                </AccordionDetails>
              </Accordion>
            ))
          )}
        </Box>
      )}

      {/* Add/Edit Section Dialog */}
      <Dialog open={sectionDialog} onClose={() => setSectionDialog(false)} maxWidth="sm" fullWidth aria-describedby="section-dialog-desc">
        <DialogTitle>{editingSectionKey ? 'Edit Section' : 'Add Section'}</DialogTitle>
        <DialogContent>
          <TextField
            autoFocus
            label="Section Title"
            fullWidth
            required
            value={sectionForm.title}
            onChange={e => setSectionForm(prev => ({ ...prev, title: e.target.value }))}
            sx={{ mt: 1, mb: 2 }}
          />
          <TextField
            label="Description"
            fullWidth
            multiline
            rows={2}
            value={sectionForm.description}
            onChange={e => setSectionForm(prev => ({ ...prev, description: e.target.value }))}
          />
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setSectionDialog(false)}>Cancel</Button>
          <Button
            onClick={editingSectionKey ? handleUpdateSection : handleAddSection}
            variant="contained"
            disabled={!sectionForm.title.trim()}
          >
            {editingSectionKey ? 'Save' : 'Add'}
          </Button>
        </DialogActions>
      </Dialog>

      {/* Add Question Dialog */}
      <Dialog open={Boolean(questionDialog)} onClose={() => setQuestionDialog(null)} maxWidth="sm" fullWidth aria-describedby="question-dialog-desc">
        <DialogTitle>Add Question</DialogTitle>
        <DialogContent>
          <TextField
            autoFocus
            label="Question Name"
            fullWidth
            required
            value={questionForm.name}
            onChange={e => setQuestionForm(prev => ({ ...prev, name: e.target.value }))}
            sx={{ mt: 1, mb: 2 }}
          />
          <TextField
            label="Description"
            fullWidth
            multiline
            rows={2}
            value={questionForm.description}
            onChange={e => setQuestionForm(prev => ({ ...prev, description: e.target.value }))}
          />
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setQuestionDialog(null)}>Cancel</Button>
          <Button
            onClick={() => questionDialog && handleAddQuestion(questionDialog)}
            variant="contained"
            disabled={!questionForm.name.trim()}
          >
            Add
          </Button>
        </DialogActions>
      </Dialog>

      {/* Preview Dialog */}
      <Dialog open={previewOpen} onClose={() => setPreviewOpen(false)} maxWidth="md" fullWidth aria-label="Assessment type preview">
        <DialogTitle>Preview: {draft.title}</DialogTitle>
        <DialogContent>
          <Typography variant="body2" color="text.secondary" gutterBottom>{draft.description}</Typography>
          <Divider sx={{ my: 2 }} />
          {draft.sections.map(section => (
            <Box key={section.key} sx={{ mb: 3 }}>
              <Typography variant="h6">{section.title}</Typography>
              <Typography variant="body2" color="text.secondary" gutterBottom>{section.description}</Typography>
              {section.questionKeys.map(qKey => {
                const q = draft.schema.values[qKey];
                if (!q) return null;
                return (
                  <Card key={qKey} variant="outlined" sx={{ mb: 1, ml: 2 }}>
                    <CardContent sx={{ py: 1.5, '&:last-child': { pb: 1.5 } }}>
                      <Typography fontWeight={500}>{q.name}</Typography>
                      <Typography variant="body2" color="text.secondary">{q.description}</Typography>
                      <Box sx={{ display: 'flex', gap: 0.5, mt: 1 }}>
                        {LEVEL_KEYS.map((lk, i) => {
                          const labelKey = String(LEVEL_VALUES[i]);
                          return (
                            <Chip
                              key={lk}
                              label={draft.schema.scoring?.labels?.[labelKey] || `L${LEVEL_VALUES[i]}`}
                              size="small"
                              variant="outlined"
                            />
                          );
                        })}
                      </Box>
                    </CardContent>
                  </Card>
                );
              })}
            </Box>
          ))}
          {draft.sections.length === 0 && (
            <Typography color="text.secondary" textAlign="center">No sections to preview</Typography>
          )}
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setPreviewOpen(false)}>Close</Button>
        </DialogActions>
      </Dialog>

      {/* Publish Dialog with Change Notes */}
      <Dialog open={publishDialog} onClose={() => setPublishDialog(false)} maxWidth="sm" fullWidth aria-describedby="publish-dialog-desc">
        <DialogTitle>Publish Assessment Type</DialogTitle>
        <DialogContent>
          <Typography id="publish-dialog-desc" variant="body2" color="text.secondary" sx={{ mb: 2 }}>
            Publishing will make this assessment type available to all users.
            Describe what changed in this version.
          </Typography>
          <TextField
            autoFocus
            label="Change Notes"
            fullWidth
            multiline
            rows={3}
            value={changeNotes}
            onChange={e => setChangeNotes(e.target.value)}
            placeholder="e.g., Added cloud architecture section, updated scoring criteria..."
            helperText="Brief description of changes in this version"
          />
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setPublishDialog(false)}>Cancel</Button>
          <Button
            onClick={handlePublish}
            variant="contained"
            startIcon={<PublishIcon />}
            disabled={saving}
          >
            {saving ? 'Publishing...' : 'Publish'}
          </Button>
        </DialogActions>
      </Dialog>

      {/* Version View Dialog */}
      <Dialog open={versionViewDialog} onClose={() => setVersionViewDialog(false)} maxWidth="md" fullWidth aria-label="Version details">
        <DialogTitle>
          Version {viewingVersion?.version} — {viewingVersion?.snapshot?.title || 'Snapshot'}
        </DialogTitle>
        <DialogContent>
          {viewingVersion && (
            <Box>
              <Box sx={{ display: 'flex', gap: 1, mb: 2, flexWrap: 'wrap' }}>
                <Chip label={`Published: ${new Date(viewingVersion.publishedAt).toLocaleDateString()}`} size="small" variant="outlined" />
                <Chip label={`By: ${viewingVersion.publishedBy}`} size="small" variant="outlined" />
              </Box>
              {viewingVersion.changeNotes && (
                <Alert severity="info" sx={{ mb: 2 }}>
                  <Typography variant="body2">{viewingVersion.changeNotes}</Typography>
                </Alert>
              )}
              <Divider sx={{ my: 2 }} />
              {viewingVersion.snapshot ? (
                <>
                  <Typography variant="subtitle1" fontWeight={600} gutterBottom>
                    {viewingVersion.snapshot.title}
                  </Typography>
                  <Typography variant="body2" color="text.secondary" gutterBottom>
                    {viewingVersion.snapshot.description}
                  </Typography>
                  <Typography variant="subtitle2" sx={{ mt: 2, mb: 1 }}>
                    Sections ({viewingVersion.snapshot.sections?.length || 0})
                  </Typography>
                  {(viewingVersion.snapshot.sections || []).map((section, si) => (
                    <Paper key={si} variant="outlined" sx={{ p: 2, mb: 1 }}>
                      <Typography fontWeight={500}>{(section as { title?: string }).title || `Section ${si + 1}`}</Typography>
                      <Typography variant="body2" color="text.secondary">
                        {(section as { description?: string }).description || ''}
                      </Typography>
                    </Paper>
                  ))}
                </>
              ) : (
                <Typography color="text.secondary">No snapshot data available for this version.</Typography>
              )}
            </Box>
          )}
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setVersionViewDialog(false)}>Close</Button>
        </DialogActions>
      </Dialog>
    </Box>
  );
}
