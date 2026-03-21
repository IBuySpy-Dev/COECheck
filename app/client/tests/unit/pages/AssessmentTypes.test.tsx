import { render, screen, waitFor } from '@testing-library/react';
import { describe, it, expect, vi } from 'vitest';
import { MemoryRouter } from 'react-router-dom';
import AssessmentTypes from '../../../src/pages/AssessmentTypes';

vi.mock('../../../src/api/types', () => ({
  assessmentTypeApi: {
    getAll: vi.fn().mockResolvedValue([
      { id: 'coecheck', title: 'COE Readiness', description: 'Test', isDefault: true, isActive: true, sections: [{ key: 'readiness', title: 'Readiness', description: '' }] },
    ]),
  },
}));

describe('AssessmentTypes', () => {
  it('renders assessment types title', async () => {
    render(<MemoryRouter><AssessmentTypes /></MemoryRouter>);
    await waitFor(() => {
      expect(screen.getByText('Assessment Types')).toBeInTheDocument();
    });
  });

  it('shows type in table', async () => {
    render(<MemoryRouter><AssessmentTypes /></MemoryRouter>);
    await waitFor(() => {
      expect(screen.getByText('COE Readiness')).toBeInTheDocument();
    });
  });

  it('shows active status chip', async () => {
    render(<MemoryRouter><AssessmentTypes /></MemoryRouter>);
    await waitFor(() => {
      expect(screen.getByText('Active')).toBeInTheDocument();
    });
  });
});
