import { render, screen, waitFor } from '@testing-library/react';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import App from '../../src/App';

beforeEach(() => {
  vi.restoreAllMocks();
  global.fetch = vi.fn().mockResolvedValue({
    json: () => Promise.resolve({
      auth_method: 'mock',
      aad_client_id: 'test',
      aad_tenant_id: 'test',
      env: 'development',
    }),
  });
});

describe('App', () => {
  it('renders the Home page after auth initializes', async () => {
    render(<App />);
    await waitFor(() => {
      expect(screen.getByText(/Welcome to COECheck/)).toBeInTheDocument();
    });
  });

  it('shows loading spinner before auth initializes', () => {
    global.fetch = vi.fn().mockReturnValue(new Promise(() => {}));
    render(<App />);
    expect(screen.getByRole('progressbar')).toBeInTheDocument();
  });
});
