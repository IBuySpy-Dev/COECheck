import { render, screen, waitFor } from '@testing-library/react';
import { describe, it, expect, vi } from 'vitest';
import Help from '../../../src/pages/Help';

vi.mock('../../../src/api/documentation', () => ({
  documentationApi: {
    getHelp: vi.fn().mockResolvedValue({ title: 'Help', sections: [] }),
  },
  faqApi: {
    getAll: vi.fn().mockResolvedValue([
      { id: '1', q: 'What is Milepost?', a: 'A maturity assessment tool.', order: 1 },
    ]),
  },
}));

describe('Help', () => {
  it('renders help center title', async () => {
    render(<Help />);
    await waitFor(() => {
      expect(screen.getByText('Help Center')).toBeInTheDocument();
    });
  });

  it('renders FAQ section', async () => {
    render(<Help />);
    await waitFor(() => {
      expect(screen.getByText('Frequently Asked Questions')).toBeInTheDocument();
    });
  });

  it('renders guide cards', async () => {
    render(<Help />);
    await waitFor(() => {
      expect(screen.getByText('Getting Started')).toBeInTheDocument();
      expect(screen.getByText('Understanding Scores')).toBeInTheDocument();
    });
  });
});
