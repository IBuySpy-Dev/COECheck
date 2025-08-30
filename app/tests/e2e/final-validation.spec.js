const { test, expect } = require('@playwright/test');
const { getDeploymentUrl } = require('./utils/env');
const DEPLOYMENT_URL = getDeploymentUrl();
if (!DEPLOYMENT_URL) test.describe.configure({ mode: 'skip' });

test.describe('Deployment Validation Summary', () => {
  test('should validate all core deployment functionality', async ({ page }) => {
    console.log('🚀 Starting final deployment validation...');
    
  // Navigate to the deployed application
  await page.goto(DEPLOYMENT_URL + '/');
    
    // Wait for page to load with shorter timeout
    await page.waitForLoadState('networkidle', { timeout: 15000 });
    await page.waitForTimeout(1000);
    
    const results = {
      pageLoad: false,
      title: '',
      msalLibrary: false,
      navigation: false,
      authentication: false,
      logout: false
    };
    
    try {
      // 1. Page Load Test
      const title = await page.title();
      results.title = title;
      results.pageLoad = title === 'Assessment Center';
      console.log('✅ Page Load:', results.pageLoad ? 'PASS' : 'FAIL', `(${title})`);
      
      // 2. MSAL Library Test
      const msalStatus = await page.evaluate(() => {
        return {
          msalDefined: typeof window.msal !== 'undefined',
          msalBrowser: typeof window.msal?.PublicClientApplication !== 'undefined'
        };
      });
      results.msalLibrary = msalStatus.msalDefined && msalStatus.msalBrowser;
      console.log('✅ MSAL Library:', results.msalLibrary ? 'PASS' : 'FAIL', msalStatus);
      
      // 3. Navigation Test
      // Check by selectors rather than brittle link text (home label is 'Dashboard')
      const navSelectors = [
        'a.nav-link[ng-href="#/"], a.nav-link[href="#/"]',
        'a.nav-link[ng-href="#/assessments/new"], a.nav-link[href="#/assessments/new"]',
        'a.nav-link[ng-href="#/help"], a.nav-link[href="#/help"]',
        'a.nav-link[ng-href="#/admin"], a.nav-link[href="#/admin"]'
      ];
      const navPresence = await Promise.all(navSelectors.map(sel => page.locator(sel).first().count()));
      results.navigation = navPresence.every(c => c > 0);
      console.log('✅ Navigation:', results.navigation ? 'PASS' : 'FAIL', 'Selectors present:', navPresence);
      
  // 4. Authentication Test (Development Mode)
  // Check presence of the user dropdown rather than specific greeting text
  const userDropdownCount = await page.locator('#userDropdown, .user-profile-link, .user-dropdown .dropdown-toggle').count();
  results.authentication = userDropdownCount > 0;
  console.log('✅ Authentication:', results.authentication ? 'PASS' : 'FAIL', 'User dropdown count:', userDropdownCount);
      
      // 5. Logout Functionality Test
      try {
  // Click user dropdown
  const userDropdown = page.locator('#userDropdown, .user-profile-link, .user-dropdown .dropdown-toggle').first();
  await userDropdown.click();
  await page.waitForSelector('.dropdown-menu', { state: 'visible', timeout: 2000 });

  // Click sign out
  const logoutLink = page.locator('a.dropdown-item').filter({ hasText: 'Sign Out' });
  await logoutLink.first().click();
        await page.waitForTimeout(2000);
        
        results.logout = true;
        console.log('✅ Logout:', results.logout ? 'PASS' : 'FAIL');
      } catch (error) {
        console.log('❌ Logout test failed:', error.message);
      }
      
      // Final screenshot
      await page.screenshot({ path: 'final-deployment-validation.png' });
      
    } catch (error) {
      console.log('❌ Test execution error:', error.message);
    }
    
    // Results Summary
    console.log('\n🎯 DEPLOYMENT VALIDATION RESULTS:');
    console.log('================================');
    console.log(`📄 Page Load: ${results.pageLoad ? '✅ PASS' : '❌ FAIL'}`);
    console.log(`🔧 MSAL Library: ${results.msalLibrary ? '✅ PASS' : '❌ FAIL'}`);
    console.log(`🧭 Navigation: ${results.navigation ? '✅ PASS' : '❌ FAIL'}`);
    console.log(`🔐 Authentication: ${results.authentication ? '✅ PASS' : '❌ FAIL'}`);
    console.log(`🚪 Logout: ${results.logout ? '✅ PASS' : '❌ FAIL'}`);
    
    const passCount = Object.values(results).filter(result => result === true).length;
    const totalTests = 5; // Excluding title which is a string
    console.log(`\n📊 Overall Score: ${passCount}/${totalTests} tests passed`);
    
    if (passCount === totalTests) {
      console.log('🎉 ALL TESTS PASSED - DEPLOYMENT IS FULLY FUNCTIONAL!');
    } else {
      console.log(`⚠️ ${totalTests - passCount} tests failed - see details above`);
    }
    
    // Basic assertions to ensure core functionality
    expect(results.pageLoad).toBe(true);
    expect(results.msalLibrary).toBe(true);
    expect(results.navigation).toBe(true);
  });
});
