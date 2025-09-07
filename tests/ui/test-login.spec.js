const { test, expect } = require('@playwright/test');

test('Test Entra ID Login Popup', async ({ page }) => {
    console.log('🔐 Testing Entra ID login functionality...');
    
    // Go to the app
    await page.goto('https://aca-REDACTED.REDACTED-ACA-ENV.swedencentral.azurecontainerapps.io');
    await page.waitForLoadState('networkidle');
    await page.waitForTimeout(3000);
    
    // Check if MSAL library is loaded
    const msalStatus = await page.evaluate(() => {
        return {
            msalExists: typeof window.msal !== 'undefined',
            publicClientExists: typeof window.msal?.PublicClientApplication !== 'undefined',
            currentUrl: window.location.href
        };
    });
    
    console.log('🔍 MSAL Status:', msalStatus);
    
    // Check the environment
    const envResponse = await page.goto('https://aca-REDACTED.REDACTED-ACA-ENV.swedencentral.azurecontainerapps.io/api/environment');
    const envData = await envResponse.json();
    console.log('🌍 Environment:', envData.env);
    console.log('🔑 AAD Config:', { 
        hasClientId: !!envData.aad_client_id, 
        hasTenantId: !!envData.aad_tenant_id 
    });
    
    // Go back to main app
    await page.goto('https://aca-REDACTED.REDACTED-ACA-ENV.swedencentral.azurecontainerapps.io');
    await page.waitForLoadState('networkidle');
    await page.waitForTimeout(3000);
    
    // Look for login button
    const loginButton = page.locator('a:has-text("Sign In"), button:has-text("Sign In")');
    const loginVisible = await loginButton.count() > 0;
    console.log('🔑 Login button visible:', loginVisible);
    
    if (loginVisible) {
        console.log('✅ Login button found - testing click...');
        
        // Listen for popup or navigation
        const popup = page.waitForEvent('popup').catch(() => null);
        
        await loginButton.first().click();
        await page.waitForTimeout(2000);
        
        const popupPage = await popup;
        if (popupPage) {
            console.log('🎉 SUCCESS: Login popup opened!');
            const popupUrl = popupPage.url();
            console.log('📍 Popup URL:', popupUrl);
            
            if (popupUrl.includes('login.microsoftonline.com')) {
                console.log('✅ PERFECT: Redirected to Microsoft login!');
            }
            
            await popupPage.close();
        } else {
            console.log('❌ No popup opened - checking for navigation...');
            const currentUrl = page.url();
            console.log('📍 Current URL:', currentUrl);
            
            if (currentUrl.includes('login.microsoftonline.com')) {
                console.log('✅ Redirected to Microsoft login page!');
            } else {
                console.log('❌ No redirect to Microsoft login');
            }
        }
    } else {
        console.log('❌ No login button found - app might be in development mode');
    }
    
    // Check for any console errors
    const logs = [];
    page.on('console', msg => logs.push(msg.text()));
    
    await page.reload();
    await page.waitForTimeout(3000);
    
    const errorLogs = logs.filter(log => log.includes('error') || log.includes('Error'));
    if (errorLogs.length > 0) {
        console.log('⚠️ Console errors found:', errorLogs);
    } else {
        console.log('✅ No console errors detected');
    }
});
