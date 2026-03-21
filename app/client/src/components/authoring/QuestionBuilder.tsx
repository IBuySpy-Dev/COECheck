import { useCallback } from 'react';
import {
  Box, Typography, TextField, IconButton, Button,
  Switch, FormControlLabel, Paper, Tooltip, Divider,
} from '@mui/material';
import AddIcon from '@mui/icons-material/Add';
import DeleteOutlineIcon from '@mui/icons-material/DeleteOutline';
import ArrowUpwardIcon from '@mui/icons-material/ArrowUpward';
import ArrowDownwardIcon from '@mui/icons-material/ArrowDownward';
import HelpOutlineIcon from '@mui/icons-material/HelpOutline';
import { tokens } from '@/theme/theme';
import type { AuthoringQuestion, AuthoringSection } from './types';
import { createQuestion } from './types';
import RubricLevelEditor from './RubricLevelEditor';

interface QuestionBuilderProps {
  section: AuthoringSection;
  onSectionChange: (section: AuthoringSection) => void;
}

export default function QuestionBuilder({ section, onSectionChange }: QuestionBuilderProps) {
  const { questions } = section;

  const updateQuestions = useCallback((updated: AuthoringQuestion[]) => {
    onSectionChange({ ...section, questions: updated });
  }, [section, onSectionChange]);

  const handleAddQuestion = useCallback(() => {
    updateQuestions([...questions, createQuestion()]);
  }, [questions, updateQuestions]);

  const handleRemoveQuestion = useCallback((id: string) => {
    updateQuestions(questions.filter(q => q.id !== id));
  }, [questions, updateQuestions]);

  const handleMoveQuestion = useCallback((index: number, direction: 'up' | 'down') => {
    const newIndex = direction === 'up' ? index - 1 : index + 1;
    if (newIndex < 0 || newIndex >= questions.length) return;
    const updated = [...questions];
    const a = updated[index]!;
    const b = updated[newIndex]!;
    updated[index] = b;
    updated[newIndex] = a;
    updateQuestions(updated);
  }, [questions, updateQuestions]);

  const handleQuestionChange = useCallback((id: string, field: keyof AuthoringQuestion, value: unknown) => {
    updateQuestions(
      questions.map(q => q.id === id ? { ...q, [field]: value } : q)
    );
  }, [questions, updateQuestions]);

  return (
    <Box>
      <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 2 }}>
        <Box>
          <Typography variant="h6" fontWeight={600}>
            {section.title || 'Untitled Section'}
          </Typography>
          <Typography variant="body2" color="text.secondary">
            {questions.length} question{questions.length !== 1 ? 's' : ''}
          </Typography>
        </Box>
        <Button
          startIcon={<AddIcon />}
          variant="outlined"
          size="small"
          onClick={handleAddQuestion}
        >
          Add Question
        </Button>
      </Box>

      {questions.length === 0 ? (
        <Paper
          elevation={0}
          sx={{
            p: 4,
            textAlign: 'center',
            border: `2px dashed ${tokens.colors.outlineVariant}`,
            borderRadius: 2,
          }}
        >
          <HelpOutlineIcon sx={{ fontSize: 48, color: tokens.colors.outline, mb: 1 }} />
          <Typography variant="body1" color="text.secondary" sx={{ mb: 1 }}>
            No questions in this section
          </Typography>
          <Button startIcon={<AddIcon />} onClick={handleAddQuestion}>
            Add First Question
          </Button>
        </Paper>
      ) : (
        questions.map((question, index) => (
          <Paper
            key={question.id}
            elevation={0}
            sx={{
              p: 2.5,
              mb: 2,
              border: `1px solid ${tokens.colors.outlineVariant}`,
              borderRadius: 2,
            }}
          >
            {/* Question header with reorder + delete */}
            <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 2 }}>
              <Typography variant="subtitle2" color="text.secondary">
                Question {index + 1}
              </Typography>
              <Box sx={{ display: 'flex', gap: 0.5 }}>
                <Tooltip title="Move up">
                  <span>
                    <IconButton
                      size="small"
                      disabled={index === 0}
                      onClick={() => handleMoveQuestion(index, 'up')}
                      aria-label="Move question up"
                    >
                      <ArrowUpwardIcon fontSize="small" />
                    </IconButton>
                  </span>
                </Tooltip>
                <Tooltip title="Move down">
                  <span>
                    <IconButton
                      size="small"
                      disabled={index === questions.length - 1}
                      onClick={() => handleMoveQuestion(index, 'down')}
                      aria-label="Move question down"
                    >
                      <ArrowDownwardIcon fontSize="small" />
                    </IconButton>
                  </span>
                </Tooltip>
                <Tooltip title="Remove question">
                  <IconButton
                    size="small"
                    color="error"
                    onClick={() => handleRemoveQuestion(question.id)}
                    aria-label="Remove question"
                  >
                    <DeleteOutlineIcon fontSize="small" />
                  </IconButton>
                </Tooltip>
              </Box>
            </Box>

            {/* Question fields */}
            <TextField
              label="Question Title"
              fullWidth
              size="small"
              value={question.title}
              onChange={e => handleQuestionChange(question.id, 'title', e.target.value)}
              sx={{ mb: 1.5 }}
            />
            <TextField
              label="Description"
              fullWidth
              size="small"
              multiline
              rows={2}
              value={question.description}
              onChange={e => handleQuestionChange(question.id, 'description', e.target.value)}
              sx={{ mb: 1.5 }}
            />
            <TextField
              label="Help Text"
              fullWidth
              size="small"
              value={question.helpText}
              onChange={e => handleQuestionChange(question.id, 'helpText', e.target.value)}
              helperText="Optional guidance shown to assessment takers"
              sx={{ mb: 1 }}
            />
            <FormControlLabel
              control={
                <Switch
                  checked={question.required}
                  onChange={e => handleQuestionChange(question.id, 'required', e.target.checked)}
                  size="small"
                />
              }
              label={<Typography variant="body2">Required</Typography>}
              sx={{ mb: 1.5 }}
            />

            <Divider sx={{ my: 1.5 }} />

            {/* Rubric levels */}
            <RubricLevelEditor
              levels={question.rubricLevels}
              onLevelsChange={levels => handleQuestionChange(question.id, 'rubricLevels', levels)}
            />
          </Paper>
        ))
      )}
    </Box>
  );
}
