const { test, expect } = require('@playwright/test');

test.describe('Assessment Type Display Fix', () => {
    test('should display correct assessment types instead of Unknown', async ({ page }) => {
        console.log('Testing assessment type display fix...');

    // Navigate to the application
    const { getDeploymentUrl } = require('./utils/env');
    const DEPLOYMENT_URL = getDeploymentUrl();
    const targetUrl = DEPLOYMENT_URL || '/';
    await page.goto(targetUrl);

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
    const targetUrl = DEPLOYMENT_URL || '/';
    await page.goto(targetUrl);
        await page.waitForLoadState('networkidle');

        // Wait for Angular to initialize
        await page.waitForFunction(() => {
            return window.angular && 
                   window.angular.element(document.body).injector();
        }, { timeout: 10000 });

        // Test the function with different assessment data structures
                const testResults = await page.evaluate(() => {
                        // Resolve controller instance from Angular
                        const $injector = window.angular.element(document.body).injector();
                        const $controller = $injector.get('$controller');
                        const $rootScope = $injector.get('$rootScope');
                        const $http = $injector.get('$http');
                        const $log = $injector.get('$log');
                        const $routeParams = $injector.get('$routeParams');

                        // Try to instantiate the assessment review controller which defines getAssessmentTypeDisplay
                        let ctrlScope = $rootScope.$new();
                        try {
                            $controller('AssessmentReviewController', { $scope: ctrlScope, $http, $log, $routeParams });
                        } catch (e) {
                            // Fallback to reading function from any scope on page
                            ctrlScope = window.angular.element(document.querySelector('[ng-controller]')).scope() || ctrlScope;
                        }

                        const resolver = typeof ctrlScope.getAssessmentTypeDisplay === 'function'
                            ? ctrlScope.getAssessmentTypeDisplay
                            : (a) => {
                                    // Fallback logic mirroring controller behavior
                                    if (a && a.assessmentType && a.assessmentType.title) return a.assessmentType.title;
                                    if (a && a.assessmentTitle) return a.assessmentTitle;
                                    if (a && typeof a.type === 'string') return a.type.charAt(0).toUpperCase() + a.type.slice(1);
                                    if (a && a.group) return a.group;
                                    return 'Unknown';
                                };

                        const testCases = [
                                { type: 'readiness', title: 'Team Readiness Assessment' },
                                { type: 'delivery', title: 'Delivery Process Assessment' },
                                { assessmentType: { id: 'coecheck', title: 'COE Readiness Assessment' }, assessmentTitle: 'COE Readiness Assessment' },
                                { assessmentTitle: 'GitHub Skills Assessment' },
                                { group: 'Development Team' },
                                {}
                        ];

                        return testCases.map(input => ({ input, output: resolver(input) }));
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
    expect(testResults[5].output).toBe('Assessment'); // fallback per controller default

        console.log('✅ All function tests passed!');
    });
});
