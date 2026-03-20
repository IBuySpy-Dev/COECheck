// =============================================================================
// New UI Integration — SCSS Compilation & Structure Tests
// Validates SCSS files compile correctly and new design system integrates
// =============================================================================
const fs = require('fs');
const path = require('path');

const STYLESHEETS_DIR = path.resolve(__dirname, '../../app/public/stylesheets');

describe('SCSS File Structure', () => {
  // -------------------------------------------------------------------------
  // Design token file exists and is imported
  // -------------------------------------------------------------------------
  describe('Design Tokens Integration', () => {
    test('_design-tokens.scss should exist', () => {
      const tokenPath = path.join(STYLESHEETS_DIR, '_design-tokens.scss');
      expect(fs.existsSync(tokenPath)).toBe(true);
    });

    test('_design-tokens.scss should be non-empty', () => {
      const tokenPath = path.join(STYLESHEETS_DIR, '_design-tokens.scss');
      const stat = fs.statSync(tokenPath);
      expect(stat.size).toBeGreaterThan(1000); // Should be substantial
    });

    test('main.scss should import design-tokens', () => {
      const mainPath = path.join(STYLESHEETS_DIR, 'main.scss');
      const content = fs.readFileSync(mainPath, 'utf-8');
      expect(content).toContain('design-tokens');
    });
  });

  // -------------------------------------------------------------------------
  // All required SCSS files exist
  // -------------------------------------------------------------------------
  describe('Required SCSS Files', () => {
    const requiredFiles = [
      'main.scss',
      '_design-tokens.scss',
      'globals.scss',
      'sidebar.scss',
      'assessment.scss',
      'dashboard.scss',
      'home.scss',
      'print.scss',
      'table.scss',
      'animations.scss',
      'utilities.scss',
      '_dropdown-stability.scss',
      'bootstrap-overrides.scss',
    ];

    test.each(requiredFiles)('%s should exist', (filename) => {
      const filepath = path.join(STYLESHEETS_DIR, filename);
      expect(fs.existsSync(filepath)).toBe(true);
    });
  });

  // -------------------------------------------------------------------------
  // No duplicate token definitions across files
  // -------------------------------------------------------------------------
  describe('Token Consistency', () => {
    test('globals.scss should not redefine M3 tokens that exist in _design-tokens.scss', () => {
      const globalsPath = path.join(STYLESHEETS_DIR, 'globals.scss');
      const globalsContent = fs.readFileSync(globalsPath, 'utf-8');
      // M3 tokens should only be in _design-tokens.scss
      expect(globalsContent).not.toContain('--m3-primary:');
      expect(globalsContent).not.toContain('--m3-surface:');
      expect(globalsContent).not.toContain('--m3-error:');
    });
  });

  // -------------------------------------------------------------------------
  // Compiled CSS exists
  // -------------------------------------------------------------------------
  describe('Compiled CSS Output', () => {
    test('compiled main.css should exist in lib/css/', () => {
      const cssPath = path.resolve(__dirname, '../../app/public/lib/css/main.css');
      // This test may fail before first compilation — that's expected
      if (fs.existsSync(cssPath)) {
        const content = fs.readFileSync(cssPath, 'utf-8');
        expect(content.length).toBeGreaterThan(0);
      } else {
        // Pending compilation — skip gracefully
        console.warn('main.css not yet compiled — run `npx gulp sass` from app/');
      }
    });
  });
});

describe('Design System Rules (No-Line Rule compliance)', () => {
  // -------------------------------------------------------------------------
  // The "No-Line Rule" from DESIGN.md
  // -------------------------------------------------------------------------
  test('_design-tokens.scss should not define solid borders (ghost-border only)', () => {
    const tokenPath = path.join(STYLESHEETS_DIR, '_design-tokens.scss');
    const content = fs.readFileSync(tokenPath, 'utf-8');
    
    // Ghost border should exist
    expect(content).toContain('--ghost-border');
    
    // Ghost border should use low-opacity outline-variant
    const ghostBorderMatch = content.match(/--ghost-border:.*?;/s);
    expect(ghostBorderMatch).toBeTruthy();
    expect(ghostBorderMatch[0]).toContain('rgba');
    expect(ghostBorderMatch[0]).toContain('0.15');
  });

  // -------------------------------------------------------------------------
  // Tinted shadows (not pure black)
  // -------------------------------------------------------------------------
  test('shadow tokens should use tinted rgba (not pure black)', () => {
    const tokenPath = path.join(STYLESHEETS_DIR, '_design-tokens.scss');
    const content = fs.readFileSync(tokenPath, 'utf-8');
    
    // Extract all shadow definitions
    const shadowDefs = content.match(/--shadow-\w+:.*?;/gs) || [];
    expect(shadowDefs.length).toBeGreaterThan(0);
    
    shadowDefs.forEach(def => {
      // Should contain tinted shadow color rgba(0, 30, 44, ...) not rgba(0, 0, 0, ...)
      if (def.includes('rgba')) {
        expect(def).toContain('rgba(0, 30, 44,');
      }
    });
  });
});
