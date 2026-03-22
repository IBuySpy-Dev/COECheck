import { render, screen } from '@testing-library/react';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { MemoryRouter } from 'react-router-dom';
import AppLayout from '../../../src/components/layout/AppLayout';

// Mock child layout components to isolate AppLayout tests
vi.mock('../../../src/components/layout/TopNav', () => ({
  default: ({ onToggleSidebar }: { onToggleSidebar: () => void }) => (
    <div data-testid="top-nav">
      <button onClick={onToggleSidebar}>Toggle</button>
    </div>
  ),
}));

vi.mock('../../../src/components/layout/Sidebar', () => ({
  default: (props: { open: boolean; collapsed: boolean; isMobile: boolean }) => (
    <div data-testid="sidebar" data-open={props.open} data-collapsed={props.collapsed} />
  ),
}));

vi.mock('../../../src/components/layout/BottomNav', () => ({
  default: () => <div data-testid="bottom-nav" />,
}));

vi.mock('../../../src/components/layout/Footer', () => ({
  default: () => <div data-testid="footer" />,
}));

// Mock useMediaQuery to control mobile/desktop
let mockIsMobile = false;
vi.mock('@mui/material', async () => {
  const actual = await vi.importActual<typeof import('@mui/material')>('@mui/material');
  return {
    ...actual,
    useMediaQuery: () => mockIsMobile,
  };
});

describe('AppLayout', () => {
  beforeEach(() => {
    mockIsMobile = false;
    localStorage.clear();
  });

  it('renders children inside main content', () => {
    render(
      <MemoryRouter>
        <AppLayout>
          <div>Page Content</div>
        </AppLayout>
      </MemoryRouter>
    );
    expect(screen.getByText('Page Content')).toBeInTheDocument();
  });

  it('renders TopNav', () => {
    render(
      <MemoryRouter>
        <AppLayout>
          <div>Content</div>
        </AppLayout>
      </MemoryRouter>
    );
    expect(screen.getByTestId('top-nav')).toBeInTheDocument();
  });

  it('renders Sidebar', () => {
    render(
      <MemoryRouter>
        <AppLayout>
          <div>Content</div>
        </AppLayout>
      </MemoryRouter>
    );
    expect(screen.getByTestId('sidebar')).toBeInTheDocument();
  });

  it('renders Footer on desktop', () => {
    mockIsMobile = false;
    render(
      <MemoryRouter>
        <AppLayout>
          <div>Content</div>
        </AppLayout>
      </MemoryRouter>
    );
    expect(screen.getByTestId('footer')).toBeInTheDocument();
  });

  it('renders BottomNav on mobile instead of Footer', () => {
    mockIsMobile = true;
    render(
      <MemoryRouter>
        <AppLayout>
          <div>Content</div>
        </AppLayout>
      </MemoryRouter>
    );
    expect(screen.getByTestId('bottom-nav')).toBeInTheDocument();
    expect(screen.queryByTestId('footer')).not.toBeInTheDocument();
  });

  it('has a skip-to-content link for accessibility', () => {
    render(
      <MemoryRouter>
        <AppLayout>
          <div>Content</div>
        </AppLayout>
      </MemoryRouter>
    );
    expect(screen.getByText('Skip to main content')).toBeInTheDocument();
  });

  it('has a main content area with id="main-content"', () => {
    render(
      <MemoryRouter>
        <AppLayout>
          <div>Content</div>
        </AppLayout>
      </MemoryRouter>
    );
    expect(document.getElementById('main-content')).toBeInTheDocument();
  });
});
