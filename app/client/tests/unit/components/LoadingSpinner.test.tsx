import { render, screen } from '@testing-library/react';
import { describe, it, expect } from 'vitest';
import LoadingSpinner from '../../../src/components/common/LoadingSpinner';

describe('LoadingSpinner', () => {
  it('renders with default "Loading..." message', () => {
    render(<LoadingSpinner />);
    expect(screen.getByText('Loading...')).toBeInTheDocument();
  });

  it('renders with custom message', () => {
    render(<LoadingSpinner message="Fetching assessments..." />);
    expect(screen.getByText('Fetching assessments...')).toBeInTheDocument();
  });

  it('has role="status" for accessibility', () => {
    render(<LoadingSpinner />);
    expect(screen.getByRole('status')).toBeInTheDocument();
  });

  it('sets aria-busy on the status element', () => {
    render(<LoadingSpinner />);
    expect(screen.getByRole('status')).toHaveAttribute('aria-busy', 'true');
  });

  it('renders a progress indicator', () => {
    render(<LoadingSpinner />);
    // CircularProgress has aria-hidden="true" so use hidden option
    expect(screen.getByRole('progressbar', { hidden: true })).toBeInTheDocument();
  });

  it('renders with default props without crashing', () => {
    const { container } = render(<LoadingSpinner />);
    expect(container.firstChild).toBeTruthy();
  });

  it('renders with fullPage prop without crashing', () => {
    const { container } = render(<LoadingSpinner fullPage />);
    expect(container.firstChild).toBeTruthy();
  });
});
