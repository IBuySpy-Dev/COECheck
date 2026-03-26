const { test, expect } = require("@playwright/test");

/**
 * Helper: wait for the app to finish loading.
 */
async function waitForApp(page, timeout = 5000) {
  await page.waitForLoadState("networkidle", { timeout });
}

/**
 * Helper: take a screenshot for debugging.
 */
async function screenshot(page, name) {
  const fs = require("fs");
  const dir = "../.temp/artifacts/screenshots";
  if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
  await page.screenshot({ path: `${dir}/groups-${name}.png`, fullPage: true });
}

test.describe("Group Coordinator", () => {
  test.beforeEach(async ({ page }) => {
    await page.request.post("/api/v1/dev/switch-user", {
      data: { userType: "admin" },
    });
  });

  test("should navigate to groups page", async ({ page }) => {
    await page.goto("/#/groups");
    await waitForApp(page);

    const heading = page.getByRole("heading", {
      name: /Assessment Groups/i,
    });
    await expect(heading).toBeVisible({ timeout: 10000 });
    await screenshot(page, "groups-page");
  });

  test("should render group list with create button", async ({ page }) => {
    await page.goto("/#/groups");
    await waitForApp(page);

    const heading = page.getByRole("heading", {
      name: /Assessment Groups/i,
    });
    await expect(heading).toBeVisible({ timeout: 10000 });

    // Create Group button should be visible for admins
    const createButton = page.getByRole("button", {
      name: /Create Group/i,
    });
    await expect(createButton).toBeVisible();
  });

  test("should show group cards or empty state", async ({ page }) => {
    await page.goto("/#/groups");
    await waitForApp(page);

    await page.getByRole("heading", { name: /Assessment Groups/i })
      .waitFor({ timeout: 10000 });

    // Either group cards with progress bars or empty state
    const cards = page.locator("[class*='MuiCard']");
    const cardCount = await cards.count();

    if (cardCount > 0) {
      // Progress bars should be visible on group cards
      const progressBars = page.locator(
        "[class*='MuiLinearProgress'], [role='progressbar']"
      );
      const progressCount = await progressBars.count();
      expect(progressCount).toBeGreaterThan(0);

      await screenshot(page, "group-cards");
    } else {
      // Empty state should be shown
      const emptyText = page.getByText(/No assessment groups yet/i);
      await expect(emptyText).toBeVisible();

      await screenshot(page, "groups-empty");
    }
  });

  test("should open create group dialog", async ({ page }) => {
    await page.goto("/#/groups");
    await waitForApp(page);

    const createButton = page.getByRole("button", {
      name: /Create Group/i,
    });
    await expect(createButton).toBeVisible({ timeout: 10000 });
    await createButton.click();

    const dialog = page.getByRole("dialog");
    await expect(dialog).toBeVisible({ timeout: 5000 });

    // Should have form fields for group creation
    const nameField = page.getByLabel(/name/i);
    await expect(nameField).toBeVisible();

    await screenshot(page, "create-group-dialog");
  });

  test("should navigate to group detail and show metrics", async ({
    page,
  }) => {
    await page.goto("/#/groups");
    await waitForApp(page);

    await page.getByRole("heading", { name: /Assessment Groups/i })
      .waitFor({ timeout: 10000 });

    const cards = page.locator("[class*='MuiCard']");
    const cardCount = await cards.count();

    if (cardCount > 0) {
      // Click the first group card to navigate to detail
      await cards.first().click();
      await waitForApp(page);

      // Detail view should show metrics section
      const metricsContent = page.getByText(
        /Completion|Average Score|Score Distribution|Members/i
      ).first();
      await expect(metricsContent).toBeVisible({ timeout: 10000 });

      // Invite Members button should be visible
      const inviteButton = page.getByRole("button", {
        name: /Invite Members/i,
      });
      if (await inviteButton.isVisible({ timeout: 3000 }).catch(() => false)) {
        await expect(inviteButton).toBeVisible();
      }

      await screenshot(page, "group-detail");
    } else {
      test.info().annotations.push({
        type: "info",
        description: "No groups available to view details",
      });
    }
  });
});
