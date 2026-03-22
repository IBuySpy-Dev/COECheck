/**
 * Help Page E2E Tests
 *
 * Tests the Help Center page:
 *   1. Navigate to help page
 *   2. Verify help content loads (heading, guides, FAQs)
 *   3. Verify FAQ accordions expand and collapse
 *   4. Verify quick-guide cards display
 */
const { test, expect } = require("@playwright/test");

async function waitForApp(page, timeout = 5000) {
  await page.waitForLoadState("networkidle", { timeout });
}

async function screenshot(page, name) {
  await page.screenshot({
    path: `../.temp/artifacts/screenshots/${name}.png`,
    fullPage: true,
  });
}

test.describe("Help Center", () => {
  test.beforeEach(async ({ page }) => {
    await page.request.post("/api/v1/dev/switch-user", {
      data: { userType: "admin" },
    });
  });

  test("displays Help Center heading and subtitle", async ({ page }) => {
    await page.goto("/#/help");
    await waitForApp(page);

    await expect(
      page.getByRole("heading", { name: /Help Center/i })
    ).toBeVisible();

    await expect(
      page.getByText(/Find answers, guides, and resources/i)
    ).toBeVisible();

    await screenshot(page, "help-page-loaded");
  });

  test("displays quick guide cards", async ({ page }) => {
    await page.goto("/#/help");
    await waitForApp(page);

    // Verify the three quick-guide cards
    await expect(page.getByText(/Getting Started/i).first()).toBeVisible();
    await expect(
      page.getByText(/Understanding Scores/i).first()
    ).toBeVisible();
    await expect(page.getByText(/Best Practices/i).first()).toBeVisible();

    await screenshot(page, "help-quick-guides");
  });

  test("displays FAQ section with questions", async ({ page }) => {
    await page.goto("/#/help");
    await waitForApp(page);

    // Verify FAQ section heading exists
    await expect(
      page.getByText(/Frequently Asked Questions/i).first()
    ).toBeVisible();

    // Verify at least one FAQ question is present
    await expect(
      page.getByText(/What is NextRung/i).first()
    ).toBeVisible();

    await screenshot(page, "help-faq-section");
  });

  test("expands and collapses FAQ accordion", async ({ page }) => {
    await page.goto("/#/help");
    await waitForApp(page);

    // Find a FAQ question and click to expand
    const faqQuestion = page
      .getByText(/How long does an assessment take/i)
      .first();
    await expect(faqQuestion).toBeVisible();
    await faqQuestion.click();

    // Verify the answer is visible after expansion (uses em dash: 15–30)
    await expect(
      page.getByText(/15.{1,3}30 minutes/i).first()
    ).toBeVisible();

    // Click again to collapse
    await faqQuestion.click();

    // The answer should become hidden
    await expect(
      page.getByText(/15.{1,3}30 minutes/i).first()
    ).not.toBeVisible({ timeout: 3000 });

    await screenshot(page, "help-faq-accordion");
  });

  test("help page is accessible to non-admin users", async ({ page }) => {
    // Switch to reader user
    await page.request.post("/api/v1/dev/switch-user", {
      data: { userType: "reader" },
    });

    await page.goto("/#/help");
    await waitForApp(page);

    // Help should still be accessible
    await expect(
      page.getByRole("heading", { name: /Help Center/i })
    ).toBeVisible();

    await screenshot(page, "help-reader-access");
  });
});
