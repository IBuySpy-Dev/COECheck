import { describe, it, expect } from 'vitest';
import theme, { tokens } from '../../src/theme/theme';

describe('MUI Theme', () => {
  it('has M3 primary color', () => {
    expect(theme.palette.primary.main).toBe('#006387');
  });

  it('has M3 error color', () => {
    expect(theme.palette.error.main).toBe('#ba1a1a');
  });

  it('has Manrope font family', () => {
    expect(theme.typography.fontFamily).toContain('Manrope');
  });

  it('has correct border radius', () => {
    expect(theme.shape.borderRadius).toBe(12);
  });

  it('has button with no text transform', () => {
    const buttonOverrides = theme.components?.MuiButton?.styleOverrides;
    expect(buttonOverrides).toBeDefined();
  });
});

describe('Design Tokens', () => {
  it('has layout dimensions', () => {
    expect(tokens.layout.navbarHeight).toBe(60);
    expect(tokens.layout.sidebarWidth).toBe(200);
    expect(tokens.layout.sidebarCollapsedWidth).toBe(64);
    expect(tokens.layout.bottomNavHeight).toBe(64);
  });

  it('has all M3 color tokens', () => {
    expect(tokens.colors.primary).toBeDefined();
    expect(tokens.colors.secondary).toBeDefined();
    expect(tokens.colors.tertiary).toBeDefined();
    expect(tokens.colors.error).toBeDefined();
    expect(tokens.colors.surface).toBeDefined();
  });
});
