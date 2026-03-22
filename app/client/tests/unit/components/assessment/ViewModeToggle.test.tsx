import { render, screen, fireEvent } from '@testing-library/react';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import ViewModeToggle from '../../../../src/components/assessment/ViewModeToggle';

describe('ViewModeToggle', () => {
  let onChange: ReturnType<typeof vi.fn>;

  beforeEach(() => {
    onChange = vi.fn();
    localStorage.clear();
  });

  it('renders all three view mode buttons', () => {
    render(<ViewModeToggle value="card" onChange={onChange} />);
    expect(screen.getByRole('button', { name: /card view/i })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /list view/i })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /table view/i })).toBeInTheDocument();
  });

  it('highlights the active view mode', () => {
    render(<ViewModeToggle value="list" onChange={onChange} />);
    const listBtn = screen.getByRole('button', { name: /list view/i });
    expect(listBtn).toHaveAttribute('aria-pressed', 'true');
  });

  it('calls onChange when a different mode is clicked', () => {
    render(<ViewModeToggle value="card" onChange={onChange} />);
    fireEvent.click(screen.getByRole('button', { name: /table view/i }));
    expect(onChange).toHaveBeenCalledWith('table');
  });

  it('persists selection to localStorage', () => {
    render(<ViewModeToggle value="card" onChange={onChange} />);
    fireEvent.click(screen.getByRole('button', { name: /list view/i }));
    expect(localStorage.getItem('nextrung_viewMode')).toBe('list');
  });

  it('does not call onChange when clicking the already-active mode', () => {
    render(<ViewModeToggle value="card" onChange={onChange} />);
    fireEvent.click(screen.getByRole('button', { name: /card view/i }));
    expect(onChange).not.toHaveBeenCalled();
  });
});
