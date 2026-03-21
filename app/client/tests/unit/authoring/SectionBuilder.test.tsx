import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, it, expect, vi } from 'vitest';
import SectionBuilder from '../../../src/components/authoring/SectionBuilder';
import { createSection } from '../../../src/components/authoring/types';

function makeSection(overrides: Partial<ReturnType<typeof createSection>> = {}) {
  return { ...createSection(), ...overrides };
}

describe('SectionBuilder', () => {
  const defaultProps = {
    sections: [] as ReturnType<typeof createSection>[],
    selectedSectionId: null as string | null,
    onSectionsChange: vi.fn(),
    onSelectSection: vi.fn(),
  };

  beforeEach(() => {
    vi.clearAllMocks();
  });

  // --- Rendering ---

  it('renders empty state with add button', () => {
    render(<SectionBuilder {...defaultProps} />);
    expect(screen.getByText('No sections yet')).toBeInTheDocument();
    expect(screen.getByText('Add Section')).toBeInTheDocument();
  });

  it('renders sections list', () => {
    const sections = [
      makeSection({ title: 'Planning' }),
      makeSection({ title: 'Execution' }),
    ];
    render(<SectionBuilder {...defaultProps} sections={sections} />);
    expect(screen.getByText('Planning')).toBeInTheDocument();
    expect(screen.getByText('Execution')).toBeInTheDocument();
  });

  it('shows weight total', () => {
    const sections = [
      makeSection({ title: 'A', weight: 60 }),
      makeSection({ title: 'B', weight: 40 }),
    ];
    render(<SectionBuilder {...defaultProps} sections={sections} />);
    expect(screen.getByTestId('weight-total')).toHaveTextContent('100%');
  });

  it('shows untitled label for section without title', () => {
    const sections = [makeSection({ title: '' })];
    render(<SectionBuilder {...defaultProps} sections={sections} />);
    expect(screen.getByText('Untitled Section')).toBeInTheDocument();
  });

  // --- Adding ---

  it('calls onSectionsChange when adding a section', async () => {
    const user = userEvent.setup();
    const onSectionsChange = vi.fn();
    render(<SectionBuilder {...defaultProps} onSectionsChange={onSectionsChange} />);
    await user.click(screen.getByText('Add Section'));
    expect(onSectionsChange).toHaveBeenCalledTimes(1);
    const newSections = onSectionsChange.mock.calls[0][0];
    expect(newSections).toHaveLength(1);
    expect(newSections[0]).toHaveProperty('id');
  });

  // --- Removing ---

  it('calls onSectionsChange when removing a section', async () => {
    const user = userEvent.setup();
    const section = makeSection({ title: 'Remove Me' });
    const onSectionsChange = vi.fn();
    render(
      <SectionBuilder
        {...defaultProps}
        sections={[section]}
        selectedSectionId={section.id}
        onSectionsChange={onSectionsChange}
      />
    );
    // Expand accordion to see remove button
    await user.click(screen.getByText('Remove Me'));
    const removeBtn = screen.getByLabelText('Remove section');
    await user.click(removeBtn);
    expect(onSectionsChange).toHaveBeenCalledWith([]);
  });

  // --- Reordering ---

  it('calls onSectionsChange when reordering sections', async () => {
    const user = userEvent.setup();
    const s1 = makeSection({ title: 'First' });
    const s2 = makeSection({ title: 'Second' });
    const onSectionsChange = vi.fn();
    render(
      <SectionBuilder
        {...defaultProps}
        sections={[s1, s2]}
        selectedSectionId={s2.id}
        onSectionsChange={onSectionsChange}
      />
    );
    // Expand second section
    await user.click(screen.getByText('Second'));
    const moveUpBtns = screen.getAllByLabelText('Move section up');
    // Click the enabled "Move up" button (the second section's)
    const enabledBtn = moveUpBtns.find(btn => !btn.hasAttribute('disabled') && !(btn as HTMLButtonElement).disabled);
    expect(enabledBtn).toBeDefined();
    await user.click(enabledBtn!);
    expect(onSectionsChange).toHaveBeenCalled();
    const reordered = onSectionsChange.mock.calls[0][0];
    expect(reordered[0].title).toBe('Second');
    expect(reordered[1].title).toBe('First');
  });

  // --- Weight indicator ---

  it('shows remaining weight when under 100%', () => {
    const sections = [makeSection({ weight: 30 })];
    render(<SectionBuilder {...defaultProps} sections={sections} />);
    expect(screen.getByText('70% remaining')).toBeInTheDocument();
  });

  it('shows excess warning when weight exceeds 100%', () => {
    const sections = [
      makeSection({ weight: 60 }),
      makeSection({ weight: 50 }),
    ];
    render(<SectionBuilder {...defaultProps} sections={sections} />);
    expect(screen.getByText('Weights exceed 100%')).toBeInTheDocument();
  });
});
