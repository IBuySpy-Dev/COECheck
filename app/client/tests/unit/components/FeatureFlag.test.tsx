import { render, screen } from '@testing-library/react';
import { describe, it, expect, vi } from 'vitest';

let mockIsEnabled = true;
let mockLoading = false;

vi.mock('../../../src/hooks/useFeatureFlags', () => ({
  useFeatureFlags: () => ({
    isEnabled: () => mockIsEnabled,
    getStatus: () => 'ga',
    flags: [],
    loading: mockLoading,
    getDegradeMode: () => 'hide',
  }),
}));

import FeatureFlag from '../../../src/components/common/FeatureFlag';

describe('FeatureFlag', () => {
  it('renders children when flag is enabled', () => {
    mockIsEnabled = true;
    mockLoading = false;
    render(
      <FeatureFlag name="test-flag">
        <div data-testid="child">Feature content</div>
      </FeatureFlag>
    );
    expect(screen.getByTestId('child')).toBeInTheDocument();
  });

  it('hides children when flag is disabled', () => {
    mockIsEnabled = false;
    mockLoading = false;
    render(
      <FeatureFlag name="test-flag">
        <div data-testid="child">Feature content</div>
      </FeatureFlag>
    );
    expect(screen.queryByTestId('child')).not.toBeInTheDocument();
  });

  it('renders fallback when flag is disabled', () => {
    mockIsEnabled = false;
    mockLoading = false;
    render(
      <FeatureFlag name="test-flag" fallback={<div data-testid="fallback">Coming soon</div>}>
        <div data-testid="child">Feature content</div>
      </FeatureFlag>
    );
    expect(screen.queryByTestId('child')).not.toBeInTheDocument();
    expect(screen.getByTestId('fallback')).toBeInTheDocument();
  });

  it('renders nothing while loading', () => {
    mockIsEnabled = true;
    mockLoading = true;
    render(
      <FeatureFlag name="test-flag">
        <div data-testid="child">Feature content</div>
      </FeatureFlag>
    );
    expect(screen.queryByTestId('child')).not.toBeInTheDocument();
  });

  it('sets data-feature-flag attribute when enabled', () => {
    mockIsEnabled = true;
    mockLoading = false;
    render(
      <FeatureFlag name="my-feature">
        <div>content</div>
      </FeatureFlag>
    );
    expect(document.querySelector('[data-feature-flag="my-feature"]')).toBeInTheDocument();
  });
});
