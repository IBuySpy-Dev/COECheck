module.exports = function (app) {

    // In development mode, use the simplified routes without authentication
    // Use production_local to test MSAL authentication locally
    if (process.env.NODE_ENV === 'development') {
        console.log('Using development routes');
        // Use dev-routes.js which has simplified routes without authentication
        const devRoutes = require('../routes/dev-routes');
        
        // Environment route (common to both modes)
        app.use('/api/environment', require('../routes/environment'));
        app.use('/api/ui', require('../routes/ui'));
        
        // Development-specific routes FIRST (before conflicting middleware)
        app.get('/api/dev/users', devRoutes.getMockUsers);  // Get available mock users
        app.post('/api/dev/switch-user', devRoutes.switchMockUser);  // Switch between mock users
        
        // Override standard routes with development versions
        app.get('/api/schema', devRoutes.getSchema);
        app.get('/api/schema/:assessmentType', devRoutes.getSchema);  
        app.get('/api/assessments', devRoutes.getAssessments);
        app.get('/api/assessments/:id', devRoutes.getAssessment);  
        app.post('/api/assessments/my', devRoutes.getMyAssessments);  
        app.post('/api/assessments', devRoutes.createAssessment);  
        app.delete('/api/assessments/:id', devRoutes.deleteAssessment);  
        app.get('/api/assessment-types', devRoutes.getAssessmentTypes);
        app.get('/api/assessment-types/available', devRoutes.getAvailableAssessmentTypes);
        app.get('/api/assessment-types/default', devRoutes.getDefaultAssessmentType);
        app.get('/api/documentation', devRoutes.getDocumentation);
        app.get('/api/documentation/help', devRoutes.getHelp);  
        app.get('/api/user', devRoutes.getUserInfo);  // Override user info for development
        
        // OBO test routes for development
        app.use('/api/user-obo', require('../routes/user-obo'));
        // CDN diagnostics
        app.use('/api/cdn', require('../routes/cdn-test'));
        // Test routes for MSAL and RBAC testing
        app.use('/api/test', require('../routes/test'));
        // Debug routes for troubleshooting authentication and RBAC
        app.use('/api/debug', require('../routes/debug'));
        
        // Serve the MSAL test page
        app.get('/test/msal-rbac', function(req, res) {
            res.sendFile(require('path').join(__dirname, '../public/msal-rbac-test.html'));
        });
        
        // Serve the RBAC debug console
        app.get('/debug-rbac', function(req, res) {
            res.sendFile(require('path').join(__dirname, '../public/debug-rbac.html'));
        });
        
        // These middleware routes won't override the specific routes above
        app.use('/api/assessment-instances', require('../routes/assessment-instances'));
    } else {
        // In production, use the regular routes with authentication
        console.log('Using production routes with OBO flow');
        // Custom routes
        app.use('/api/assessments', require('../routes/assessments'));
        app.use('/api/schema', require('../routes/schema'));
        app.use('/api/environment', require('../routes/environment'));
        app.use('/api/documentation', require('../routes/documentation'));
        app.use('/api/ui', require('../routes/ui'));
        // User information route (for RBAC) - requires authentication
        const authenticate = require('../middleware/authenticate');
        app.use('/api/user', authenticate, require('../routes/user'));
        // OBO-enabled user routes for Microsoft Graph integration
        app.use('/api/user-obo', require('../routes/user-obo'));
        // CDN diagnostics
        app.use('/api/cdn', require('../routes/cdn-test'));
        // Test routes for MSAL and RBAC testing
        app.use('/api/test', require('../routes/test'));
        // Debug routes for troubleshooting authentication and RBAC
        app.use('/api/debug', require('../routes/debug'));
        
        // Serve the MSAL test page
        app.get('/test/msal-rbac', function(req, res) {
            res.sendFile(require('path').join(__dirname, '../public/msal-rbac-test.html'));
        });
        
        // Serve the RBAC debug console  
        app.get('/debug-rbac', function(req, res) {
            res.sendFile(require('path').join(__dirname, '../public/debug-rbac.html'));
        });
        
        // Multi-assessment system routes
        app.use('/api/assessment-types', require('../routes/assessment-types'));
        app.use('/api/assessment-instances', require('../routes/assessment-instances'));
    }

    // 404
    app.use(function (req, res, next) {
        res.status(404).send('No content could be located at this URL.');
    });

};