const { test, expect } = require("@playwright/test");

test("Simple connectivity test", async ({ page }) => {
  await page.goto("/"); // Use relative URL, baseURL will be prepended automatically
  await expect(page).toHaveTitle(/Milepost/);
  console.log("✅ Simple connectivity test passed");
});
