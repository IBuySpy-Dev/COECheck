import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, it, expect, vi } from 'vitest';
import QuestionBuilder from '../../../src/components/authoring/QuestionBuilder';
import { createSection, createQuestion } from '../../../src/components/authoring/types';
import type { AuthoringSection } from '../../../src/components/authoring/types';

function makeSection(overrides: Partial<AuthoringSection> = {}): AuthoringSection {
  return { ...createSection(), title: 'Test Section', ...overrides };
}

describe('QuestionBuilder', () => {
  const defaultProps = {
    section: makeSection(),
    onSectionChange: vi.fn(),
  };

  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('renders empty state with add button', () => {
    render(<QuestionBuilder {...defaultProps} />);
    expect(screen.getByText('No questions in this section')).toBeInTheDocument();
    expect(screen.getByText('Add First Question')).toBeInTheDocument();
  });

  it('renders section title and question count', () => {
    const section = makeSection({ questions: [createQuestion()] });
    render(<QuestionBuilder {...defaultProps} section={section} />);
    expect(screen.getByText('Test Section')).toBeInTheDocument();
    expect(screen.getByText('1 question')).toBeInTheDocument();
  });

  it('adds a question when clicking Add Question', async () => {
    const user = userEvent.setup();
    const onSectionChange = vi.fn();
    render(<QuestionBuilder section={makeSection()} onSectionChange={onSectionChange} />);
    await user.click(screen.getByText('Add Question'));
    expect(onSectionChange).toHaveBeenCalledTimes(1);
    const updated = onSectionChange.mock.calls[0][0] as AuthoringSection;
    expect(updated.questions).toHaveLength(1);
    // Should have default rubric levels
    expect(updated.questions[0].rubricLevels).toHaveLength(4);
  });

  it('renders question fields', () => {
    const question = { ...createQuestion(), title: 'My Question', description: 'Details' };
    const section = makeSection({ questions: [question] });
    render(<QuestionBuilder section={section} onSectionChange={vi.fn()} />);
    expect(screen.getByDisplayValue('My Question')).toBeInTheDocument();
    expect(screen.getByDisplayValue('Details')).toBeInTheDocument();
  });

  it('updates question title on input change', async () => {
    const user = userEvent.setup();
    const onSectionChange = vi.fn();
    const question = createQuestion();
    const section = makeSection({ questions: [question] });
    render(<QuestionBuilder section={section} onSectionChange={onSectionChange} />);
    const titleInput = screen.getByLabelText('Question Title');
    await user.type(titleInput, 'New Title');
    expect(onSectionChange).toHaveBeenCalled();
  });

  it('removes a question when clicking remove', async () => {
    const user = userEvent.setup();
    const onSectionChange = vi.fn();
    const q1 = createQuestion();
    const q2 = createQuestion();
    const section = makeSection({ questions: [q1, q2] });
    render(<QuestionBuilder section={section} onSectionChange={onSectionChange} />);
    const removeBtns = screen.getAllByLabelText('Remove question');
    await user.click(removeBtns[0]);
    expect(onSectionChange).toHaveBeenCalledTimes(1);
    const updated = onSectionChange.mock.calls[0][0] as AuthoringSection;
    expect(updated.questions).toHaveLength(1);
    expect(updated.questions[0].id).toBe(q2.id);
  });

  it('shows required toggle', () => {
    const question = createQuestion();
    const section = makeSection({ questions: [question] });
    render(<QuestionBuilder section={section} onSectionChange={vi.fn()} />);
    expect(screen.getByText('Required')).toBeInTheDocument();
  });
});
