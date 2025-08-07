module.exports = function (app) {

    // In development mode, use the simplified routes without authentication
    if (process.env.NODE_ENV === 'development') {
        console.log('Using development routes');
        // Use dev-routes.js which has simplified routes without authentication
        const devRoutes = require('../routes/dev-routes');
        // Register direct routes
        app.get('/api/groups', devRoutes.getGroups);
        app.post('/api/groups', devRoutes.addGroup);  // Add POST route for group creation
        app.put('/api/groups', devRoutes.editGroup);  // Add PUT route for group editing
        app.get('/api/groups/:name/assessments', devRoutes.getGroupAssessments);  // Add group assessments route
        app.get('/api/schema', devRoutes.getSchema);
        app.get('/api/assessments', devRoutes.getAssessments);
        app.get('/api/assessments/:id', devRoutes.getAssessment);  // Add single assessment route
        app.post('/api/assessments/my', devRoutes.getMyAssessments);  // Add the missing /my endpoint
        app.post('/api/assessments', devRoutes.createAssessment);  // Add POST route for assessment creation
        app.get('/api/documentation', devRoutes.getDocumentation);
        // Environment route is already working
        app.use('/api/environment', require('../routes/environment'));
        // Documentation route with help endpoint
        app.use('/api/documentation', require('../routes/documentation'));
        app.use('/api/ui', require('../routes/ui'));
    } else {
        // In production, use the regular routes with authentication
        console.log('Using production routes');
        // Custom routes
        app.use('/api/assessments', require('../routes/assessments'));
        app.use('/api/groups', require('../routes/groups'));
        app.use('/api/schema', require('../routes/schema'));
        app.use('/api/environment', require('../routes/environment'));
        app.use('/api/documentation', require('../routes/documentation'));
        app.use('/api/ui', require('../routes/ui'));
    }

    // 404
    app.use(function (req, res, next) {
        res.status(404).send('No content could be located at this URL.');
    });

};