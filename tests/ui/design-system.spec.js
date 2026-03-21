// @ts-check
// =============================================================================
// New UI Integration — E2E Design System Tests (Playwright)
// Validates CSS custom properties, fonts, and visual tokens at runtime
// =============================================================================
const { test, expect } = require('@playwright/test');

test.describe('Design System Integration', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/');
    await page.waitForLoadState('networkidle');
  });

  // -------------------------------------------------------------------------
  // CSS Custom Properties are injected into the DOM
  // -------------------------------------------------------------------------
  test('should have M3 color tokens defined as CSS custom properties', async ({ page }) => {
    const tokens = await page.evaluate(() => {
      const style = getComputedStyle(document.documentElement);
      return {
        primary: style.getPropertyValue('--m3-primary').trim(),
        surface: style.getPropertyValue('--m3-surface').trim(),
        onSurface: style.getPropertyValue('--m3-on-surface').trim(),
        outline: style.getPropertyValue('--m3-outline').trim(),
        error: style.getPropertyValue('--m3-error').trim(),
        brandGradient: style.getPropertyValue('--brand-gradient').trim(),
      };
    });

    expect(tokens.primary).toContain('006387');
    expect(tokens.surface).toContain('f7f9ff');
    expect(tokens.onSurface).toContain('181c20');
    expect(tokens.outline).toContain('6f7880');
    expect(tokens.error).toContain('ba1a1a');
    expect(tokens.brandGradient).toContain('linear-gradient');
  });

  test('should have typography tokens defined', async ({ page }) => {
    const tokens = await page.evaluate(() => {
      const style = getComputedStyle(document.documentElement);
      return {
        fontHeadline: style.getPropertyValue('--font-headline').trim(),
        fontBody: style.getPropertyValue('--font-body').trim(),
        fontLabel: style.getPropertyValue('--font-label').trim(),
      };
    });

    expect(tokens.fontHeadline).toContain('Manrope');
    expect(tokens.fontBody).toContain('Inter');
    expect(tokens.fontLabel).toContain('Inter');
  });

  test('should have spacing tokens defined', async ({ page }) => {
    const tokens = await page.evaluate(() => {
      const style = getComputedStyle(document.documentElement);
      return {
        space1: style.getPropertyValue('--space-1').trim(),
        space4: style.getPropertyValue('--space-4').trim(),
        space8: style.getPropertyValue('--space-8').trim(),
      };
    });

    expect(tokens.space1).toBe('0.25rem');
    expect(tokens.space4).toBe('1rem');
    expect(tokens.space8).toBe('2rem');
  });

  test('should have layout dimension tokens defined', async ({ page }) => {
    const tokens = await page.evaluate(() => {
      const style = getComputedStyle(document.documentElement);
      return {
        sidebarWidth: style.getPropertyValue('--sidebar-width').trim(),
        sidebarCollapsed: style.getPropertyValue('--sidebar-collapsed-width').trim(),
        navbarHeight: style.getPropertyValue('--navbar-height').trim(),
      };
    });

    expect(tokens.sidebarWidth).toBe('288px');
    expect(tokens.sidebarCollapsed).toBe('80px');
    expect(tokens.navbarHeight).toBe('60px');
  });

  test('should have shadow tokens using tinted colors (not pure black)', async ({ page }) => {
    const shadows = await page.evaluate(() => {
      const style = getComputedStyle(document.documentElement);
      return {
        ambient: style.getPropertyValue('--shadow-ambient').trim(),
        lg: style.getPropertyValue('--shadow-lg').trim(),
      };
    });

    // Shadows should contain tinted rgba (0, 30, 44) not pure black (0, 0, 0)
    expect(shadows.ambient).toMatch(/rgba\(0,\s*30,\s*44/);
    expect(shadows.lg).toMatch(/rgba\(0,\s*30,\s*44/);
  });

  // -------------------------------------------------------------------------
  // Z-Index scale is defined and ordered
  // -------------------------------------------------------------------------
  test('should have ordered z-index tokens', async ({ page }) => {
    const zValues = await page.evaluate(() => {
      const style = getComputedStyle(document.documentElement);
      return {
        navbar: parseInt(style.getPropertyValue('--z-navbar').trim()),
        overlay: parseInt(style.getPropertyValue('--z-overlay').trim()),
        sidebar: parseInt(style.getPropertyValue('--z-sidebar').trim()),
        modalDropdown: parseInt(style.getPropertyValue('--z-modal-dropdown').trim()),
      };
    });

    expect(zValues.navbar).toBeLessThan(zValues.overlay);
    expect(zValues.overlay).toBeLessThan(zValues.sidebar);
    expect(zValues.sidebar).toBeLessThan(zValues.modalDropdown);
  });

  // -------------------------------------------------------------------------
  // Backward compatibility — legacy tokens still work
  // -------------------------------------------------------------------------
  test('should preserve legacy color tokens for backward compatibility', async ({ page }) => {
    const legacyTokens = await page.evaluate(() => {
      const style = getComputedStyle(document.documentElement);
      return {
        primaryColor: style.getPropertyValue('--primary-color').trim(),
        primaryDark: style.getPropertyValue('--primary-dark').trim(),
        colorSuccess: style.getPropertyValue('--color-success').trim(),
        colorDanger: style.getPropertyValue('--color-danger').trim(),
        bodyBg: style.getPropertyValue('--body-background-color').trim(),
      };
    });

    expect(legacyTokens.primaryColor).toBeTruthy();
    expect(legacyTokens.primaryDark).toBeTruthy();
    expect(legacyTokens.colorSuccess).toContain('30b28a');
    expect(legacyTokens.colorDanger).toContain('c1422d');
    expect(legacyTokens.bodyBg).toBeTruthy();
  });
});
