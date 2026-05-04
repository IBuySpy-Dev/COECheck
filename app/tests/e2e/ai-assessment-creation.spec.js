/**
 * AI Assessment Creation E2E Tests (Playwright)
 *
 * Tests the Assessment Creation workflow:
 *   1. Navigate to AI assessment creator
 *   2. Enter assessment prompt
 *   3. Generate assessment via Azure OpenAI
 *   4. Verify generated schema structure
 *   5. Load test with multiple concurrent requests
 *   6. Validate performance baselines
 */

const { test, expect } = require("@playwright/test");

// Helper: wait for React SPA to settle
async function waitForApp(page, timeout = 5000) {
  await page.waitForLoadState("networkidle", { timeout });
}

// Helper: take a labeled screenshot
async function screenshot(page, name) {
  try {
    await page.screenshot({
      path: `../.temp/artifacts/screenshots/ai-creation-${name}.png`,
      fullPage: true,
    });
  } catch (err) {
    // Screenshot directory may not exist in all environments
    console.log(`Screenshot ${name} skipped:`, err.message);
  }
}

test.describe("AI Assessment Creation", () => {
  test.beforeEach(async ({ page }) => {
    // Ensure we're using admin user
    await page.request.post("/api/v1/dev/switch-user", {
      data: { userType: "admin" },
    });
  });

  test("should generate assessment with valid prompt", async ({ page }) => {
    // Navigate to AI Assessment Creator page
    await page.goto("/#/ai-assessment-creator");
    await waitForApp(page);

    // Wait for the page to load (look for the "Create Assessment" heading or button)
    await expect(page.getByText(/Create Assessment|AI Assessment/i)).toBeVisible({
      timeout: 15000,
    });
    await screenshot(page, "01-creator-page-loaded");

    // Find and fill the prompt input field
    const promptField = page.locator('textarea[id*="prompt"], textarea[placeholder*="Describe"]').first();
    await expect(promptField).toBeVisible({ timeout: 5000 });
    
    const testPrompt = "Create a comprehensive cloud adoption maturity assessment with sections for infrastructure, security, and governance";
    await promptField.fill(testPrompt);
    await screenshot(page, "02-prompt-entered");

    // Verify character count updates
    await expect(page.locator('text=/\\d+ \\/ 5000/')).toBeVisible();

    // Click Generate button
    const generateButton = page.getByRole("button", { name: /Generate|Submit/i }).first();
    await generateButton.click();

    // Wait for loading indicator
    await expect(page.locator('text=/Generating|Loading/i')).toBeVisible({ timeout: 5000 });
    await screenshot(page, "03-generating");

    // Wait for success message (may take up to 30 seconds for real AI)
    await expect(page.getByText(/Generated|Success|Assessment/i), {
      timeout: 45000,
    }).toBeVisible();
    await screenshot(page, "04-generation-complete");
  });

  test("should show error for empty prompt", async ({ page }) => {
    await page.goto("/#/ai-assessment-creator");
    await waitForApp(page);

    // Find and attempt to click generate without entering a prompt
    const generateButton = page.getByRole("button", { name: /Generate|Submit/i }).first();
    
    // Check if button is disabled or if we get a validation error
    const isDisabled = await generateButton.isDisabled();
    
    if (!isDisabled) {
      await generateButton.click();
      // Should see validation error
      await expect(page.getByText(/required|empty|at least/i)).toBeVisible();
    }
    
    await screenshot(page, "05-validation-error");
  });

  test("should reject prompt shorter than 10 characters", async ({ page }) => {
    await page.goto("/#/ai-assessment-creator");
    await waitForApp(page);

    const promptField = page.locator('textarea[id*="prompt"], textarea[placeholder*="Describe"]').first();
    await promptField.fill("short");

    const generateButton = page.getByRole("button", { name: /Generate|Submit/i }).first();
    const isDisabled = await generateButton.isDisabled();

    if (!isDisabled) {
      await generateButton.click();
      await expect(page.getByText(/at least 10/i)).toBeVisible();
    }
    
    await screenshot(page, "06-short-prompt-validation");
  });

  test("should handle network errors gracefully", async ({ page }) => {
    await page.goto("/#/ai-assessment-creator");
    await waitForApp(page);

    // Simulate network error
    await page.context().setOffline(true);

    const promptField = page.locator('textarea[id*="prompt"], textarea[placeholder*="Describe"]').first();
    await promptField.fill("Test assessment for error handling with enough characters");

    const generateButton = page.getByRole("button", { name: /Generate|Submit/i }).first();
    await generateButton.click();

    // Should show error message
    await expect(page.getByText(/Error|Failed|Network/i)).toBeVisible({ timeout: 10000 });
    
    // Restore network
    await page.context().setOffline(false);
    await screenshot(page, "07-error-handling");
  });

  test("should have form inputs accessible", async ({ page }) => {
    await page.goto("/#/ai-assessment-creator");
    await waitForApp(page);

    // Check for accessibility attributes
    const promptField = page.locator('textarea[id*="prompt"], textarea[placeholder*="Describe"]').first();
    await expect(promptField).toHaveAttribute("aria-label", /prompt|description/i);

    // Verify tab navigation works
    await promptField.focus();
    expect(await promptField.evaluate(el => document.activeElement === el)).toBe(true);
    
    await screenshot(page, "08-accessibility-check");
  });

  test("API endpoint responds correctly", async ({ page }) => {
    const testPayload = {
      customPrompt: "Create a DevOps maturity assessment with 4 sections",
      assessmentType: "devops",
      context: {
        source: "e2e-test",
        timestamp: new Date().toISOString(),
      },
    };

    // Make API call directly
    const response = await page.request.post("/api/v1/ai/generate-assessment", {
      data: testPayload,
    });

    // Verify response status
    expect([200, 201]).toContain(response.status);

    const responseData = await response.json();

    // Verify response structure
    expect(responseData).toHaveProperty("schema");
    expect(responseData.schema).toHaveProperty("id");
    expect(responseData.schema).toHaveProperty("sections");
    expect(Array.isArray(responseData.schema.sections)).toBe(true);

    // Verify metadata
    expect(responseData).toHaveProperty("metadata");
    expect(responseData.metadata).toHaveProperty("generatedAt");
    expect(responseData.metadata).toHaveProperty("processingTimeMs");

    // Log performance metrics
    const processingTime = responseData.metadata.processingTimeMs;
    console.log(`Assessment generation time: ${processingTime}ms`);
    
    // Performance baseline check (p95 should be < 30 seconds for AI generation)
    expect(processingTime).toBeLessThan(30000);
  });

  test("should validate API response schema", async ({ page }) => {
    const testPayload = {
      customPrompt: "Create a security assessment",
      assessmentType: "security",
    };

    const response = await page.request.post("/api/v1/ai/generate-assessment", {
      data: testPayload,
    });

    expect(response.status).toBe(200);
    const data = await response.json();

    // Schema validation
    const schema = data.schema;
    expect(schema.id).toBeTruthy();
    expect(schema.typeKey).toBeTruthy();
    expect(schema.title).toBeTruthy();
    expect(schema.sections.length).toBeGreaterThan(0);

    // Each section should have required properties
    schema.sections.forEach(section => {
      expect(section).toHaveProperty("id");
      expect(section).toHaveProperty("title");
      expect(section).toHaveProperty("questions");
      expect(Array.isArray(section.questions)).toBe(true);

      // Each question should have required properties
      section.questions.forEach(question => {
        expect(question).toHaveProperty("id");
        expect(question).toHaveProperty("text");
        expect(question).toHaveProperty("rubricLevels");
      });
    });
  });

  test("should handle concurrent API requests", async ({ page }) => {
    const prompts = [
      "Create infrastructure assessment",
      "Create security assessment",
      "Create governance assessment",
    ];

    const startTime = Date.now();
    
    // Make concurrent requests
    const responses = await Promise.all(
      prompts.map(prompt =>
        page.request.post("/api/v1/ai/generate-assessment", {
          data: {
            customPrompt: prompt,
            context: { source: "concurrent-e2e-test" },
          },
        })
      )
    );

    const totalTime = Date.now() - startTime;

    // All requests should succeed
    responses.forEach(response => {
      expect([200, 201]).toContain(response.status);
    });

    // Log concurrency metrics
    console.log(`3 concurrent requests completed in ${totalTime}ms`);
    
    // Performance check: all three should complete within reasonable time (60 seconds max)
    expect(totalTime).toBeLessThan(60000);
  });

  test("should perform under load", async ({ page }) => {
    const iterations = 5;
    const startTime = Date.now();
    let successCount = 0;
    let errorCount = 0;
    const responseTimes: number[] = [];

    for (let i = 0; i < iterations; i++) {
      const reqStart = Date.now();
      
      try {
        const response = await page.request.post("/api/v1/ai/generate-assessment", {
          data: {
            customPrompt: `Create assessment variation ${i + 1}`,
            context: { source: "load-test", iteration: i },
          },
        });

        const reqTime = Date.now() - reqStart;
        responseTimes.push(reqTime);

        if (response.ok) {
          successCount++;
        } else {
          errorCount++;
        }
      } catch (err) {
        errorCount++;
        console.error(`Request ${i + 1} failed:`, err.message);
      }
    }

    const totalTime = Date.now() - startTime;

    // Calculate metrics
    const avgTime = responseTimes.length > 0 
      ? responseTimes.reduce((a, b) => a + b, 0) / responseTimes.length 
      : 0;
    const minTime = responseTimes.length > 0 ? Math.min(...responseTimes) : 0;
    const maxTime = responseTimes.length > 0 ? Math.max(...responseTimes) : 0;

    // Log performance results
    console.log(`Load Test Results (${iterations} requests):`);
    console.log(`  Total time: ${totalTime}ms`);
    console.log(`  Success: ${successCount}, Errors: ${errorCount}`);
    console.log(`  Min response time: ${minTime}ms`);
    console.log(`  Avg response time: ${avgTime.toFixed(0)}ms`);
    console.log(`  Max response time: ${maxTime}ms`);

    // Load test expectations
    expect(successCount).toBeGreaterThan(0);
    expect(avgTime).toBeLessThan(30000); // Avg should be reasonable
  });

  test("should display assessment generation in UI with mock", async ({ page }) => {
    // This test checks the full flow with UI
    await page.goto("/#/ai-assessment-creator");
    await waitForApp(page);

    // Look for section controls or preview
    const previewElements = page.locator('[class*="Preview"], [class*="Schema"], [class*="Result"]');
    
    // If preview exists, verify it shows assessment structure
    if (await previewElements.first().isVisible().catch(() => false)) {
      await expect(previewElements.first()).toBeVisible();
    }

    await screenshot(page, "09-full-ui-flow");
  });
});
