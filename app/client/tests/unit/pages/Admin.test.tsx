import { render, screen, waitFor } from '@testing-library/react';
import { describe, it, expect, vi } from 'vitest';
import { MemoryRouter } from 'react-router-dom';
import Admin from '../../../src/pages/Admin';

vi.mock('../../../src/api/assessments', () => ({
  assessmentApi: { getAll: vi.fn().mockResolvedValue([]) },
}));

vi.mock('../../../src/api/types', () => ({
  assessmentTypeApi: { getAll: vi.fn().mockResolvedValue([]) },
}));

describe('Admin', () => {
  it('renders admin panel title', async () => {
    render(<MemoryRouter><Admin /></MemoryRouter>);
    await waitFor(() => {
      expect(screen.getByText('Admin Panel')).toBeInTheDocument();
    });
  });

  it('shows assessment types card', async () => {
    render(<MemoryRouter><Admin /></MemoryRouter>);
    await waitFor(() => {
      expect(screen.getByText('Assessment Types')).toBeInTheDocument();
    });
  });
});
