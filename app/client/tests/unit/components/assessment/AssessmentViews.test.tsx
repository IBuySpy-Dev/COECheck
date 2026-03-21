import { render, screen } from '@testing-library/react';
import { describe, it, expect } from 'vitest';
import { MemoryRouter } from 'react-router-dom';
import AssessmentCardView from '../../../../src/components/assessment/AssessmentCardView';
import AssessmentListView from '../../../../src/components/assessment/AssessmentListView';
import AssessmentTableView from '../../../../src/components/assessment/AssessmentTableView';
import type { Assessment } from '../../../../src/types/assessment';

const mockAssessments: Assessment[] = [
  {
    id: '1',
    title: 'Alpha Assessment',
    category: 'COE',
    status: 'in-progress',
    author: 'Alice',
    authorEmail: 'alice@test.com',
    created: '2025-01-15T00:00:00Z',
    lastUpdated: '2025-06-01T00:00:00Z',
    sections: {},
    assessmentType: 'COE Readiness',
  },
  {
    id: '2',
    title: 'Beta Assessment',
    category: 'Skills',
    status: 'completed',
    author: 'Bob',
    authorEmail: 'bob@test.com',
    created: '2025-02-10T00:00:00Z',
    lastUpdated: '2025-05-20T00:00:00Z',
    sections: {},
    assessmentType: 'Skills Assessment',
  },
];

describe('AssessmentCardView', () => {
  it('renders a card for each assessment', () => {
    render(
      <MemoryRouter>
        <AssessmentCardView assessments={mockAssessments} canEdit onView={() => {}} />
      </MemoryRouter>
    );
    expect(screen.getByText('Alpha Assessment')).toBeInTheDocument();
    expect(screen.getByText('Beta Assessment')).toBeInTheDocument();
  });

  it('shows View button for all and Continue for in-progress', () => {
    render(
      <MemoryRouter>
        <AssessmentCardView assessments={mockAssessments} canEdit onView={() => {}} />
      </MemoryRouter>
    );
    const viewButtons = screen.getAllByText('View');
    expect(viewButtons.length).toBe(2);
    const continueButtons = screen.getAllByText('Continue');
    expect(continueButtons.length).toBe(1);
  });

  it('returns null for empty array', () => {
    const { container } = render(
      <MemoryRouter>
        <AssessmentCardView assessments={[]} canEdit onView={() => {}} />
      </MemoryRouter>
    );
    expect(container.firstChild).toBeNull();
  });
});

describe('AssessmentListView', () => {
  it('renders a list item for each assessment', () => {
    render(
      <MemoryRouter>
        <AssessmentListView assessments={mockAssessments} canEdit onView={() => {}} />
      </MemoryRouter>
    );
    expect(screen.getByText('Alpha Assessment')).toBeInTheDocument();
    expect(screen.getByText('Beta Assessment')).toBeInTheDocument();
  });

  it('shows author in secondary info', () => {
    render(
      <MemoryRouter>
        <AssessmentListView assessments={mockAssessments} canEdit onView={() => {}} />
      </MemoryRouter>
    );
    expect(screen.getByText(/By: Alice/)).toBeInTheDocument();
    expect(screen.getByText(/By: Bob/)).toBeInTheDocument();
  });

  it('returns null for empty array', () => {
    const { container } = render(
      <MemoryRouter>
        <AssessmentListView assessments={[]} canEdit onView={() => {}} />
      </MemoryRouter>
    );
    expect(container.firstChild).toBeNull();
  });
});

describe('AssessmentTableView', () => {
  it('renders a table with sortable column headers', () => {
    render(
      <MemoryRouter>
        <AssessmentTableView assessments={mockAssessments} canEdit onView={() => {}} />
      </MemoryRouter>
    );
    expect(screen.getByText('Name')).toBeInTheDocument();
    expect(screen.getByText('Type')).toBeInTheDocument();
    expect(screen.getByText('Status')).toBeInTheDocument();
    expect(screen.getByText('Creator')).toBeInTheDocument();
    expect(screen.getByText('Created')).toBeInTheDocument();
    expect(screen.getByText('Last Modified')).toBeInTheDocument();
  });

  it('renders assessment data in rows', () => {
    render(
      <MemoryRouter>
        <AssessmentTableView assessments={mockAssessments} canEdit onView={() => {}} />
      </MemoryRouter>
    );
    expect(screen.getByText('Alpha Assessment')).toBeInTheDocument();
    expect(screen.getByText('Beta Assessment')).toBeInTheDocument();
    expect(screen.getByText('Alice')).toBeInTheDocument();
    expect(screen.getByText('Bob')).toBeInTheDocument();
  });

  it('returns null for empty array', () => {
    const { container } = render(
      <MemoryRouter>
        <AssessmentTableView assessments={[]} canEdit onView={() => {}} />
      </MemoryRouter>
    );
    expect(container.firstChild).toBeNull();
  });
});
