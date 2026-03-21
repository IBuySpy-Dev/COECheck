import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import AssessmentFilters from '../../../../src/components/assessment/AssessmentFilters';
import type { FilterState } from '../../../../src/components/assessment/AssessmentFilters';

describe('AssessmentFilters', () => {
  let onChange: ReturnType<typeof vi.fn>;
  const defaultFilters: FilterState = {
    search: '',
    status: 'all',
    type: 'all',
    sortBy: 'lastUpdated',
  };
  const types = ['COE Readiness', 'Skills Assessment'];

  beforeEach(() => {
    onChange = vi.fn();
  });

  it('renders search field and filter dropdowns', () => {
    render(<AssessmentFilters filters={defaultFilters} onChange={onChange} availableTypes={types} />);
    expect(screen.getByPlaceholderText('Search assessments...')).toBeInTheDocument();
    // MUI Select renders labels in multiple places; check they exist
    expect(screen.getAllByText('Status').length).toBeGreaterThan(0);
    expect(screen.getAllByText('Type').length).toBeGreaterThan(0);
    expect(screen.getAllByText('Sort By').length).toBeGreaterThan(0);
  });

  it('debounces search input and calls onChange', async () => {
    render(<AssessmentFilters filters={defaultFilters} onChange={onChange} availableTypes={types} />);
    const searchInput = screen.getByPlaceholderText('Search assessments...');
    fireEvent.change(searchInput, { target: { value: 'test query' } });

    await waitFor(() => {
      expect(onChange).toHaveBeenCalledWith(expect.objectContaining({ search: 'test query' }));
    }, { timeout: 500 });
  });

  it('calls onChange when status filter changes', async () => {
    const { container } = render(<AssessmentFilters filters={defaultFilters} onChange={onChange} availableTypes={types} />);
    // MUI Select - find the Status select and open it
    const selects = container.querySelectorAll('[role="combobox"]');
    const statusSelect = selects[0] as HTMLElement;
    if (statusSelect) {
      fireEvent.mouseDown(statusSelect);
      await waitFor(() => {
        const option = screen.getByRole('option', { name: 'Draft' });
        fireEvent.click(option);
      });
      expect(onChange).toHaveBeenCalledWith(expect.objectContaining({ status: 'draft' }));
    }
  });

  it('hides type filter when no types are available', () => {
    render(<AssessmentFilters filters={defaultFilters} onChange={onChange} availableTypes={[]} />);
    // Status and Sort By should still be visible, but Type should not
    const allText = screen.queryAllByText('Type');
    expect(allText.length).toBe(0);
  });
});
