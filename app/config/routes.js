module.exports = function (app) {

    // In development mode, use the simplified routes without authentication
    if (process.env.NODE_ENV === 'development') {
        console.log('Using development routes');
        // Use dev-routes.js which has simplified routes without authentication
        const devRoutes = require('../routes/dev-routes');
        // Register direct routes
        app.get('/api/schema', devRoutes.getSchema);
        app.get('/api/schema/:assessmentType', devRoutes.getSchema);  // Add assessment type specific schema route
        app.get('/api/assessments', devRoutes.getAssessments);
        app.get('/api/assessments/:id', devRoutes.getAssessment);  // Add single assessment route
        app.post('/api/assessments/my', devRoutes.getMyAssessments);  // Add the missing /my endpoint
        app.post('/api/assessments', devRoutes.createAssessment);  // Add POST route for assessment creation
        // Assessment Types routes for development
        app.get('/api/assessment-types', devRoutes.getAssessmentTypes);
        app.get('/api/assessment-types/available', devRoutes.getAvailableAssessmentTypes);
        app.get('/api/assessment-types/default', devRoutes.getDefaultAssessmentType);
        app.get('/api/documentation', devRoutes.getDocumentation);
        app.get('/api/documentation/help', devRoutes.getHelp);  // Add help endpoint fallback BEFORE middleware
        app.get('/api/user', devRoutes.getUserInfo);  // Add user info endpoint for development
        // Environment route is already working
        app.use('/api/environment', require('../routes/environment'));
        app.use('/api/ui', require('../routes/ui'));
        // User information route (for RBAC)
        app.use('/api/user', require('../routes/user'));
        // CDN diagnostics
        app.use('/api/cdn', require('../routes/cdn-test'));
        // Documentation route with help endpoint - AFTER specific routes
        app.use('/api/documentation', require('../routes/documentation'));
        // Multi-assessment system routes
        app.use('/api/assessment-types', require('../routes/assessment-types'));
        app.use('/api/assessment-instances', require('../routes/assessment-instances'));
    } else {
        // In production, use the regular routes with authentication
        console.log('Using production routes');
        // Custom routes
        app.use('/api/assessments', require('../routes/assessments'));
        app.use('/api/schema', require('../routes/schema'));
        app.use('/api/environment', require('../routes/environment'));
        app.use('/api/documentation', require('../routes/documentation'));
        app.use('/api/ui', require('../routes/ui'));
        // User information route (for RBAC)
        app.use('/api/user', require('../routes/user'));
        // CDN diagnostics
        app.use('/api/cdn', require('../routes/cdn-test'));
        // Multi-assessment system routes
        app.use('/api/assessment-types', require('../routes/assessment-types'));
        app.use('/api/assessment-instances', require('../routes/assessment-instances'));
    }

    // 404
    app.use(function (req, res, next) {
        res.status(404).send('No content could be located at this URL.');
    });

};