// =============================================================================
// New UI Integration — Index.html Font & Icon Loading Tests
// Validates that Manrope, Inter, and Material Symbols are loaded in index.html
// =============================================================================
const fs = require('fs');
const path = require('path');

describe('Index.html Font & Icon Loading', () => {
  let indexContent;

  beforeAll(() => {
    const indexPath = path.resolve(__dirname, '../../app/public/index.html');
    indexContent = fs.readFileSync(indexPath, 'utf-8');
  });

  // -------------------------------------------------------------------------
  // Google Fonts — Manrope + Inter
  // -------------------------------------------------------------------------
  describe('Google Fonts', () => {
    test('should load Manrope font', () => {
      expect(indexContent).toContain('Manrope');
    });

    test('should load Inter font', () => {
      expect(indexContent).toContain('Inter');
    });

    test('should use font-display=swap for performance', () => {
      // Google Fonts links should include display=swap
      const fontLinks = indexContent.match(/fonts\.googleapis\.com\/css2[^"']*/g) || [];
      fontLinks.forEach(link => {
        expect(link).toContain('display=swap');
      });
    });
  });

  // -------------------------------------------------------------------------
  // Material Symbols
  // -------------------------------------------------------------------------
  describe('Material Symbols', () => {
    test('should load Material Symbols Outlined font', () => {
      expect(indexContent).toContain('Material+Symbols+Outlined');
    });
  });

  // -------------------------------------------------------------------------
  // Existing Dependencies Still Present
  // -------------------------------------------------------------------------
  describe('Existing Dependencies', () => {
    test('should still load Bootstrap 5.3.2', () => {
      expect(indexContent).toContain('bootstrap@5.3.2');
    });

    test('should still load Font Awesome (backward compat during migration)', () => {
      expect(indexContent).toContain('font-awesome');
    });

    test('should load compiled CSS (main.css)', () => {
      expect(indexContent).toContain('lib/css/main.css');
    });
  });
});
