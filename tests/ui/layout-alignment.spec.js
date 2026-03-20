// @ts-check
// =============================================================================
// New UI Integration — E2E Layout & Alignment Tests (Playwright)
// Validates sidebar, navbar, and content area alignment at all breakpoints
// =============================================================================
const { test, expect } = require('@playwright/test');

test.describe('Layout & Alignment', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/');
    await page.waitForLoadState('networkidle');
  });

  // -------------------------------------------------------------------------
  // Navbar rendering
  // -------------------------------------------------------------------------
  test('navbar should be fixed at top with correct height', async ({ page }) => {
    const navbar = page.locator('nav.navbar, nav.modern-navbar').first();
    await expect(navbar).toBeVisible();

    const box = await navbar.boundingBox();
    expect(box).toBeTruthy();
    if (box) {
      expect(box.y).toBeLessThanOrEqual(5); // Fixed at top
      expect(box.height).toBeGreaterThanOrEqual(50);
      expect(box.height).toBeLessThanOrEqual(80);
    }
  });

  // -------------------------------------------------------------------------
  // Sidebar rendering (desktop)
  // -------------------------------------------------------------------------
  test('sidebar should be visible on desktop viewport', async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 800 });
    await page.waitForTimeout(500);

    const sidebar = page.locator('#sidebarNav, nav.sidebar').first();
    await expect(sidebar).toBeVisible();

    const box = await sidebar.boundingBox();
    expect(box).toBeTruthy();
    if (box) {
      expect(box.x).toBeLessThanOrEqual(5); // Flush left
      expect(box.width).toBeGreaterThanOrEqual(70); // At least collapsed width
    }
  });

  // -------------------------------------------------------------------------
  // Sidebar hidden on mobile
  // -------------------------------------------------------------------------
  test('sidebar should be hidden on mobile viewport', async ({ page }) => {
    await page.setViewportSize({ width: 375, height: 812 }); // iPhone size
    await page.waitForTimeout(500);

    const sidebar = page.locator('#sidebarNav, nav.sidebar').first();
    // Sidebar should either not be visible or be translated off-screen
    const isVisible = await sidebar.isVisible();
    if (isVisible) {
      const box = await sidebar.boundingBox();
      // If visible, it should be off-screen (translateX(-100%))
      if (box) {
        expect(box.x + box.width).toBeLessThanOrEqual(0);
      }
    }
  });

  // -------------------------------------------------------------------------
  // Main content area doesn't overlap with sidebar
  // -------------------------------------------------------------------------
  test('main content should not overlap sidebar on desktop', async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 800 });
    await page.waitForTimeout(500);

    const sidebar = page.locator('#sidebarNav, nav.sidebar').first();
    const mainContent = page.locator('.main-content, .ng-view-container').first();

    if (await sidebar.isVisible() && await mainContent.isVisible()) {
      const sidebarBox = await sidebar.boundingBox();
      const contentBox = await mainContent.boundingBox();

      if (sidebarBox && contentBox) {
        // Content should start at or after sidebar's right edge
        expect(contentBox.x).toBeGreaterThanOrEqual(sidebarBox.x + sidebarBox.width - 5);
      }
    }
  });

  // -------------------------------------------------------------------------
  // Main content full-width on mobile
  // -------------------------------------------------------------------------
  test('main content should be full-width on mobile', async ({ page }) => {
    await page.setViewportSize({ width: 375, height: 812 });
    await page.waitForTimeout(500);

    const mainContent = page.locator('.main-content, .ng-view-container').first();
    if (await mainContent.isVisible()) {
      const box = await mainContent.boundingBox();
      if (box) {
        // Content should start near left edge (no sidebar margin)
        expect(box.x).toBeLessThanOrEqual(20);
      }
    }
  });

  // -------------------------------------------------------------------------
  // Sidebar nav items alignment
  // -------------------------------------------------------------------------
  test('sidebar nav items should be vertically aligned', async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 800 });
    await page.waitForTimeout(500);

    const navLinks = page.locator('#sidebarNav .nav-link, nav.sidebar .nav-link');
    const count = await navLinks.count();

    if (count >= 2) {
      const positions = [];
      for (let i = 0; i < Math.min(count, 5); i++) {
        const box = await navLinks.nth(i).boundingBox();
        if (box) {
          positions.push(box.x);
        }
      }

      if (positions.length >= 2) {
        // All nav items should have the same left position (within 5px tolerance)
        const baseX = positions[0];
        positions.forEach(x => {
          expect(Math.abs(x - baseX)).toBeLessThanOrEqual(5);
        });
      }
    }
  });

  // -------------------------------------------------------------------------
  // No horizontal overflow
  // -------------------------------------------------------------------------
  test('page should have no horizontal scrollbar', async ({ page }) => {
    const viewportSizes = [
      { width: 1280, height: 800, label: 'desktop' },
      { width: 768, height: 1024, label: 'tablet' },
      { width: 375, height: 812, label: 'mobile' },
    ];

    for (const { width, height, label } of viewportSizes) {
      await page.setViewportSize({ width, height });
      await page.waitForTimeout(300);

      const hasOverflow = await page.evaluate(() => {
        return document.documentElement.scrollWidth > document.documentElement.clientWidth;
      });

      expect(hasOverflow, `Horizontal overflow on ${label} (${width}px)`).toBe(false);
    }
  });

  // -------------------------------------------------------------------------
  // User dropdown doesn't overflow viewport on mobile
  // -------------------------------------------------------------------------
  test('user dropdown should not overflow viewport on mobile', async ({ page }) => {
    await page.setViewportSize({ width: 375, height: 812 });
    await page.waitForLoadState('networkidle');

    const dropdown = page.locator('.user-dropdown .dropdown-menu, .modern-dropdown').first();
    const trigger = page.locator('.dropdown-toggle, .user-profile-link').first();

    if (await trigger.isVisible()) {
      await trigger.click();
      await page.waitForTimeout(500);

      if (await dropdown.isVisible()) {
        const box = await dropdown.boundingBox();
        if (box) {
          // Dropdown should not extend beyond viewport width
          expect(box.x + box.width).toBeLessThanOrEqual(375 + 5);
          expect(box.x).toBeGreaterThanOrEqual(-5);
        }
      }
    }
  });
});

test.describe('Responsive Breakpoints', () => {
  // -------------------------------------------------------------------------
  // Tablet breakpoint (769-991px) — the known problem zone
  // -------------------------------------------------------------------------
  test('layout should not have conflicting nav states at tablet size (769-991px)', async ({ page }) => {
    await page.setViewportSize({ width: 900, height: 1024 }); // Tablet
    await page.goto('/');
    await page.waitForLoadState('networkidle');

    // Both sidebar and navbar should have a consistent state at this breakpoint
    // Either: sidebar visible + navbar expanded, OR sidebar hidden + navbar collapsed
    const sidebar = page.locator('#sidebarNav, nav.sidebar').first();
    const navbarCollapse = page.locator('.navbar-collapse');

    const sidebarVisible = await sidebar.isVisible();
    const sidebarBox = await sidebar.boundingBox();
    const isSidebarOnScreen = sidebarBox && sidebarBox.x >= 0;

    // At tablet (900px), we should NOT have both visible simultaneously
    // (this was the critical breakpoint mismatch bug)
    if (isSidebarOnScreen && await navbarCollapse.isVisible()) {
      // If both are visible, they should not overlap
      const collapseBox = await navbarCollapse.boundingBox();
      if (sidebarBox && collapseBox) {
        // Verify no visual conflict — navbar content should not overlap sidebar
        expect(collapseBox.x).toBeGreaterThanOrEqual(sidebarBox.width - 10);
      }
    }
  });

  // -------------------------------------------------------------------------
  // Content adjusts properly across all breakpoints
  // -------------------------------------------------------------------------
  test('main content should adjust at each breakpoint', async ({ page }) => {
    const breakpoints = [
      { width: 1280, label: 'xl' },
      { width: 992, label: 'lg' },
      { width: 768, label: 'md' },
      { width: 576, label: 'sm' },
      { width: 375, label: 'xs' },
    ];

    for (const { width, label } of breakpoints) {
      await page.setViewportSize({ width, height: 800 });
      await page.goto('/');
      await page.waitForLoadState('networkidle');

      const mainContent = page.locator('.main-content, .ng-view-container').first();
      if (await mainContent.isVisible()) {
        const box = await mainContent.boundingBox();
        expect(box, `Main content should render at ${label} (${width}px)`).toBeTruthy();
      }
    }
  });
});
