import { render, screen } from '@testing-library/react';
import { describe, it, expect } from 'vitest';
import StatusBadge from '../../../src/components/common/StatusBadge';

describe('StatusBadge', () => {
  it('renders "Preview" chip with info color for preview status', () => {
    render(<StatusBadge status="preview" />);
    const chip = screen.getByText('Preview');
    expect(chip).toBeInTheDocument();
    expect(chip.closest('.MuiChip-root')).toHaveClass('MuiChip-colorInfo');
  });

  it('renders "Experimental" chip with warning color for experimental status', () => {
    render(<StatusBadge status="experimental" />);
    const chip = screen.getByText('Experimental');
    expect(chip).toBeInTheDocument();
    expect(chip.closest('.MuiChip-root')).toHaveClass('MuiChip-colorWarning');
  });

  it('renders nothing for GA status', () => {
    const { container } = render(<StatusBadge status="ga" />);
    expect(container.firstChild).toBeNull();
  });

  it('renders nothing for hidden status', () => {
    const { container } = render(<StatusBadge status="hidden" />);
    expect(container.firstChild).toBeNull();
  });
});
