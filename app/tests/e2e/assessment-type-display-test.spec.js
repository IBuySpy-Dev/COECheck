const { test, expect } = require('@playwright/test');

test.describe('Assessment Type Display Fix', () => {
    test('should display correct assessment types instead of Unknown', async ({ page }) => {
        console.log('Testing assessment type display fix...');

        // Navigate to the application
    const { getDeploymentUrl } = require('./utils/env');
    const DEPLOYMENT_URL = getDeploymentUrl();
    if (!DEPLOYMENT_URL) test.describe.configure({ mode: 'skip' });
    await page.goto(DEPLOYMENT_URL);

        // Wait for page to load
        await page.waitForLoadState('networkidle');

        // Wait for assessments table to be visible
        await page.waitForSelector('table', { timeout: 10000 });

        // Check for assessment type columns
        const assessmentTypeCells = await page.locator('td').filter({ hasText: /readiness|delivery|COE|GitHub|Unknown/ }).allTextContents();
        
        console.log('Assessment type cells found:', assessmentTypeCells);

        // Should not have "Unknown" entries if the fix is working
        const unknownCount = assessmentTypeCells.filter(text => text.trim() === 'Unknown').length;
        console.log('Number of "Unknown" assessment types:', unknownCount);

        // Check for expected assessment types
        const hasValidTypes = assessmentTypeCells.some(text => 
            text.includes('Readiness') || 
            text.includes('Delivery') || 
            text.includes('COE') || 
            text.includes('GitHub') ||
            text.includes('Assessment')
        );

        console.log('Has valid assessment types:', hasValidTypes);

        // Test that the table is displaying assessment data
        const tableRows = await page.locator('tbody tr').count();
        console.log('Number of assessment rows:', tableRows);

        // If there are assessments, there should be fewer "Unknown" types
        if (tableRows > 0) {
            expect(unknownCount).toBeLessThan(tableRows);
            expect(hasValidTypes).toBe(true);
        }

        console.log('✅ Assessment type display test completed');
    });

    test('should test getAssessmentTypeDisplay function directly', async ({ page }) => {
        console.log('Testing getAssessmentTypeDisplay function...');

    const { getDeploymentUrl } = require('./utils/env');
    const DEPLOYMENT_URL = getDeploymentUrl();
    if (!DEPLOYMENT_URL) test.describe.configure({ mode: 'skip' });
    await page.goto(DEPLOYMENT_URL);
        await page.waitForLoadState('networkidle');

        // Wait for Angular to initialize
        await page.waitForFunction(() => {
            return window.angular && 
                   window.angular.element(document.body).injector() &&
                   window.angular.element(document.body).scope();
        }, { timeout: 10000 });

        // Test the function with different assessment data structures
        const testResults = await page.evaluate(() => {
            const scope = window.angular.element(document.body).scope();
            
            // Test cases matching the API response structure
            const testCases = [
                // Simple assessment with "type" field
                { type: 'readiness', title: 'Team Readiness Assessment' },
                { type: 'delivery', title: 'Delivery Process Assessment' },
                
                // Complex assessment with assessmentType.title
                { 
                    assessmentType: { id: 'coecheck', title: 'COE Readiness Assessment' },
                    assessmentTitle: 'COE Readiness Assessment'
                },
                
                // Assessment with assessmentTitle
                { assessmentTitle: 'GitHub Skills Assessment' },
                
                // Legacy format with group
                { group: 'Development Team' },
                
                // Empty/malformed assessment
                {}
            ];

            const results = testCases.map(assessment => {
                const result = scope.getAssessmentTypeDisplay(assessment);
                return {
                    input: assessment,
                    output: result
                };
            });

            return results;
        });

        console.log('Function test results:');
        testResults.forEach((result, index) => {
            console.log(`Test ${index + 1}:`, result.output);
            console.log(`  Input:`, JSON.stringify(result.input));
        });

        // Verify the expected outputs
        expect(testResults[0].output).toBe('Readiness'); // capitalized type
        expect(testResults[1].output).toBe('Delivery'); // capitalized type
        expect(testResults[2].output).toBe('COE Readiness Assessment'); // assessmentType.title
        expect(testResults[3].output).toBe('GitHub Skills Assessment'); // assessmentTitle
        expect(testResults[4].output).toBe('Development Team'); // group
        expect(testResults[5].output).toBe('Unknown'); // fallback

        console.log('✅ All function tests passed!');
    });
});
