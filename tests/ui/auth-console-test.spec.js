const { test, expect } = require('@playwright/test');
const { getDeploymentUrl } = require('./utils/env');
const DEPLOYMENT_URL = getDeploymentUrl();
if (!DEPLOYMENT_URL) test.describe.configure({ mode: 'skip' });

test('Authentication Console Test', async ({ page }) => {
  console.log('🔍 Testing authentication in console...');
  
  const consoleMessages = [];
  page.on('console', msg => {
    consoleMessages.push({
      type: msg.type(),
      text: msg.text(),
      timestamp: new Date().toISOString()
    });
  });
  
  await page.goto(DEPLOYMENT_URL + '/');
  
  // Wait for the application to fully load
  await page.waitForLoadState('networkidle');
  await page.waitForTimeout(5000);
  
  console.log('📊 All Console Messages:');
  consoleMessages.forEach((msg, index) => {
    console.log(`${index + 1}. [${msg.type}] ${msg.text}`);
  });
  
  // Check for specific authentication-related messages
  const authMessages = consoleMessages.filter(msg => 
    msg.text.includes('MSAL') || 
    msg.text.includes('Authentication') || 
    msg.text.includes('Development User') ||
    msg.text.includes('UPN') ||
    msg.text.includes('Unauthorized')
  );
  
  console.log('\n🔐 Authentication-related messages:');
  authMessages.forEach((msg, index) => {
    console.log(`${index + 1}. [${msg.type}] ${msg.text}`);
  });
  
  // Check for 401 errors
  const unauthorizedErrors = consoleMessages.filter(msg => 
    msg.text.includes('401') || msg.text.includes('Unauthorized')
  );
  
  console.log('\n❌ 401/Unauthorized errors:', unauthorizedErrors.length);
  unauthorizedErrors.forEach((msg, index) => {
    console.log(`${index + 1}. [${msg.type}] ${msg.text}`);
  });
  
  // Take screenshot
  await page.screenshot({ path: 'auth-console-test.png' });
  
  console.log('✅ Authentication console test completed');
});
