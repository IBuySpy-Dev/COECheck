import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, it, expect, vi } from 'vitest';
import RubricLevelEditor from '../../../src/components/authoring/RubricLevelEditor';
import { createRubricLevel } from '../../../src/components/authoring/types';

describe('RubricLevelEditor', () => {
  const defaultProps = {
    levels: [] as ReturnType<typeof createRubricLevel>[],
    onLevelsChange: vi.fn(),
  };

  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('renders empty state', () => {
    render(<RubricLevelEditor {...defaultProps} />);
    expect(screen.getByText('No rubric levels defined')).toBeInTheDocument();
  });

  it('renders levels with labels', () => {
    const levels = [
      createRubricLevel(100, 'L100'),
      createRubricLevel(200, 'L200'),
    ];
    render(<RubricLevelEditor levels={levels} onLevelsChange={vi.fn()} />);
    expect(screen.getByDisplayValue('L100')).toBeInTheDocument();
    expect(screen.getByDisplayValue('L200')).toBeInTheDocument();
  });

  it('shows visual progression indicator', () => {
    const levels = [
      createRubricLevel(100, 'L100'),
      createRubricLevel(200, 'L200'),
      createRubricLevel(300, 'L300'),
    ];
    render(<RubricLevelEditor levels={levels} onLevelsChange={vi.fn()} />);
    expect(screen.getByTestId('level-progression')).toBeInTheDocument();
  });

  it('adds a level when clicking Add Level', async () => {
    const user = userEvent.setup();
    const onLevelsChange = vi.fn();
    render(<RubricLevelEditor levels={[]} onLevelsChange={onLevelsChange} />);
    await user.click(screen.getByText('Add Level'));
    expect(onLevelsChange).toHaveBeenCalledTimes(1);
    const newLevels = onLevelsChange.mock.calls[0][0];
    expect(newLevels).toHaveLength(1);
    expect(newLevels[0].value).toBe(100);
    expect(newLevels[0].label).toBe('L100');
  });

  it('adds next level with incremented value', async () => {
    const user = userEvent.setup();
    const onLevelsChange = vi.fn();
    const levels = [createRubricLevel(100, 'L100'), createRubricLevel(200, 'L200')];
    render(<RubricLevelEditor levels={levels} onLevelsChange={onLevelsChange} />);
    await user.click(screen.getByText('Add Level'));
    const newLevels = onLevelsChange.mock.calls[0][0];
    expect(newLevels).toHaveLength(3);
    expect(newLevels[2].value).toBe(300);
  });

  it('removes a level', async () => {
    const user = userEvent.setup();
    const onLevelsChange = vi.fn();
    const levels = [createRubricLevel(100, 'L100')];
    render(<RubricLevelEditor levels={levels} onLevelsChange={onLevelsChange} />);
    const removeBtn = screen.getByLabelText('Remove level');
    await user.click(removeBtn);
    expect(onLevelsChange).toHaveBeenCalledWith([]);
  });

  it('edits level description', async () => {
    const user = userEvent.setup();
    const onLevelsChange = vi.fn();
    const levels = [createRubricLevel(100, 'L100')];
    render(<RubricLevelEditor levels={levels} onLevelsChange={onLevelsChange} />);
    const descInput = screen.getByLabelText('Description');
    await user.type(descInput, 'A');
    expect(onLevelsChange).toHaveBeenCalled();
  });

  it('can add a resource to a level', async () => {
    const user = userEvent.setup();
    const onLevelsChange = vi.fn();
    const levels = [createRubricLevel(100, 'L100')];
    render(<RubricLevelEditor levels={levels} onLevelsChange={onLevelsChange} />);
    const addResourceBtn = screen.getByLabelText('Add resource');
    await user.click(addResourceBtn);
    expect(onLevelsChange).toHaveBeenCalledTimes(1);
    const updated = onLevelsChange.mock.calls[0][0];
    expect(updated[0].resources).toHaveLength(1);
  });
});
