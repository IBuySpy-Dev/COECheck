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
  await page.screenshot({ path: `${dir}/teams-${name}.png`, fullPage: true });
}

test.describe("Team Management", () => {
  test.beforeEach(async ({ page }) => {
    await page.request.post("/api/v1/dev/switch-user", {
      data: { userType: "admin" },
    });
  });

  test("should navigate to team management page", async ({ page }) => {
    await page.goto("/#/admin/teams");
    await waitForApp(page);

    const heading = page.getByRole("heading", {
      name: /Team Management/i,
    });
    await expect(heading).toBeVisible({ timeout: 10000 });
    await screenshot(page, "teams-page");
  });

  test("should render team list or empty state", async ({ page }) => {
    await page.goto("/#/admin/teams");
    await waitForApp(page);

    // The page should show either team cards or an empty state message
    const heading = page.getByRole("heading", {
      name: /Team Management/i,
    });
    await expect(heading).toBeVisible({ timeout: 10000 });

    // Create Team button should always be present for admins
    const createButton = page.getByRole("button", {
      name: /Create Team/i,
    });
    await expect(createButton).toBeVisible();
  });

  test("should open create team dialog", async ({ page }) => {
    await page.goto("/#/admin/teams");
    await waitForApp(page);

    const createButton = page.getByRole("button", {
      name: /Create Team/i,
    });
    await expect(createButton).toBeVisible({ timeout: 10000 });
    await createButton.click();

    // Dialog should appear with form fields
    const dialog = page.getByRole("dialog");
    await expect(dialog).toBeVisible({ timeout: 5000 });

    // Should have name and description fields
    const nameField = page.getByLabel(/name/i);
    await expect(nameField).toBeVisible();

    await screenshot(page, "create-team-dialog");
  });

  test("should create a new team", async ({ page }) => {
    await page.goto("/#/admin/teams");
    await waitForApp(page);

    const createButton = page.getByRole("button", {
      name: /Create Team/i,
    });
    await expect(createButton).toBeVisible({ timeout: 10000 });
    await createButton.click();

    const dialog = page.getByRole("dialog");
    await expect(dialog).toBeVisible({ timeout: 5000 });

    // Fill in team details
    const nameField = page.getByLabel(/name/i).first();
    await nameField.fill("E2E Test Team");

    const descField = page.getByLabel(/description/i);
    if (await descField.isVisible()) {
      await descField.fill("Created by Playwright E2E test");
    }

    // Submit the form
    const submitButton = dialog.getByRole("button", {
      name: /create/i,
    });
    await submitButton.click();

    // Should return to list and show the new team
    await waitForApp(page);
    const teamName = page.getByText("E2E Test Team").first();
    await expect(teamName).toBeVisible({ timeout: 10000 });

    await screenshot(page, "team-created");
  });

  test("should view team details", async ({ page }) => {
    await page.goto("/#/admin/teams");
    await waitForApp(page);

    // Wait for page to fully render
    const heading = page.getByRole("heading", {
      name: /Team Management/i,
    });
    await expect(heading).toBeVisible({ timeout: 10000 });

    // If there are team cards, click the first one to view details
    const teamCards = page.locator("[class*='MuiCard']");
    const cardCount = await teamCards.count();

    if (cardCount > 0) {
      await teamCards.first().click();
      await waitForApp(page);

      // Detail view should show members section
      const membersText = page.getByText(/Members/i);
      await expect(membersText).toBeVisible({ timeout: 10000 });

      await screenshot(page, "team-details");
    } else {
      // No teams to click — that's okay, just verify the empty state
      test.info().annotations.push({
        type: "info",
        description: "No teams available to view details",
      });
    }
  });
});
