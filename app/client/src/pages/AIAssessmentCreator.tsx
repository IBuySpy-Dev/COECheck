import { useState, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Box, Typography, TextField, Slider, Button, Stepper, Step, StepLabel,
  Paper, Card, CardContent, Chip, Alert, Collapse, IconButton,
  Accordion, AccordionSummary, AccordionDetails, LinearProgress, Fade,
  Divider, Stack,
} from '@mui/material';
import AutoAwesomeIcon from '@mui/icons-material/AutoAwesome';
import ArrowBackIcon from '@mui/icons-material/ArrowBack';
import ArrowForwardIcon from '@mui/icons-material/ArrowForward';
import EditIcon from '@mui/icons-material/Edit';
import SaveIcon from '@mui/icons-material/Save';
import RestartAltIcon from '@mui/icons-material/RestartAlt';
import ExpandMoreIcon from '@mui/icons-material/ExpandMore';
import CheckCircleOutlineIcon from '@mui/icons-material/CheckCircleOutline';
import DeleteOutlineIcon from '@mui/icons-material/DeleteOutline';
import AddIcon from '@mui/icons-material/Add';
import { tokens } from '@/theme/theme';
import { aiGenerateApi } from '@/api/ai-generate';
import type { GeneratedAssessment, Section, Question, GenerateOptions } from '@/api/ai-generate';
import { assessmentTypeApi } from '@/api/types';

const STEPS = ['Describe', 'Generate', 'Preview', 'Refine', 'Save'];

const PROGRESS_MESSAGES = [
  'Analyzing your prompt…',
  'Identifying key themes…',
  'Creating assessment sections…',
  'Building questions and rubrics…',
  'Finalizing structure…',
];

export default function AIAssessmentCreator() {
  const navigate = useNavigate();

  // Step state
  const [activeStep, setActiveStep] = useState(0);

  // Step 1 — Prompt
  const [prompt, setPrompt] = useState('');
  const [sectionCount, setSectionCount] = useState(3);
  const [questionsPerSection, setQuestionsPerSection] = useState(4);
  const [rubricLevels, setRubricLevels] = useState(5);

  // Step 2 — Generating
  const [isGenerating, setIsGenerating] = useState(false);
  const [progressIdx, setProgressIdx] = useState(0);
  const [genError, setGenError] = useState<string | null>(null);

  // Step 3/4 — Preview & Refine
  const [assessment, setAssessment] = useState<GeneratedAssessment | null>(null);
  const [generationMeta, setGenerationMeta] = useState<{ time: number; tokens: number; model: string } | null>(null);

  // Step 5 — Save
  const [isSaving, setIsSaving] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);
  const [saveSuccess, setSaveSuccess] = useState(false);

  // Progress ticker for step 2
  useEffect(() => {
    if (!isGenerating) return;
    const interval = setInterval(() => {
      setProgressIdx(prev => (prev < PROGRESS_MESSAGES.length - 1 ? prev + 1 : prev));
    }, 800);
    return () => clearInterval(interval);
  }, [isGenerating]);

  const handleGenerate = useCallback(async () => {
    setActiveStep(1);
    setIsGenerating(true);
    setProgressIdx(0);
    setGenError(null);

    try {
      const options: GenerateOptions = { sectionCount, questionsPerSection, rubricLevels };
      const result = await aiGenerateApi.generate(prompt, options);
      setAssessment(result.assessment);
      setGenerationMeta({ time: result.generationTime, tokens: result.tokensUsed, model: result.model });
      setActiveStep(2);
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : 'Generation failed';
      setGenError(message);
      setActiveStep(0);
    } finally {
      setIsGenerating(false);
    }
  }, [prompt, sectionCount, questionsPerSection, rubricLevels]);

  const handleSave = useCallback(async () => {
    if (!assessment) return;
    setIsSaving(true);
    setSaveError(null);

    try {
      const payload = {
        assessmentType: {
          title: assessment.title,
          name: assessment.name,
          description: assessment.description,
          sections: assessment.sections,
          schema: assessment.schemaDefinition,
          metadata: assessment.metadata,
          settings: assessment.settings,
        },
      };
      await assessmentTypeApi.importType(payload);
      setSaveSuccess(true);
      setTimeout(() => navigate('/admin/toolkit'), 1500);
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : 'Save failed';
      setSaveError(message);
    } finally {
      setIsSaving(false);
    }
  }, [assessment, navigate]);

  // ── Section/question editing helpers for Step 4 ──────────────────────────

  const updateSectionTitle = (sIdx: number, title: string) => {
    if (!assessment) return;
    const next = { ...assessment, sections: assessment.sections.map((s, i) =>
      i === sIdx ? { ...s, title } : s
    )};
    setAssessment(next);
  };

  const updateSectionDescription = (sIdx: number, description: string) => {
    if (!assessment) return;
    const next = { ...assessment, sections: assessment.sections.map((s, i) =>
      i === sIdx ? { ...s, description } : s
    )};
    setAssessment(next);
  };

  const updateQuestionText = (sIdx: number, qIdx: number, text: string) => {
    if (!assessment) return;
    const next = { ...assessment, sections: assessment.sections.map((s, si) =>
      si === sIdx ? { ...s, questions: s.questions.map((q, qi) =>
        qi === qIdx ? { ...q, text } : q
      )} : s
    )};
    setAssessment(next);
  };

  const deleteQuestion = (sIdx: number, qIdx: number) => {
    if (!assessment) return;
    const next = { ...assessment, sections: assessment.sections.map((s, si) =>
      si === sIdx ? { ...s, questions: s.questions.filter((_, qi) => qi !== qIdx) } : s
    )};
    setAssessment(next);
  };

  const deleteSection = (sIdx: number) => {
    if (!assessment) return;
    setAssessment({ ...assessment, sections: assessment.sections.filter((_, i) => i !== sIdx) });
  };

  const addQuestion = (sIdx: number) => {
    if (!assessment) return;
    const newQ: Question = {
      id: crypto.randomUUID(),
      key: `new-q-${Date.now()}`,
      text: 'New question — edit me',
      description: '',
      weight: 1,
      rubricLevels: assessment.sections[0]?.questions[0]?.rubricLevels || [],
    };
    const next = { ...assessment, sections: assessment.sections.map((s, i) =>
      i === sIdx ? { ...s, questions: [...s.questions, newQ] } : s
    )};
    setAssessment(next);
  };

  // ── Renderers ────────────────────────────────────────────────────────────

  const renderPromptStep = () => (
    <Fade in timeout={400}>
      <Box>
        <Typography variant="h5" fontWeight={600} gutterBottom>
          Describe your assessment
        </Typography>
        <Typography variant="body2" color="text.secondary" sx={{ mb: 3 }}>
          Provide a natural-language description of the assessment you want to create.
          The AI will generate sections, questions, and rubric levels based on your prompt.
        </Typography>

        {genError && (
          <Alert severity="error" sx={{ mb: 2 }} onClose={() => setGenError(null)}>
            {genError}
          </Alert>
        )}

        <TextField
          multiline
          minRows={5}
          maxRows={12}
          fullWidth
          placeholder="e.g. Create a security posture assessment for enterprise teams that covers identity management, vulnerability scanning, incident response, and data protection…"
          value={prompt}
          onChange={e => setPrompt(e.target.value)}
          sx={{ mb: 3 }}
        />

        <Paper variant="outlined" sx={{ p: 3, mb: 3 }}>
          <Typography variant="subtitle2" fontWeight={600} gutterBottom>
            Generation Options
          </Typography>
          <Stack spacing={3} sx={{ mt: 1 }}>
            <Box>
              <Typography variant="body2" gutterBottom>Sections: {sectionCount}</Typography>
              <Slider value={sectionCount} onChange={(_, v) => setSectionCount(v as number)}
                min={2} max={8} step={1} marks valueLabelDisplay="auto" />
            </Box>
            <Box>
              <Typography variant="body2" gutterBottom>Questions per section: {questionsPerSection}</Typography>
              <Slider value={questionsPerSection} onChange={(_, v) => setQuestionsPerSection(v as number)}
                min={2} max={6} step={1} marks valueLabelDisplay="auto" />
            </Box>
            <Box>
              <Typography variant="body2" gutterBottom>Rubric levels: {rubricLevels}</Typography>
              <Slider value={rubricLevels} onChange={(_, v) => setRubricLevels(v as number)}
                min={3} max={5} step={1} marks valueLabelDisplay="auto" />
            </Box>
          </Stack>
        </Paper>

        <Button variant="contained" size="large" startIcon={<AutoAwesomeIcon />}
          disabled={prompt.trim().length < 10}
          onClick={handleGenerate}>
          Generate Assessment
        </Button>
      </Box>
    </Fade>
  );

  const renderGeneratingStep = () => (
    <Fade in timeout={400}>
      <Box sx={{ textAlign: 'center', py: 8 }}>
        <AutoAwesomeIcon sx={{ fontSize: 64, color: 'primary.main', mb: 3, animation: 'spin 2s linear infinite',
          '@keyframes spin': { '0%': { transform: 'rotate(0deg)' }, '100%': { transform: 'rotate(360deg)' } } }} />
        <Typography variant="h5" fontWeight={600} gutterBottom>
          Generating your assessment…
        </Typography>
        <LinearProgress sx={{ maxWidth: 400, mx: 'auto', mb: 3, borderRadius: 1 }} />
        {PROGRESS_MESSAGES.map((msg, idx) => (
          <Collapse key={idx} in={progressIdx >= idx}>
            <Typography variant="body2" color={progressIdx === idx ? 'text.primary' : 'text.secondary'}
              sx={{ fontWeight: progressIdx === idx ? 600 : 400, transition: 'all 0.3s' }}>
              {progressIdx > idx ? '✓' : '○'} {msg}
            </Typography>
          </Collapse>
        ))}
      </Box>
    </Fade>
  );

  const renderPreviewStep = () => (
    <Fade in timeout={400}>
      <Box>
        <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 3 }}>
          <Typography variant="h5" fontWeight={600}>Preview</Typography>
          {generationMeta && (
            <Stack direction="row" spacing={1}>
              <Chip label={`${generationMeta.time}ms`} size="small" variant="outlined" />
              <Chip label={`~${generationMeta.tokens} tokens`} size="small" variant="outlined" />
              <Chip label={generationMeta.model} size="small" color="primary" variant="outlined" />
            </Stack>
          )}
        </Box>

        {assessment && (
          <>
            <Paper variant="outlined" sx={{ p: 3, mb: 3 }}>
              <Typography variant="h6" fontWeight={600}>{assessment.title}</Typography>
              <Typography variant="body2" color="text.secondary" sx={{ mt: 1 }}>{assessment.description}</Typography>
              <Stack direction="row" spacing={1} sx={{ mt: 2 }}>
                <Chip label={`${assessment.sections.length} sections`} size="small" />
                <Chip label={`${assessment.sections.reduce((sum: number, s: Section) => sum + s.questions.length, 0)} questions`} size="small" />
                <Chip label={`${assessment.sections[0]?.questions[0]?.rubricLevels.length || 0} rubric levels`} size="small" />
              </Stack>
            </Paper>

            {assessment.sections.map((section: Section, sIdx: number) => (
              <Accordion key={section.id} defaultExpanded={sIdx === 0}>
                <AccordionSummary expandIcon={<ExpandMoreIcon />}>
                  <Typography fontWeight={600}>{section.title}</Typography>
                  <Chip label={`${section.questions.length}Q`} size="small" sx={{ ml: 1 }} />
                </AccordionSummary>
                <AccordionDetails>
                  <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>{section.description}</Typography>
                  {section.questions.map((q: Question, qIdx: number) => (
                    <Card key={q.id} variant="outlined" sx={{ mb: 1 }}>
                      <CardContent sx={{ py: 1.5, '&:last-child': { pb: 1.5 } }}>
                        <Typography variant="body2">
                          <strong>Q{qIdx + 1}.</strong> {q.text}
                        </Typography>
                        <Stack direction="row" spacing={0.5} sx={{ mt: 1 }}>
                          {q.rubricLevels.map(r => (
                            <Chip key={r.level} label={r.label} size="small" variant="outlined"
                              sx={{ fontSize: '0.7rem' }} />
                          ))}
                        </Stack>
                      </CardContent>
                    </Card>
                  ))}
                </AccordionDetails>
              </Accordion>
            ))}
          </>
        )}
      </Box>
    </Fade>
  );

  const renderRefineStep = () => (
    <Fade in timeout={400}>
      <Box>
        <Typography variant="h5" fontWeight={600} gutterBottom>Refine your assessment</Typography>
        <Typography variant="body2" color="text.secondary" sx={{ mb: 3 }}>
          Edit section titles, question text, or remove items before saving.
        </Typography>

        {assessment && (
          <>
            <Paper variant="outlined" sx={{ p: 3, mb: 3 }}>
              <TextField fullWidth label="Assessment Title" value={assessment.title}
                onChange={e => setAssessment({ ...assessment, title: e.target.value, name: e.target.value })}
                sx={{ mb: 2 }} />
              <TextField fullWidth multiline minRows={2} label="Description" value={assessment.description}
                onChange={e => setAssessment({ ...assessment, description: e.target.value })} />
            </Paper>

            {assessment.sections.map((section: Section, sIdx: number) => (
              <Paper key={section.id} variant="outlined" sx={{ p: 2, mb: 2 }}>
                <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mb: 2 }}>
                  <TextField fullWidth size="small" label={`Section ${sIdx + 1} Title`} value={section.title}
                    onChange={e => updateSectionTitle(sIdx, e.target.value)} />
                  <IconButton color="error" size="small" onClick={() => deleteSection(sIdx)}
                    disabled={assessment.sections.length <= 1}>
                    <DeleteOutlineIcon fontSize="small" />
                  </IconButton>
                </Box>
                <TextField fullWidth size="small" label="Section Description" value={section.description}
                  onChange={e => updateSectionDescription(sIdx, e.target.value)} sx={{ mb: 2 }} />

                <Divider sx={{ mb: 1 }} />

                {section.questions.map((q: Question, qIdx: number) => (
                  <Box key={q.id} sx={{ display: 'flex', alignItems: 'center', gap: 1, mb: 1 }}>
                    <Typography variant="body2" sx={{ minWidth: 30, color: 'text.secondary' }}>
                      Q{qIdx + 1}
                    </Typography>
                    <TextField fullWidth size="small" value={q.text}
                      onChange={e => updateQuestionText(sIdx, qIdx, e.target.value)} />
                    <IconButton color="error" size="small" onClick={() => deleteQuestion(sIdx, qIdx)}
                      disabled={section.questions.length <= 1}>
                      <DeleteOutlineIcon fontSize="small" />
                    </IconButton>
                  </Box>
                ))}

                <Button size="small" startIcon={<AddIcon />} onClick={() => addQuestion(sIdx)} sx={{ mt: 1 }}>
                  Add Question
                </Button>
              </Paper>
            ))}
          </>
        )}
      </Box>
    </Fade>
  );

  const renderSaveStep = () => (
    <Fade in timeout={400}>
      <Box sx={{ textAlign: 'center', py: 6 }}>
        {saveSuccess ? (
          <>
            <CheckCircleOutlineIcon sx={{ fontSize: 64, color: 'success.main', mb: 2 }} />
            <Typography variant="h5" fontWeight={600} gutterBottom>Assessment saved!</Typography>
            <Typography variant="body2" color="text.secondary">
              Redirecting to Authoring Toolkit…
            </Typography>
          </>
        ) : (
          <>
            <Typography variant="h5" fontWeight={600} gutterBottom>Save as draft</Typography>
            <Typography variant="body2" color="text.secondary" sx={{ mb: 3 }}>
              This will import the generated assessment as a draft type.
              You can continue editing in the Authoring Toolkit.
            </Typography>

            {assessment && (
              <Paper variant="outlined" sx={{ p: 3, mb: 3, textAlign: 'left', maxWidth: 500, mx: 'auto' }}>
                <Typography variant="subtitle2" fontWeight={600}>{assessment.title}</Typography>
                <Typography variant="body2" color="text.secondary" sx={{ mt: 0.5 }}>{assessment.description}</Typography>
                <Stack direction="row" spacing={1} sx={{ mt: 2 }}>
                  <Chip label={`${assessment.sections.length} sections`} size="small" />
                  <Chip label={`${assessment.sections.reduce((sum: number, s: Section) => sum + s.questions.length, 0)} questions`} size="small" />
                </Stack>
              </Paper>
            )}

            {saveError && (
              <Alert severity="error" sx={{ mb: 2, maxWidth: 500, mx: 'auto' }}>
                {saveError}
              </Alert>
            )}

            <Button variant="contained" size="large" startIcon={<SaveIcon />}
              onClick={handleSave} disabled={isSaving}>
              {isSaving ? 'Saving…' : 'Save as Draft'}
            </Button>
          </>
        )}
      </Box>
    </Fade>
  );

  const stepRenderers = [renderPromptStep, renderGeneratingStep, renderPreviewStep, renderRefineStep, renderSaveStep];

  // ── Layout ───────────────────────────────────────────────────────────────

  return (
    <Box sx={{ maxWidth: 900, mx: 'auto', py: 4, px: { xs: 2, sm: 3 } }}>
      {/* Header */}
      <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5, mb: 4 }}>
        <AutoAwesomeIcon sx={{ fontSize: 32, color: tokens.colors.primary }} />
        <Box>
          <Typography variant="h4" fontWeight={700}>AI Assessment Creator</Typography>
          <Typography variant="body2" color="text.secondary">
            Generate a complete assessment type from a natural-language description
          </Typography>
        </Box>
      </Box>

      {/* Stepper */}
      <Stepper activeStep={activeStep} sx={{ mb: 4 }}>
        {STEPS.map(label => (
          <Step key={label}>
            <StepLabel>{label}</StepLabel>
          </Step>
        ))}
      </Stepper>

      {/* Step content */}
      <Box sx={{ minHeight: 400 }}>
        {stepRenderers[activeStep]?.()}
      </Box>

      {/* Navigation */}
      {activeStep !== 1 && (
        <Box sx={{ display: 'flex', justifyContent: 'space-between', mt: 4, pt: 2, borderTop: 1, borderColor: 'divider' }}>
          <Button startIcon={<ArrowBackIcon />}
            disabled={activeStep === 0}
            onClick={() => {
              if (activeStep === 2) setActiveStep(0);
              else setActiveStep(prev => prev - 1);
            }}>
            {activeStep === 2 ? 'Start Over' : 'Back'}
          </Button>

          <Stack direction="row" spacing={1}>
            {activeStep === 0 && (
              <Button variant="outlined" startIcon={<RestartAltIcon />}
                onClick={() => { setPrompt(''); setSectionCount(3); setQuestionsPerSection(4); setRubricLevels(5); }}>
                Reset
              </Button>
            )}
            {activeStep === 2 && (
              <Button variant="contained" endIcon={<EditIcon />} onClick={() => setActiveStep(3)}>
                Refine
              </Button>
            )}
            {activeStep === 3 && (
              <Button variant="contained" endIcon={<ArrowForwardIcon />} onClick={() => setActiveStep(4)}>
                Continue to Save
              </Button>
            )}
          </Stack>
        </Box>
      )}
    </Box>
  );
}
