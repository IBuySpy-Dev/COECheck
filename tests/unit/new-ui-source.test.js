// =============================================================================
// New UI Integration — New UI Source File Integrity Tests
// Validates the new UI design files in NewUI/stitch are present and well-formed
// =============================================================================
const fs = require('fs');
const path = require('path');

const NEW_UI_DIR = path.resolve(__dirname, '../../NewUI/stitch');

describe('New UI Source Files (NewUI/stitch)', () => {
  // -------------------------------------------------------------------------
  // All design screen directories exist
  // -------------------------------------------------------------------------
  describe('Design Screen Directories', () => {
    const requiredDirs = [
      'admin_panel',
      'assessment_dashboard',
      'assessment_review',
      'assessment_type_selection',
      'coecheck_enterprise',
      'help_center',
      'home_welcome',
      'levels_based_rubric',
      'login',
      'options_based_rubric',
    ];

    test.each(requiredDirs)('%s directory should exist', (dir) => {
      const dirPath = path.join(NEW_UI_DIR, dir);
      expect(fs.existsSync(dirPath)).toBe(true);
    });
  });

  // -------------------------------------------------------------------------
  // HTML files exist for screens (except coecheck_enterprise which is DESIGN.md)
  // -------------------------------------------------------------------------
  describe('HTML Design Files', () => {
    const screensWithHtml = [
      'admin_panel',
      'assessment_dashboard',
      'assessment_review',
      'assessment_type_selection',
      'help_center',
      'home_welcome',
      'levels_based_rubric',
      'login',
      'options_based_rubric',
    ];

    test.each(screensWithHtml)('%s should have code.html', (dir) => {
      const htmlPath = path.join(NEW_UI_DIR, dir, 'code.html');
      expect(fs.existsSync(htmlPath)).toBe(true);
    });

    test('coecheck_enterprise should have DESIGN.md', () => {
      const mdPath = path.join(NEW_UI_DIR, 'coecheck_enterprise', 'DESIGN.md');
      expect(fs.existsSync(mdPath)).toBe(true);
    });
  });

  // -------------------------------------------------------------------------
  // Design files use consistent Tailwind config
  // -------------------------------------------------------------------------
  describe('Design Consistency', () => {
    const screensWithHtml = [
      'admin_panel',
      'assessment_dashboard',
      'assessment_review',
      'assessment_type_selection',
      'help_center',
      'home_welcome',
      'levels_based_rubric',
      'login',
      'options_based_rubric',
    ];

    test.each(screensWithHtml)('%s should use the primary color #006387', (dir) => {
      const htmlPath = path.join(NEW_UI_DIR, dir, 'code.html');
      const content = fs.readFileSync(htmlPath, 'utf-8');
      // Every screen should reference the primary color in its Tailwind config
      expect(content).toContain('#006387');
    });

    test.each(screensWithHtml)('%s should load Manrope font', (dir) => {
      const htmlPath = path.join(NEW_UI_DIR, dir, 'code.html');
      const content = fs.readFileSync(htmlPath, 'utf-8');
      expect(content).toContain('Manrope');
    });

    test.each(screensWithHtml)('%s should load Material Symbols', (dir) => {
      const htmlPath = path.join(NEW_UI_DIR, dir, 'code.html');
      const content = fs.readFileSync(htmlPath, 'utf-8');
      expect(content).toContain('Material+Symbols+Outlined');
    });

    test.each(screensWithHtml)('%s should use the M3 surface color #f7f9ff', (dir) => {
      const htmlPath = path.join(NEW_UI_DIR, dir, 'code.html');
      const content = fs.readFileSync(htmlPath, 'utf-8');
      expect(content).toContain('#f7f9ff');
    });
  });

  // -------------------------------------------------------------------------
  // DESIGN.md spec completeness
  // -------------------------------------------------------------------------
  describe('Design Specification', () => {
    let designContent;

    beforeAll(() => {
      const mdPath = path.join(NEW_UI_DIR, 'coecheck_enterprise', 'DESIGN.md');
      designContent = fs.readFileSync(mdPath, 'utf-8');
    });

    test('should document the No-Line Rule', () => {
      expect(designContent).toContain('No-Line');
    });

    test('should document tonal surface hierarchy', () => {
      expect(designContent).toMatch(/surface.*container|Tonal.*Surface/i);
    });

    test('should document the gradient sidebar spec', () => {
      expect(designContent).toContain('135');
      expect(designContent).toContain('gradient');
    });

    test('should document Manrope for headlines', () => {
      expect(designContent).toContain('Manrope');
    });

    test('should document Inter for body text', () => {
      expect(designContent).toContain('Inter');
    });

    test('should document ghost border spec', () => {
      expect(designContent).toMatch(/Ghost.*Border|outline.*variant.*15%/i);
    });
  });
});
