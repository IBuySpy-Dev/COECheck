import { render, screen } from '@testing-library/react';
import { describe, it, expect } from 'vitest';
import PageTransition from '../../../src/components/common/PageTransition';

describe('PageTransition', () => {
  it('renders children', () => {
    render(
      <PageTransition>
        <p>Page content</p>
      </PageTransition>
    );
    expect(screen.getByText('Page content')).toBeInTheDocument();
  });

  it('wraps children in a div', () => {
    render(
      <PageTransition>
        <span>Inner text</span>
      </PageTransition>
    );
    const inner = screen.getByText('Inner text');
    expect(inner.closest('div')).toBeTruthy();
  });

  it('renders multiple children', () => {
    render(
      <PageTransition>
        <p>First</p>
        <p>Second</p>
      </PageTransition>
    );
    expect(screen.getByText('First')).toBeInTheDocument();
    expect(screen.getByText('Second')).toBeInTheDocument();
  });
});
