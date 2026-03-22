import { render, screen, fireEvent } from '@testing-library/react';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import AssessmentPagination from '../../../../src/components/assessment/AssessmentPagination';

describe('AssessmentPagination', () => {
  let onPageChange: ReturnType<typeof vi.fn>;
  let onPageSizeChange: ReturnType<typeof vi.fn>;

  beforeEach(() => {
    onPageChange = vi.fn();
    onPageSizeChange = vi.fn();
    localStorage.clear();
  });

  it('renders pagination with correct total count', () => {
    render(
      <AssessmentPagination
        totalCount={42}
        page={0}
        pageSize={10}
        onPageChange={onPageChange}
        onPageSizeChange={onPageSizeChange}
      />
    );
    expect(screen.getByText(/1–10 of 42/)).toBeInTheDocument();
  });

  it('calls onPageChange when next page button is clicked', () => {
    render(
      <AssessmentPagination
        totalCount={42}
        page={0}
        pageSize={10}
        onPageChange={onPageChange}
        onPageSizeChange={onPageSizeChange}
      />
    );
    const nextButton = screen.getByRole('button', { name: /next page/i });
    fireEvent.click(nextButton);
    expect(onPageChange).toHaveBeenCalledWith(1);
  });

  it('persists page size to localStorage on change', () => {
    render(
      <AssessmentPagination
        totalCount={42}
        page={0}
        pageSize={10}
        onPageChange={onPageChange}
        onPageSizeChange={onPageSizeChange}
      />
    );
    const select = screen.getByRole('combobox', { name: /per page/i });
    fireEvent.mouseDown(select);
    const option25 = screen.getByRole('option', { name: '25' });
    fireEvent.click(option25);
    expect(onPageSizeChange).toHaveBeenCalledWith(25);
    expect(localStorage.getItem('nextrung_pageSize')).toBe('25');
  });
});
