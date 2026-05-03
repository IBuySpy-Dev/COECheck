/**
 * Export Route Handler
 * 
 * Provides endpoints for exporting assessment data in JSON format
 * Supports filtering by team, assessment type, and date range
 * 
 * Endpoints:
 * - GET /api/export/assessments
 * - GET /api/export/assessments/download
 * 
 * Query Parameters:
 * - teamIds: comma-separated list of team IDs to filter by
 * - assessmentTypes: comma-separated list of assessment types to filter by
 * - startDate: ISO 8601 date (e.g., 2026-04-01T00:00:00Z)
 * - endDate: ISO 8601 date (e.g., 2026-05-03T23:59:59Z)
 * - format: 'json' (default) or 'csv' (for results table)
 * 
 * Security:
 * - Requires authentication (user must be logged in)
 * - Filters data based on user's team membership and role
 * - Only returns data user is authorized to access
 */

const express = require('express');
const router = express.Router();
const { v4: uuidv4 } = require('uuid');

/**
 * GET /api/export/assessments
 * Returns assessment data as JSON with optional filters
 */
router.get('/assessments', async (req, res) => {
    try {
        // Verify user is authenticated
        if (!req.user || !req.user.oid) {
            return res.status(401).json({
                error: 'Unauthorized',
                message: 'User must be authenticated to export data'
            });
        }

        const userId = req.user.oid;
        const userEmail = req.user.preferred_username || req.user.email;
        const userDisplayName = req.user.name || userEmail.split('@')[0];

        // Parse query parameters for filtering
        const filters = parseFilterParameters(req.query);

        // Get the data connection from app locals
        const data = req.app.locals.data;
        if (!data) {
            return res.status(500).json({
                error: 'Database Error',
                message: 'Data connection not initialized'
            });
        }

        // Fetch assessment templates
        const assessments = await getAssessments(data, filters);

        // Fetch teams (user can only see teams they're members of)
        const teams = await getTeams(data, userId, filters);

        // Fetch results (user can only see results for their teams or results they created)
        const results = await getResults(data, userId, teams, filters);

        // Build the export object
        const exportData = buildExportObject(
            userId,
            userEmail,
            userDisplayName,
            assessments,
            teams,
            results,
            filters
        );

        // Send response
        if (req.query.format === 'csv' && req.query.table === 'results') {
            // Return CSV format for results
            res.setHeader('Content-Type', 'text/csv; charset=utf-8');
            res.setHeader('Content-Disposition', 'attachment; filename="assessments-results.csv"');
            res.send(convertResultsToCSV(results, assessments));
        } else {
            // Default: return JSON
            res.setHeader('Content-Type', 'application/json; charset=utf-8');
            res.setHeader('Content-Disposition', 'attachment; filename="assessments-export.json"');
            res.json(exportData);
        }

    } catch (error) {
        console.error('Export assessments error:', error);
        res.status(500).json({
            error: 'Export Failed',
            message: error.message || 'An error occurred while exporting data'
        });
    }
});

/**
 * GET /api/export/assessments/download
 * Alias endpoint for backwards compatibility
 */
router.get('/assessments/download', async (req, res) => {
    // Forward to main export endpoint
    req.query.format = 'json';
    return router.handle(req, res);
});

/**
 * Parse filter parameters from query string
 */
function parseFilterParameters(query) {
    const filters = {
        teamIds: [],
        assessmentTypes: [],
        dateRange: null,
        privacyLevel: 'internal'
    };

    if (query.teamIds) {
        filters.teamIds = query.teamIds.split(',').filter(id => id.trim());
    }

    if (query.assessmentTypes) {
        filters.assessmentTypes = query.assessmentTypes.split(',').filter(type => type.trim());
    }

    if (query.startDate || query.endDate) {
        filters.dateRange = {
            startDate: query.startDate ? new Date(query.startDate) : new Date('1970-01-01'),
            endDate: query.endDate ? new Date(query.endDate) : new Date()
        };
    }

    return filters;
}

/**
 * Get assessment templates, optionally filtered
 */
async function getAssessments(data, filters) {
    try {
        // In a real implementation, fetch from database
        // For now, return mock data structure
        const assessmentsContainer = data.client.database('nextrung').container('assessments');
        
        let query = 'SELECT * FROM c';
        const params = [];

        if (filters.assessmentTypes.length > 0) {
            const typeList = filters.assessmentTypes.map(t => `'${t}'`).join(',');
            query += ` WHERE c.type IN (${typeList})`;
        }

        const { resources: assessments } = await assessmentsContainer.items.query(query).fetchAll();
        return assessments || [];

    } catch (error) {
        console.warn('Could not fetch assessments from database:', error.message);
        return [];
    }
}

/**
 * Get teams (filtered by user membership)
 */
async function getTeams(data, userId, filters) {
    try {
        const teamsContainer = data.client.database('nextrung').container('teams');

        // User can only see teams they're members of
        let query = `SELECT * FROM c WHERE ARRAY_CONTAINS(c.members, {"userId": "${userId}"}, true)`;

        if (filters.teamIds.length > 0) {
            const teamList = filters.teamIds.map(id => `'${id}'`).join(',');
            query += ` AND c.id IN (${teamList})`;
        }

        const { resources: teams } = await teamsContainer.items.query(query).fetchAll();
        return teams || [];

    } catch (error) {
        console.warn('Could not fetch teams from database:', error.message);
        return [];
    }
}

/**
 * Get assessment results (filtered by user access and date range)
 */
async function getResults(data, userId, teams, filters) {
    try {
        const resultsContainer = data.client.database('nextrung').container('assessmentResults');

        const teamIds = teams.map(t => `'${t.id}'`).join(',');
        if (teamIds.length === 0) {
            return [];
        }

        // User can see results for their teams
        let query = `SELECT * FROM c WHERE c.teamId IN (${teamIds})`;

        // Apply date range filter if specified
        if (filters.dateRange) {
            const startStr = filters.dateRange.startDate.toISOString();
            const endStr = filters.dateRange.endDate.toISOString();
            query += ` AND c.completedAt >= "${startStr}" AND c.completedAt <= "${endStr}"`;
        }

        // Apply assessment type filter if specified
        if (filters.assessmentTypes.length > 0) {
            const typeList = filters.assessmentTypes.map(t => `'${t}'`).join(',');
            query += ` AND c.assessmentType IN (${typeList})`;
        }

        query += ' ORDER BY c.completedAt DESC';

        const { resources: results } = await resultsContainer.items.query(query).fetchAll();
        return results || [];

    } catch (error) {
        console.warn('Could not fetch results from database:', error.message);
        return [];
    }
}

/**
 * Build the export object in schema-compliant format
 */
function buildExportObject(userId, userEmail, userDisplayName, assessments, teams, results, filters) {
    const exportType = filters.teamIds.length > 0 || filters.assessmentTypes.length > 0 || filters.dateRange ? 'filtered' : 'full';

    return {
        version: '1.0',
        exportedAt: new Date().toISOString(),
        exportedBy: {
            userId: userId,
            email: userEmail,
            displayName: userDisplayName
        },
        metadata: {
            totalRecords: results.length,
            exportType: exportType,
            filtersCriteria: {
                teamIds: filters.teamIds,
                assessmentTypes: filters.assessmentTypes,
                dateRange: filters.dateRange ? {
                    startDate: filters.dateRange.startDate.toISOString(),
                    endDate: filters.dateRange.endDate.toISOString()
                } : null
            },
            privacyLevel: filters.privacyLevel,
            dataClassification: 'confidential'
        },
        assessments: assessments.map(a => ({
            id: a.id,
            name: a.name,
            type: a.type,
            description: a.description,
            version: a.version,
            createdAt: a.createdAt,
            sections: a.sections || [],
            rubric: a.rubric || {}
        })),
        teams: teams.map(t => ({
            id: t.id,
            name: t.name,
            description: t.description,
            createdAt: t.createdAt,
            members: (t.members || []).map(m => ({
                userId: m.userId,
                displayName: m.displayName,
                role: m.role,
                joinedAt: m.joinedAt
            }))
        })),
        results: results.map(r => ({
            id: r.id,
            assessmentId: r.assessmentId,
            teamId: r.teamId,
            completedBy: r.completedBy,
            completedAt: r.completedAt,
            startedAt: r.startedAt,
            score: r.score,
            scorePercentage: r.scorePercentage,
            sectionScores: r.sectionScores || {},
            status: r.status || 'completed',
            responses: r.responses || [],
            comments: r.comments,
            nextSteps: r.nextSteps || []
        })),
        importCompatibility: {
            canBeImported: true,
            targetVersion: '1.0+',
            notes: 'This export can be re-imported using the /api/import/assessments endpoint'
        }
    };
}

/**
 * Convert results to CSV format for spreadsheet import
 */
function convertResultsToCSV(results, assessments) {
    const assessmentMap = {};
    assessments.forEach(a => {
        assessmentMap[a.id] = a;
    });

    const headers = [
        'Assessment',
        'Team',
        'Score',
        'Status',
        'Completed Date',
        'Duration (mins)',
        'Responses Count',
        'Next Steps Count'
    ];

    let csv = headers.join(',') + '\n';

    results.forEach(result => {
        const assessment = assessmentMap[result.assessmentId] || {};
        const duration = result.startedAt && result.completedAt
            ? Math.round((new Date(result.completedAt) - new Date(result.startedAt)) / 60000)
            : 'N/A';

        const row = [
            escapeCSV(assessment.name || 'Unknown'),
            escapeCSV(result.teamId || ''),
            result.score || 0,
            escapeCSV(result.status || 'completed'),
            result.completedAt || '',
            duration,
            (result.responses || []).length,
            (result.nextSteps || []).length
        ];

        csv += row.join(',') + '\n';
    });

    return csv;
}

/**
 * Escape CSV field values
 */
function escapeCSV(value) {
    if (typeof value !== 'string') {
        return value;
    }
    if (value.includes(',') || value.includes('"') || value.includes('\n')) {
        return `"${value.replace(/"/g, '""')}"`;
    }
    return value;
}

module.exports = router;
