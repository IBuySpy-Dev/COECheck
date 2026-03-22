import { render, screen, fireEvent } from '@testing-library/react';
import { describe, it, expect, vi } from 'vitest';
import EmptyState from '../../../src/components/common/EmptyState';
import SearchIcon from '@mui/icons-material/Search';

describe('EmptyState', () => {
  it('renders with title', () => {
    render(<EmptyState title="No items found" />);
    expect(screen.getByText('No items found')).toBeInTheDocument();
  });

  it('renders description when provided', () => {
    render(<EmptyState title="Empty" description="Try adjusting your filters" />);
    expect(screen.getByText('Try adjusting your filters')).toBeInTheDocument();
  });

  it('does not render description when omitted', () => {
    const { container } = render(<EmptyState title="Empty" />);
    const paragraphs = container.querySelectorAll('p');
    const hasDescription = Array.from(paragraphs).some(p =>
      p.classList.contains('MuiTypography-body2') && p.textContent !== ''
    );
    expect(hasDescription).toBe(false);
  });

  it('renders action button when actionLabel and onAction are provided', () => {
    const handleAction = vi.fn();
    render(<EmptyState title="Empty" actionLabel="Create New" onAction={handleAction} />);
    const button = screen.getByRole('button', { name: 'Create New' });
    expect(button).toBeInTheDocument();
    fireEvent.click(button);
    expect(handleAction).toHaveBeenCalledOnce();
  });

  it('does not render action button when only actionLabel is provided', () => {
    render(<EmptyState title="Empty" actionLabel="Create New" />);
    expect(screen.queryByRole('button', { name: 'Create New' })).not.toBeInTheDocument();
  });

  it('renders custom icon when provided', () => {
    render(<EmptyState title="No results" icon={SearchIcon} />);
    expect(screen.getByTestId('SearchIcon')).toBeInTheDocument();
  });

  it('renders default InboxIcon when no icon specified', () => {
    render(<EmptyState title="No items" />);
    expect(screen.getByTestId('InboxIcon')).toBeInTheDocument();
  });
});
