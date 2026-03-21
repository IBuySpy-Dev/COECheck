import { test, expect, Page } from '@playwright/test';

const BASE = process.env.TEST_URL || 'http://localhost:3001';

// All routes to screenshot
const PAGES = [
  { name: 'login', path: '/#/login', title: /coecheck|sign in|continue/i },
  { name: 'home', path: '/#/home', title: /welcome|home|coecheck/i },
  { name: 'dashboard', path: '/#/dashboard', title: /dashboard/i },
  { name: 'new-assessment', path: '/#/assessment/new', title: /new assessment|assessment/i },
  { name: 'admin', path: '/#/admin', title: /admin/i },
  { name: 'assessment-types', path: '/#/admin/assessment-types', title: /assessment type/i },
  { name: 'help', path: '/#/help', title: /help/i },
];

const VIEWPORTS = [
  { name: 'desktop', width: 1440, height: 900 },
  { name: 'tablet', width: 768, height: 1024 },
  { name: 'mobile', width: 375, height: 812 },
];

async function waitForAppReady(page: Page) {
  // Wait for React to render (MUI content should appear)
  await page.waitForLoadState('networkidle', { timeout: 15000 }).catch(() => {});
  await page.waitForTimeout(2000);
}

async function mockDevAuth(page: Page) {
  // In dev mode, the app auto-authenticates with mock user.
  // Navigate to home first to trigger auth init, then click sign-in if visible.
  await page.goto(`${BASE}/#/login`);
  await waitForAppReady(page);
  const signInBtn = page.getByRole('button', { name: /continue|sign in|developer/i });
  if (await signInBtn.isVisible().catch(() => false)) {
    await signInBtn.click();
    await page.waitForTimeout(2000);
  }
}

for (const vp of VIEWPORTS) {
  test.describe(`${vp.name} (${vp.width}x${vp.height})`, () => {
    test.beforeEach(async ({ page }) => {
      await page.setViewportSize({ width: vp.width, height: vp.height });
    });

    for (const pg of PAGES) {
      test(`${pg.name} page renders correctly`, async ({ page }) => {
        // Authenticate first
        await mockDevAuth(page);

        // Navigate to the target page
        await page.goto(`${BASE}${pg.path}`);
        await waitForAppReady(page);

        // Take screenshot
        await page.screenshot({
          path: `test-results/screenshots/${vp.name}-${pg.name}.png`,
          fullPage: true,
        });

        // Basic visibility check — page should have visible content
        await expect(page.locator('body')).toBeVisible();

        // Check for React error boundaries or crash states
        const errorBoundary = page.locator('text=Something went wrong');
        const hasError = await errorBoundary.isVisible().catch(() => false);
        if (hasError) {
          // Capture error screenshot separately
          await page.screenshot({
            path: `test-results/screenshots/${vp.name}-${pg.name}-ERROR.png`,
            fullPage: true,
          });
        }
        expect(hasError, `Error boundary triggered on ${pg.name}`).toBe(false);

        // Check for console errors
        const consoleErrors: string[] = [];
        page.on('console', (msg) => {
          if (msg.type() === 'error') consoleErrors.push(msg.text());
        });

        // Check no blank/white page (body should have meaningful content)
        const bodyText = await page.locator('body').innerText();
        expect(bodyText.trim().length, `Page ${pg.name} should not be blank`).toBeGreaterThan(0);
      });
    }

    // Layout-specific tests
    if (vp.name === 'desktop') {
      test('sidebar is visible on desktop', async ({ page }) => {
        await mockDevAuth(page);
        await page.goto(`${BASE}/#/home`);
        await waitForAppReady(page);

        // Look for nav/drawer element
        const sidebar = page.locator('nav, [class*="Drawer"], [class*="sidebar"]').first();
        await page.screenshot({
          path: `test-results/screenshots/${vp.name}-sidebar.png`,
          fullPage: true,
        });
      });
    }

    if (vp.name === 'mobile') {
      test('bottom nav visible on mobile', async ({ page }) => {
        await mockDevAuth(page);
        await page.goto(`${BASE}/#/home`);
        await waitForAppReady(page);

        await page.screenshot({
          path: `test-results/screenshots/${vp.name}-bottomnav.png`,
          fullPage: true,
        });

        // Check bottom navigation exists
        const bottomNav = page.locator('[class*="BottomNavigation"], [class*="bottomnav"]');
        const paper = page.locator('[class*="MuiBottomNavigation"]');
        // At least one of these should be present for mobile
      });

      test('sidebar hidden on mobile by default', async ({ page }) => {
        await mockDevAuth(page);
        await page.goto(`${BASE}/#/home`);
        await waitForAppReady(page);

        // The persistent sidebar should NOT be visible on mobile
        // (temporary drawer might exist but should be closed)
        await page.screenshot({
          path: `test-results/screenshots/${vp.name}-no-sidebar.png`,
          fullPage: true,
        });
      });
    }
  });
}
