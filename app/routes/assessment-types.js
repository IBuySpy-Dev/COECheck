const express = require('express');
const router = express.Router();
const authenticate = require('../middleware/authenticate');
const { APP_ROLES } = require('../middleware/authorize');
const { logger, withReq } = require('../utility/logger');
const CosmosConnectionManager = require('../config/cosmos-connection-manager');
const { v4: uuidv4 } = require('uuid');
const path = require('path');
const fs = require('fs');

const cosmosManager = new CosmosConnectionManager();

// Collection names
const ASSESSMENT_TYPES_COLLECTION = 'AssessmentTypes';
const ASSESSMENT_VERSIONS_COLLECTION = 'AssessmentVersions';
const ASSESSMENT_ANALYTICS_COLLECTION = 'AssessmentAnalytics';

// Path to assessment types data file for development
const assessmentTypesPath = path.join(__dirname, '../config/dev-fallback/coecheck/data/assessment-types.json');

// Helper function to read assessment types from file (development mode)
function readAssessmentTypesFromFile() {
    try {
        const data = fs.readFileSync(assessmentTypesPath, 'utf8');
        return JSON.parse(data);
    } catch (error) {
        logger.error('Error reading assessment types', { error: error.message, stack: error.stack });
        // Return default assessment types if file doesn't exist
        return [
            {
                id: "coecheck",
                title: "COE Readiness Assessment",
                description: "Comprehensive assessment of Center of Excellence readiness",
                schema: "coecheck/schemas/schema.json",
                isDefault: true,
                isActive: true,
                created: new Date().toISOString(),
                creator: "system",
                sections: [
                    {
                        key: "readiness",
                        title: "Readiness",
                        description: "Technical readiness activities"
                    },
                    {
                        key: "delivery", 
                        title: "Delivery",
                        description: "Delivery capability activities"
                    },
                    {
                        key: "business development",
                        title: "Business Development", 
                        description: "Business development activities"
                    }
                ]
            }
        ];
    }
}

// Helper function to write assessment types to file (development mode)
function writeAssessmentTypesToFile(assessmentTypes) {
    try {
        fs.writeFileSync(assessmentTypesPath, JSON.stringify(assessmentTypes, null, 2));
        return true;
    } catch (error) {
        logger.error('Error writing assessment types', { error: error.message, stack: error.stack });
        return false;
    }
}

// Middleware to check admin permissions
const requireAdmin = (req, res, next) => {
    // In development mode, allow all users to be admin
    if (process.env.NODE_ENV === 'development') {
        return next();
    }
    
    const userRoles = req.user?.roles || [];
    if (!userRoles.includes(APP_ROLES.ADMIN) && !userRoles.includes(APP_ROLES.PLATFORM_ADMIN)) {
        return res.status(403).json({ error: 'Admin access required' });
    }
    next();
};

// GET /api/assessment-types - Get all assessment types
router.get('/', async (req, res) => {
    try {
        // In development mode, use file-based storage
        if (process.env.NODE_ENV === 'development') {
            const assessmentTypes = readAssessmentTypesFromFile();
            return res.json(assessmentTypes);
        }

        // Production mode - use Cosmos DB
        const { status, category, includeAnalytics } = req.query;
        
        let query = 'SELECT * FROM c';
        const parameters = [];
        const conditions = [];
        
        // Filter by status if provided
        if (status) {
            conditions.push('c.status = @status');
            parameters.push({ name: '@status', value: status });
        }
        
        // Filter by category if provided
        if (category) {
            conditions.push('c.category = @category');
            parameters.push({ name: '@category', value: category });
        }
        
        // Add conditions to query
        if (conditions.length > 0) {
            query += ' WHERE ' + conditions.join(' AND ');
        }
        
        query += ' ORDER BY c.name ASC';
        
        const querySpec = { query, parameters };
        let assessmentTypes;
        try {
            assessmentTypes = await cosmosManager.queryDocuments(ASSESSMENT_TYPES_COLLECTION, querySpec);
        } catch (cosmosError) {
            // Filesystem fallback when Cosmos is empty/RBAC-denied (#673)
            logger.warn('Cosmos assessment-types query failed; using filesystem fallback', withReq(req, {
                error: cosmosError.message,
            }));
            assessmentTypes = readAssessmentTypesFromFile();
            res.setHeader('X-NextRung-AssessmentTypes-Degraded', '1');
            return res.json(assessmentTypes);
        }
        
        // Include analytics data if requested
        if (includeAnalytics === 'true') {
            for (let type of assessmentTypes) {
                const analyticsQuery = {
                    query: 'SELECT * FROM c WHERE c.assessmentTypeKey = @typeKey ORDER BY c.period DESC OFFSET 0 LIMIT 1',
                    parameters: [{ name: '@typeKey', value: type.typeKey }]
                };
                try {
                    const analytics = await cosmosManager.queryDocuments(ASSESSMENT_ANALYTICS_COLLECTION, analyticsQuery);
                    type.analytics = analytics[0] || null;
                } catch (_analyticsErr) {
                    type.analytics = null;
                }
            }
        }
        
        res.json(assessmentTypes);
    } catch (error) {
        logger.error('Error fetching assessment types', withReq(req, { error: error.message, stack: error.stack }));
        try {
            const fallback = readAssessmentTypesFromFile();
            res.setHeader('X-NextRung-AssessmentTypes-Degraded', '1');
            return res.json(fallback);
        } catch (_fb) {
            res.status(500).json({ error: 'Failed to fetch assessment types' });
        }
    }
});

// GET /api/assessment-types/available - Get only active assessment types
router.get('/available', async (req, res) => {
    try {
        // In development mode, use file-based storage
        if (process.env.NODE_ENV === 'development') {
            const assessmentTypes = readAssessmentTypesFromFile();
            const availableTypes = assessmentTypes.filter(type => type.isActive === true);
            return res.json(availableTypes);
        }

        // Production mode - use Cosmos DB
        const querySpec = {
            query: 'SELECT * FROM c WHERE c.status = @status OR c.isActive = true ORDER BY c.name ASC',
            parameters: [{ name: '@status', value: 'active' }]
        };
        try {
            const availableTypes = await cosmosManager.queryDocuments(ASSESSMENT_TYPES_COLLECTION, querySpec);
            // If Cosmos has no seeded types, fall back to filesystem catalog (#673)
            if (!availableTypes || availableTypes.length === 0) {
                const fileTypes = readAssessmentTypesFromFile().filter((t) => t.isActive !== false);
                res.setHeader('X-NextRung-AssessmentTypes-Degraded', '1');
                return res.json(fileTypes);
            }
            return res.json(availableTypes);
        } catch (cosmosError) {
            logger.warn('Cosmos available types failed; filesystem fallback', withReq(req, {
                error: cosmosError.message,
            }));
            const fileTypes = readAssessmentTypesFromFile().filter((t) => t.isActive !== false);
            res.setHeader('X-NextRung-AssessmentTypes-Degraded', '1');
            return res.json(fileTypes);
        }
    } catch (error) {
        logger.error('Error getting available assessment types', withReq(req, { error: error.message, stack: error.stack }));
        try {
            const fileTypes = readAssessmentTypesFromFile().filter((t) => t.isActive !== false);
            res.setHeader('X-NextRung-AssessmentTypes-Degraded', '1');
            return res.json(fileTypes);
        } catch (_fb) {
            res.status(500).json({ error: 'Failed to retrieve available assessment types' });
        }
    }
});

// GET /api/assessment-types/default - Get the default assessment type
router.get('/default', async (req, res) => {
    try {
        // In development mode, use file-based storage
        if (process.env.NODE_ENV === 'development') {
            const assessmentTypes = readAssessmentTypesFromFile();
            const defaultType = assessmentTypes.find(type => type.isDefault === true);
            
            if (!defaultType) {
                // If no default is set, return the first active assessment type
                const firstActive = assessmentTypes.find(type => type.isActive === true);
                return res.json(firstActive || null);
            }
            return res.json(defaultType);
        }

        // Production mode - use Cosmos DB
        const querySpec = {
            query: 'SELECT * FROM c WHERE c.isDefault = @isDefault',
            parameters: [{ name: '@isDefault', value: true }]
        };
        const defaultTypes = await cosmosManager.queryDocuments(ASSESSMENT_TYPES_COLLECTION, querySpec);
        const defaultType = defaultTypes[0];
        
        if (!defaultType) {
            // If no default is set, return the first active assessment type
            const fallbackQuery = {
                query: 'SELECT * FROM c WHERE c.status = @status ORDER BY c.name ASC OFFSET 0 LIMIT 1',
                parameters: [{ name: '@status', value: 'active' }]
            };
            const fallbackTypes = await cosmosManager.queryDocuments(ASSESSMENT_TYPES_COLLECTION, fallbackQuery);
            return res.json(fallbackTypes[0] || null);
        }
        
        res.json(defaultType);
    } catch (error) {
        logger.error('Error getting default assessment type', withReq(req, { error: error.message, stack: error.stack }));
        res.status(500).json({ error: 'Failed to retrieve default assessment type' });
    }
});

// GET /api/assessment-types/:typeKey - Get specific assessment type
router.get('/:typeKey', authenticate, async (req, res) => {
    try {
        const { typeKey } = req.params;
        const { version, includeVersions } = req.query;
        
        // Get the assessment type
        const query = version 
            ? 'SELECT * FROM c WHERE c.typeKey = @typeKey AND c.version = @version'
            : 'SELECT * FROM c WHERE c.typeKey = @typeKey AND c.isLatestVersion = true';
        
        const parameters = [{ name: '@typeKey', value: typeKey }];
        if (version) {
            parameters.push({ name: '@version', value: version });
        }
        
        const querySpec = { query, parameters };
        const results = await cosmosManager.queryDocuments(ASSESSMENT_TYPES_COLLECTION, querySpec);
        
        if (results.length === 0) {
            return res.status(404).json({ error: 'Assessment type not found' });
        }
        
        const assessmentType = results[0];
        
        // Include version history if requested
        if (includeVersions === 'true') {
            const versionQuery = {
                query: 'SELECT * FROM c WHERE c.typeKey = @typeKey ORDER BY c.version DESC',
                parameters: [{ name: '@typeKey', value: typeKey }]
            };
            assessmentType.versions = await cosmosManager.queryDocuments(ASSESSMENT_VERSIONS_COLLECTION, versionQuery);
        }
        
        res.json(assessmentType);
    } catch (error) {
        logger.error('Error fetching assessment type', withReq(req, { error: error.message, stack: error.stack }));
        res.status(500).json({ error: 'Failed to fetch assessment type' });
    }
});

// POST /api/assessment-types - Create new assessment type (Admin only)
router.post('/', requireAdmin, async (req, res) => {
    try {
        const {
            typeKey,
            id,
            title,
            name,
            description,
            category,
            schema,
            isDefault,
            isActive,
            sections,
            metadata,
            settings,
            schemaDefinition
        } = req.body;
        
        // Development mode - use file-based storage
        if (process.env.NODE_ENV === 'development') {
            const assessmentTypes = readAssessmentTypesFromFile();
            const newAssessmentType = {
                id: id || typeKey || Date.now().toString(),
                title: title || name,
                description: description,
                schema: schema,
                isDefault: isDefault || false,
                isActive: isActive !== undefined ? isActive : true,
                created: new Date().toISOString(),
                creator: req.user?.emails?.[0]?.value || req.user?.displayName || 'system',
                sections: sections || []
            };

            // Check if assessment type already exists
            const existing = assessmentTypes.find(type => type.id === newAssessmentType.id);
            if (existing) {
                return res.status(409).json({ error: 'Assessment type with this ID already exists' });
            }

            // If this is being set as default, remove default from others
            if (newAssessmentType.isDefault) {
                assessmentTypes.forEach(type => {
                    type.isDefault = false;
                });
            }

            assessmentTypes.push(newAssessmentType);
            
            if (writeAssessmentTypesToFile(assessmentTypes)) {
                return res.status(201).json(newAssessmentType);
            } else {
                return res.status(500).json({ error: 'Failed to save assessment type' });
            }
        }

        // Production mode - use Cosmos DB
        // Validate required fields
        if (!typeKey || !name || !description) {
            return res.status(400).json({ error: 'typeKey, name, and description are required' });
        }
        
        // Check if assessment type already exists
        const existingQuery = {
            query: 'SELECT * FROM c WHERE c.typeKey = @typeKey',
            parameters: [{ name: '@typeKey', value: typeKey }]
        };
        const existing = await cosmosManager.queryDocuments(ASSESSMENT_TYPES_COLLECTION, existingQuery);
        
        if (existing.length > 0) {
            return res.status(409).json({ error: 'Assessment type with this key already exists' });
        }
        
        const now = new Date().toISOString();
        const userUPN = req.user?.emails?.[0]?.value || 'system';
        
        // Create assessment type document
        const assessmentType = {
            id: uuidv4(),
            typeKey,
            name,
            description,
            category: category || 'general',
            status: 'draft',
            version: '1.0.0',
            isLatestVersion: true,
            publishedBy: null,
            publishedDate: null,
            createdBy: userUPN,
            createdDate: now,
            lastModifiedBy: userUPN,
            lastModifiedDate: now,
            metadata: {
                estimatedDuration: 30,
                targetAudience: [],
                prerequisites: [],
                tags: [],
                icon: 'fa-clipboard-list',
                color: '#007cba',
                ...metadata
            },
            settings: {
                allowAnonymous: false,
                requiresApproval: false,
                maxAttempts: 0,
                timeLimit: 0,
                showScores: true,
                showRecommendations: true,
                ...settings
            },
            telemetry: {
                totalAttempts: 0,
                completedAttempts: 0,
                averageCompletionTime: 0,
                averageScore: 0,
                lastUsed: null
            }
        };
        
        // Create initial version document
        const versionDoc = {
            id: uuidv4(),
            typeKey,
            version: '1.0.0',
            isLatest: true,
            schemaVersion: 1,
            compatibilityLevel: '1.0.0',
            changeLog: [{
                version: '1.0.0',
                date: now,
                changes: ['Initial version'],
                breakingChanges: false,
                migrationRequired: false,
                author: userUPN
            }],
            schemaDefinition: schemaDefinition || {}
        };
        
        // Save both documents
        await cosmosManager.createDocument(ASSESSMENT_TYPES_COLLECTION, assessmentType);
        await cosmosManager.createDocument(ASSESSMENT_VERSIONS_COLLECTION, versionDoc);
        
        res.status(201).json({
            message: 'Assessment type created successfully',
            assessmentType,
            version: versionDoc
        });
        
    } catch (error) {
        logger.error('Error creating assessment type', withReq(req, { error: error.message, stack: error.stack }));
        res.status(500).json({ error: 'Failed to create assessment type' });
    }
});

// PUT /api/assessment-types/:typeKey - Update assessment type (Admin only)
router.put('/:typeKey', authenticate, requireAdmin, async (req, res) => {
    try {
        const { typeKey } = req.params;
        const updates = req.body;
        const userUPN = req.user?.emails?.[0]?.value || 'system';
        const now = new Date().toISOString();
        
        // Get current assessment type
        const query = {
            query: 'SELECT * FROM c WHERE c.typeKey = @typeKey AND c.isLatestVersion = true',
            parameters: [{ name: '@typeKey', value: typeKey }]
        };
        const results = await cosmosManager.queryDocuments(ASSESSMENT_TYPES_COLLECTION, query);
        
        if (results.length === 0) {
            return res.status(404).json({ error: 'Assessment type not found' });
        }
        
        const current = results[0];
        
        // Update the document
        const updated = {
            ...current,
            ...updates,
            lastModifiedBy: userUPN,
            lastModifiedDate: now
        };
        
        // Don't allow changing critical fields
        delete updated.id;
        delete updated.typeKey;
        delete updated.createdBy;
        delete updated.createdDate;
        
        await cosmosManager.updateDocument(ASSESSMENT_TYPES_COLLECTION, current.id, updated);
        
        res.json({
            message: 'Assessment type updated successfully',
            assessmentType: updated
        });
        
    } catch (error) {
        logger.error('Error updating assessment type', withReq(req, { error: error.message, stack: error.stack }));
        res.status(500).json({ error: 'Failed to update assessment type' });
    }
});

// PUT /api/assessment-types/:id/set-default - Set as default assessment type
router.put('/:id/set-default', requireAdmin, async (req, res) => {
    try {
        // Development mode - use file-based storage
        if (process.env.NODE_ENV === 'development') {
            const assessmentTypes = readAssessmentTypesFromFile();
            const targetType = assessmentTypes.find(type => type.id === req.params.id);
            
            if (!targetType) {
                return res.status(404).json({ error: 'Assessment type not found' });
            }

            // Remove default from all types
            assessmentTypes.forEach(type => {
                type.isDefault = false;
            });

            // Set the target type as default
            targetType.isDefault = true;
            targetType.updated = new Date().toISOString();
            
            if (writeAssessmentTypesToFile(assessmentTypes)) {
                return res.json(targetType);
            } else {
                return res.status(500).json({ error: 'Failed to set default assessment type' });
            }
        }

        // Production mode - use Cosmos DB
        const typeKey = req.params.id;
        
        // First, remove default from all assessment types
        const allTypesQuery = {
            query: 'SELECT * FROM c',
            parameters: []
        };
        const allTypes = await cosmosManager.queryDocuments(ASSESSMENT_TYPES_COLLECTION, allTypesQuery);
        
        for (const type of allTypes) {
            if (type.isDefault) {
                await cosmosManager.updateDocument(ASSESSMENT_TYPES_COLLECTION, type.id, {
                    ...type,
                    isDefault: false,
                    lastModifiedDate: new Date().toISOString()
                });
            }
        }
        
        // Set the target type as default
        const targetQuery = {
            query: 'SELECT * FROM c WHERE c.typeKey = @typeKey',
            parameters: [{ name: '@typeKey', value: typeKey }]
        };
        const targetResults = await cosmosManager.queryDocuments(ASSESSMENT_TYPES_COLLECTION, targetQuery);
        
        if (targetResults.length === 0) {
            return res.status(404).json({ error: 'Assessment type not found' });
        }
        
        const targetType = targetResults[0];
        const updatedType = {
            ...targetType,
            isDefault: true,
            lastModifiedDate: new Date().toISOString()
        };
        
        await cosmosManager.updateDocument(ASSESSMENT_TYPES_COLLECTION, targetType.id, updatedType);
        
        res.json(updatedType);
    } catch (error) {
        logger.error('Error setting default assessment type', withReq(req, { error: error.message, stack: error.stack }));
        res.status(500).json({ error: 'Failed to set default assessment type' });
    }
});

// POST /api/assessment-types/:typeKey/publish - Publish assessment type (Admin only)
router.post('/:typeKey/publish', authenticate, requireAdmin, async (req, res) => {
    try {
        const { typeKey } = req.params;
        const userUPN = req.user?.emails?.[0]?.value || 'system';
        const now = new Date().toISOString();
        
        // Get current assessment type
        const query = {
            query: 'SELECT * FROM c WHERE c.typeKey = @typeKey AND c.isLatestVersion = true',
            parameters: [{ name: '@typeKey', value: typeKey }]
        };
        const results = await cosmosManager.queryDocuments(ASSESSMENT_TYPES_COLLECTION, query);
        
        if (results.length === 0) {
            return res.status(404).json({ error: 'Assessment type not found' });
        }
        
        const current = results[0];
        
        if (current.status === 'published') {
            return res.status(400).json({ error: 'Assessment type is already published' });
        }
        
        // Update status to published
        const updated = {
            ...current,
            status: 'published',
            publishedBy: userUPN,
            publishedDate: now,
            lastModifiedBy: userUPN,
            lastModifiedDate: now
        };
        
        await cosmosManager.updateDocument(ASSESSMENT_TYPES_COLLECTION, current.id, updated);
        
        res.json({
            message: 'Assessment type published successfully',
            assessmentType: updated
        });
        
    } catch (error) {
        logger.error('Error publishing assessment type', withReq(req, { error: error.message, stack: error.stack }));
        res.status(500).json({ error: 'Failed to publish assessment type' });
    }
});

// GET /api/assessment-types/:typeKey/analytics - Get analytics for assessment type
router.get('/:typeKey/analytics', authenticate, requireAdmin, async (req, res) => {
    try {
        const { typeKey } = req.params;
        const { period, aggregationType } = req.query;
        
        let query = 'SELECT * FROM c WHERE c.assessmentTypeKey = @typeKey';
        const parameters = [{ name: '@typeKey', value: typeKey }];
        
        if (period) {
            query += ' AND c.period = @period';
            parameters.push({ name: '@period', value: period });
        }
        
        if (aggregationType) {
            query += ' AND c.aggregationType = @aggregationType';
            parameters.push({ name: '@aggregationType', value: aggregationType });
        }
        
        query += ' ORDER BY c.period DESC';
        
        const querySpec = { query, parameters };
        const analytics = await cosmosManager.queryDocuments(ASSESSMENT_ANALYTICS_COLLECTION, querySpec);
        
        res.json(analytics);
    } catch (error) {
        logger.error('Error fetching analytics', withReq(req, { error: error.message, stack: error.stack }));
        res.status(500).json({ error: 'Failed to fetch analytics' });
    }
});

// GET /api/assessment-types/:typeKey/export - Export full assessment type definition as JSON
router.get('/:typeKey/export', authenticate, requireAdmin, async (req, res) => {
    try {
        const { typeKey } = req.params;

        // Development mode – use file-based storage
        if (process.env.NODE_ENV === 'development') {
            const assessmentTypes = readAssessmentTypesFromFile();
            const typeData = assessmentTypes.find(t => t.id === typeKey || t.typeKey === typeKey);
            if (!typeData) {
                return res.status(404).json({ error: 'Assessment type not found' });
            }
            const exportPayload = {
                exportVersion: 1,
                exportedAt: new Date().toISOString(),
                assessmentType: typeData,
            };
            return res.json(exportPayload);
        }

        // Production mode – Cosmos DB
        const query = {
            query: 'SELECT * FROM c WHERE c.typeKey = @typeKey AND c.isLatestVersion = true',
            parameters: [{ name: '@typeKey', value: typeKey }]
        };
        const results = await cosmosManager.queryDocuments(ASSESSMENT_TYPES_COLLECTION, query);

        if (results.length === 0) {
            return res.status(404).json({ error: 'Assessment type not found' });
        }

        const typeData = results[0];

        // Fetch version history
        const versionQuery = {
            query: 'SELECT * FROM c WHERE c.typeKey = @typeKey ORDER BY c.version DESC',
            parameters: [{ name: '@typeKey', value: typeKey }]
        };
        const versions = await cosmosManager.queryDocuments(ASSESSMENT_VERSIONS_COLLECTION, versionQuery);

        const exportPayload = {
            exportVersion: 1,
            exportedAt: new Date().toISOString(),
            assessmentType: typeData,
            versions,
        };

        logger.info('Assessment type exported', withReq(req, { typeKey }));
        res.json(exportPayload);
    } catch (error) {
        logger.error('Error exporting assessment type', withReq(req, { error: error.message, stack: error.stack }));
        res.status(500).json({ error: 'Failed to export assessment type' });
    }
});

// POST /api/assessment-types/import - Import an assessment type definition as a new draft
router.post('/import', authenticate, requireAdmin, async (req, res) => {
    try {
        const importData = req.body;
        const userUPN = req.user?.emails?.[0]?.value || 'system';
        const now = new Date().toISOString();

        // Validate import payload structure
        if (!importData || typeof importData !== 'object') {
            return res.status(400).json({ error: 'Import body must be a JSON object' });
        }

        const typeDef = importData.assessmentType || importData;

        // Validate required fields on the assessment type
        if (!typeDef.name && !typeDef.title) {
            return res.status(400).json({ error: 'Imported type must have a name or title' });
        }
        if (!typeDef.description) {
            return res.status(400).json({ error: 'Imported type must have a description' });
        }

        // Validate sections structure if present
        if (typeDef.sections && !Array.isArray(typeDef.sections)) {
            return res.status(400).json({ error: 'Sections must be an array' });
        }
        if (typeDef.sections) {
            for (let i = 0; i < typeDef.sections.length; i++) {
                const section = typeDef.sections[i];
                if (!section || typeof section !== 'object') {
                    return res.status(400).json({ error: `Section at index ${i} is invalid` });
                }
                if (!section.title && !section.name && !section.key) {
                    return res.status(400).json({ error: `Section at index ${i} must have a title, name, or key` });
                }
            }
        }

        // Development mode – file-based storage
        if (process.env.NODE_ENV === 'development') {
            const assessmentTypes = readAssessmentTypesFromFile();
            const newType = {
                id: uuidv4(),
                title: typeDef.title || typeDef.name,
                description: typeDef.description,
                schema: typeDef.schema || null,
                isDefault: false,
                isActive: false,
                created: now,
                creator: userUPN,
                sections: typeDef.sections || [],
                importedFrom: typeDef.typeKey || typeDef.id || null,
            };
            assessmentTypes.push(newType);
            if (writeAssessmentTypesToFile(assessmentTypes)) {
                logger.info('Assessment type imported (dev)', { typeId: newType.id });
                return res.status(201).json({ message: 'Assessment type imported as draft', assessmentType: newType });
            }
            return res.status(500).json({ error: 'Failed to save imported assessment type' });
        }

        // Production mode – Cosmos DB
        const newTypeKey = `imported-${uuidv4().slice(0, 8)}`;
        const assessmentType = {
            id: uuidv4(),
            typeKey: newTypeKey,
            name: typeDef.name || typeDef.title,
            description: typeDef.description,
            category: typeDef.category || 'general',
            status: 'draft',
            version: '1.0.0',
            isLatestVersion: true,
            isDefault: false,
            publishedBy: null,
            publishedDate: null,
            createdBy: userUPN,
            createdDate: now,
            lastModifiedBy: userUPN,
            lastModifiedDate: now,
            importedFrom: typeDef.typeKey || typeDef.id || null,
            metadata: typeDef.metadata || {
                estimatedDuration: 30,
                targetAudience: [],
                prerequisites: [],
                tags: [],
                icon: 'fa-clipboard-list',
                color: '#007cba'
            },
            settings: typeDef.settings || {
                allowAnonymous: false,
                requiresApproval: false,
                maxAttempts: 0,
                timeLimit: 0,
                showScores: true,
                showRecommendations: true
            },
            sections: typeDef.sections || [],
            telemetry: {
                totalAttempts: 0,
                completedAttempts: 0,
                averageCompletionTime: 0,
                averageScore: 0,
                lastUsed: null
            }
        };

        const versionDoc = {
            id: uuidv4(),
            typeKey: newTypeKey,
            version: '1.0.0',
            isLatest: true,
            schemaVersion: 1,
            compatibilityLevel: '1.0.0',
            changeLog: [{
                version: '1.0.0',
                date: now,
                changes: ['Imported from external definition'],
                breakingChanges: false,
                migrationRequired: false,
                author: userUPN
            }],
            schemaDefinition: typeDef.schemaDefinition || typeDef.schema || {}
        };

        await cosmosManager.createDocument(ASSESSMENT_TYPES_COLLECTION, assessmentType);
        await cosmosManager.createDocument(ASSESSMENT_VERSIONS_COLLECTION, versionDoc);

        logger.info('Assessment type imported', withReq(req, { typeKey: newTypeKey }));
        res.status(201).json({
            message: 'Assessment type imported as draft',
            assessmentType,
            version: versionDoc
        });
    } catch (error) {
        logger.error('Error importing assessment type', withReq(req, { error: error.message, stack: error.stack }));
        res.status(500).json({ error: 'Failed to import assessment type' });
    }
});

// GET /api/assessment-types/:id/schema — Get schema for a specific version
router.get('/:id/schema', authenticate, async (req, res) => {
    try {
        const { id } = req.params;
        const requestedVersion = req.query.version ? parseInt(req.query.version, 10) : null;

        if (process.env.NODE_ENV === 'development') {
            const types = readAssessmentTypesFromFile();
            const type = types.find(t => t.id === id);
            if (!type) return res.status(404).json({ error: 'Assessment type not found' });

            // If no version requested or matches current, return current schema
            if (!requestedVersion || requestedVersion === (type.version || 1)) {
                return res.json({
                    id: type.id,
                    version: type.version || 1,
                    schema: type.schema || null,
                    sections: type.sections || [],
                });
            }

            // Look up in version history
            const entry = (type.versionHistory || []).find(v => v.version === requestedVersion);
            if (!entry || !entry.snapshot) {
                return res.status(404).json({ error: `Version ${requestedVersion} not found` });
            }
            return res.json({
                id: type.id,
                version: entry.version,
                schema: entry.snapshot.schema || null,
                sections: entry.snapshot.sections || [],
            });
        }

        // Production: Cosmos DB
        await cosmosManager.getClient();
        const type = await cosmosManager.readDocument(ASSESSMENT_TYPES_COLLECTION, id, id);
        if (!type) return res.status(404).json({ error: 'Assessment type not found' });

        if (!requestedVersion || requestedVersion === (type.version || 1)) {
            return res.json({
                id: type.id,
                version: type.version || 1,
                schema: type.schema || null,
                sections: type.sections || [],
            });
        }

        const entry = (type.versionHistory || []).find(v => v.version === requestedVersion);
        if (!entry || !entry.snapshot) {
            return res.status(404).json({ error: `Version ${requestedVersion} not found` });
        }
        return res.json({
            id: type.id,
            version: entry.version,
            schema: entry.snapshot.schema || null,
            sections: entry.snapshot.sections || [],
        });
    } catch (error) {
        logger.error('Error fetching schema version', withReq(req, { error: error.message, stack: error.stack }));
        res.status(500).json({ error: 'Failed to fetch schema version' });
    }
});

module.exports = router;
