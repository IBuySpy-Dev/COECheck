// =============================================================================
// New UI Integration — Design Tokens Unit Tests
// Validates the M3 design system is properly defined and backward-compatible
// =============================================================================
const fs = require('fs');
const path = require('path');

describe('Design Tokens (_design-tokens.scss)', () => {
  let tokenFileContent;

  beforeAll(() => {
    const tokenPath = path.resolve(__dirname, '../../app/public/stylesheets/_design-tokens.scss');
    tokenFileContent = fs.readFileSync(tokenPath, 'utf-8');
  });

  // -------------------------------------------------------------------------
  // M3 Color Palette
  // -------------------------------------------------------------------------
  describe('M3 Color Palette', () => {
    const requiredColors = [
      // Primary
      ['--m3-primary', '#006387'],
      ['--m3-primary-container', '#007da9'],
      ['--m3-on-primary', '#ffffff'],
      ['--m3-on-primary-container', '#fcfcff'],
      ['--m3-primary-fixed', '#c4e7ff'],
      ['--m3-primary-fixed-dim', '#7cd0ff'],
      ['--m3-inverse-primary', '#7cd0ff'],
      // Secondary
      ['--m3-secondary', '#196584'],
      ['--m3-secondary-container', '#99dafd'],
      ['--m3-on-secondary-container', '#11617f'],
      // Tertiary
      ['--m3-tertiary', '#815200'],
      ['--m3-tertiary-container', '#a26800'],
      ['--m3-tertiary-fixed-dim', '#ffb95a'],
      // Error
      ['--m3-error', '#ba1a1a'],
      ['--m3-error-container', '#ffdad6'],
      // Surfaces
      ['--m3-background', '#f7f9ff'],
      ['--m3-surface', '#f7f9ff'],
      ['--m3-surface-container-lowest', '#ffffff'],
      ['--m3-surface-container-low', '#f1f4fa'],
      ['--m3-surface-container', '#ebeef4'],
      ['--m3-surface-container-high', '#e5e8ee'],
      ['--m3-on-surface', '#181c20'],
      ['--m3-on-surface-variant', '#3e484f'],
      // Outline
      ['--m3-outline', '#6f7880'],
      ['--m3-outline-variant', '#bec8d0'],
    ];

    test.each(requiredColors)('should define %s with value %s', (token, value) => {
      expect(tokenFileContent).toContain(token);
      expect(tokenFileContent).toContain(value);
    });
  });

  // -------------------------------------------------------------------------
  // Brand Tokens
  // -------------------------------------------------------------------------
  describe('Brand Tokens', () => {
    test('should define brand gradient', () => {
      expect(tokenFileContent).toContain('--brand-gradient');
      expect(tokenFileContent).toContain('linear-gradient(135deg');
    });

    test('should define brand CTA gradient', () => {
      expect(tokenFileContent).toContain('--brand-gradient-cta');
      expect(tokenFileContent).toContain('#1892c3');
      expect(tokenFileContent).toContain('#0d5f7d');
    });

    test('should define semantic color aliases', () => {
      expect(tokenFileContent).toContain('--color-success: #30b28a');
      expect(tokenFileContent).toContain('--color-danger: #c1422d');
      expect(tokenFileContent).toContain('--color-warning');
      expect(tokenFileContent).toContain('--color-info');
    });

    test('should define score color tokens', () => {
      expect(tokenFileContent).toContain('--score-high');
      expect(tokenFileContent).toContain('--score-medium');
      expect(tokenFileContent).toContain('--score-low');
      expect(tokenFileContent).toContain('--score-none');
    });
  });

  // -------------------------------------------------------------------------
  // Typography System
  // -------------------------------------------------------------------------
  describe('Typography', () => {
    test('should define Manrope as headline font', () => {
      expect(tokenFileContent).toContain('--font-headline');
      expect(tokenFileContent).toContain("'Manrope'");
    });

    test('should define Inter as body font', () => {
      expect(tokenFileContent).toContain('--font-body');
      expect(tokenFileContent).toContain("'Inter'");
    });

    test('should define Inter as label font', () => {
      expect(tokenFileContent).toContain('--font-label');
      expect(tokenFileContent).toContain("'Inter'");
    });

    test('should include Segoe UI as fallback in all font stacks', () => {
      // All three font stacks should have Segoe UI fallback
      const manropeMatch = tokenFileContent.match(/--font-headline:.*?;/s);
      const interMatch = tokenFileContent.match(/--font-body:.*?;/s);
      expect(manropeMatch?.[0]).toContain('Segoe UI');
      expect(interMatch?.[0]).toContain('Segoe UI');
    });

    const fontSizes = [
      '--text-display-lg',
      '--text-headline-lg',
      '--text-headline-md',
      '--text-headline-sm',
      '--text-title-lg',
      '--text-body-lg',
      '--text-body-md',
      '--text-label-lg',
      '--text-label-md',
      '--text-label-sm',
    ];

    test.each(fontSizes)('should define font size token %s', (token) => {
      expect(tokenFileContent).toContain(token);
    });

    test('should define letter-spacing tokens for editorial typography', () => {
      expect(tokenFileContent).toContain('--tracking-tighter: -0.02em');
      expect(tokenFileContent).toContain('--tracking-widest: 0.2em');
    });
  });

  // -------------------------------------------------------------------------
  // Spacing Scale
  // -------------------------------------------------------------------------
  describe('Spacing Scale', () => {
    const spacings = [
      ['--space-0', '0'],
      ['--space-1', '0.25rem'],
      ['--space-2', '0.5rem'],
      ['--space-4', '1rem'],
      ['--space-6', '1.5rem'],
      ['--space-8', '2rem'],
      ['--space-12', '3rem'],
      ['--space-16', '4rem'],
    ];

    test.each(spacings)('should define %s as %s', (token, value) => {
      expect(tokenFileContent).toContain(`${token}: ${value}`);
    });
  });

  // -------------------------------------------------------------------------
  // Elevation & Shadows — Tinted (not pure black)
  // -------------------------------------------------------------------------
  describe('Elevation & Shadows', () => {
    test('should use tinted shadows (not pure black)', () => {
      // M3 design spec: shadows use rgba(0, 30, 44, ...) not rgba(0, 0, 0, ...)
      expect(tokenFileContent).toContain('rgba(0, 30, 44,');
      expect(tokenFileContent).toContain('--shadow-ambient');
    });

    test('should define ghost border using outline-variant at low opacity', () => {
      expect(tokenFileContent).toContain('--ghost-border');
      expect(tokenFileContent).toContain('rgba(190, 200, 208, 0.15)');
    });

    const shadowTokens = ['--shadow-sm', '--shadow-md', '--shadow-lg', '--shadow-xl'];
    test.each(shadowTokens)('should define %s', (token) => {
      expect(tokenFileContent).toContain(token);
    });
  });

  // -------------------------------------------------------------------------
  // Border Radius
  // -------------------------------------------------------------------------
  describe('Border Radius', () => {
    test('should define radius scale from none to full', () => {
      expect(tokenFileContent).toContain('--radius-none: 0');
      expect(tokenFileContent).toContain('--radius-sm');
      expect(tokenFileContent).toContain('--radius-md');
      expect(tokenFileContent).toContain('--radius-lg');
      expect(tokenFileContent).toContain('--radius-xl');
      expect(tokenFileContent).toContain('--radius-full: 9999px');
    });
  });

  // -------------------------------------------------------------------------
  // Layout Tokens
  // -------------------------------------------------------------------------
  describe('Layout', () => {
    test('should define sidebar dimensions', () => {
      expect(tokenFileContent).toContain('--sidebar-width: 280px');
      expect(tokenFileContent).toContain('--sidebar-collapsed-width: 80px');
    });

    test('should define navbar height', () => {
      expect(tokenFileContent).toContain('--navbar-height: 60px');
    });

    test('should define bottom nav height for mobile', () => {
      expect(tokenFileContent).toContain('--bottom-nav-height: 80px');
    });
  });

  // -------------------------------------------------------------------------
  // Z-Index Scale (ordered, no conflicts)
  // -------------------------------------------------------------------------
  describe('Z-Index Scale', () => {
    test('should define ordered z-index stack', () => {
      const zTokens = [
        '--z-dropdown',
        '--z-sticky',
        '--z-navbar',
        '--z-overlay',
        '--z-sidebar',
        '--z-modal-dropdown',
        '--z-mobile-toggle',
        '--z-modal',
        '--z-toast',
      ];
      zTokens.forEach(token => {
        expect(tokenFileContent).toContain(token);
      });
    });

    test('z-index values should be in ascending order', () => {
      const zValues = {};
      const zRegex = /--(z-\w+):\s*(\d+)/g;
      let match;
      while ((match = zRegex.exec(tokenFileContent)) !== null) {
        zValues[match[1]] = parseInt(match[2], 10);
      }

      const orderedKeys = [
        'z-base', 'z-dropdown', 'z-sticky', 'z-navbar',
        'z-overlay', 'z-sidebar', 'z-modal-dropdown',
        'z-mobile-toggle', 'z-modal', 'z-toast',
      ];

      for (let i = 1; i < orderedKeys.length; i++) {
        const prev = zValues[orderedKeys[i - 1]];
        const curr = zValues[orderedKeys[i]];
        if (prev !== undefined && curr !== undefined) {
          expect(curr).toBeGreaterThan(prev);
        }
      }
    });
  });

  // -------------------------------------------------------------------------
  // Backward Compatibility
  // -------------------------------------------------------------------------
  describe('Backward Compatibility', () => {
    const legacyTokens = [
      '--color-primary-500',
      '--color-primary-700',
      '--color-accent',
      '--primary-color',
      '--primary-light',
      '--primary-dark',
      '--body-background-color',
      '--color-neutral-50',
      '--color-neutral-800',
      '--color-text-strong',
      '--color-text-muted',
      '--color-border-light',
      '--font-family-base',
      '--font-size-base',
      '--spacing-xs',
      '--spacing-md',
      '--spacing-xl',
      '--border-radius-sm',
      '--border-radius',
      '--border-radius-lg',
    ];

    test.each(legacyTokens)('should preserve legacy token %s', (token) => {
      expect(tokenFileContent).toContain(token);
    });

    test('legacy tokens should reference new M3 tokens where possible', () => {
      // --primary-color should map to --m3-primary
      expect(tokenFileContent).toMatch(/--primary-color:\s*var\(--m3-primary\)/);
      // --body-background-color should map to --m3-background
      expect(tokenFileContent).toMatch(/--body-background-color:\s*var\(--m3-background\)/);
    });
  });

  // -------------------------------------------------------------------------
  // Typography Utility Classes
  // -------------------------------------------------------------------------
  describe('Typography Utility Classes', () => {
    const classes = [
      '.font-headline',
      '.font-body',
      '.font-label',
      '.text-display-lg',
      '.text-headline-lg',
      '.text-headline-md',
      '.text-headline-sm',
      '.text-title-lg',
      '.text-body-lg',
      '.text-body-md',
      '.text-label-lg',
      '.text-label-md',
      '.text-label-sm',
    ];

    test.each(classes)('should define class %s', (cls) => {
      expect(tokenFileContent).toContain(cls);
    });

    test('.text-label-md should use uppercase and tracking', () => {
      const labelBlock = tokenFileContent.substring(
        tokenFileContent.indexOf('.text-label-md'),
        tokenFileContent.indexOf('}', tokenFileContent.indexOf('.text-label-md')) + 1
      );
      expect(labelBlock).toContain('text-transform: uppercase');
      expect(labelBlock).toContain('letter-spacing');
    });
  });

  // -------------------------------------------------------------------------
  // Surface Utilities
  // -------------------------------------------------------------------------
  describe('Surface Utility Classes', () => {
    test('should define .surface-card with ambient shadow and ghost border', () => {
      expect(tokenFileContent).toContain('.surface-card');
      const cardBlock = tokenFileContent.substring(
        tokenFileContent.indexOf('.surface-card'),
        tokenFileContent.indexOf('}', tokenFileContent.indexOf('.surface-card')) + 1
      );
      expect(cardBlock).toContain('shadow-ambient');
      expect(cardBlock).toContain('ghost-border');
    });

    test('should define .surface-glass with backdrop-filter blur', () => {
      expect(tokenFileContent).toContain('.surface-glass');
      const glassBlock = tokenFileContent.substring(
        tokenFileContent.indexOf('.surface-glass'),
        tokenFileContent.indexOf('}', tokenFileContent.indexOf('.surface-glass')) + 1
      );
      expect(glassBlock).toContain('backdrop-filter');
      expect(glassBlock).toContain('blur');
    });
  });

  // -------------------------------------------------------------------------
  // Material Symbols Icon Base
  // -------------------------------------------------------------------------
  describe('Material Symbols', () => {
    test('should define base .material-symbols-outlined style', () => {
      expect(tokenFileContent).toContain('.material-symbols-outlined');
      expect(tokenFileContent).toContain('font-variation-settings');
    });
  });
});
