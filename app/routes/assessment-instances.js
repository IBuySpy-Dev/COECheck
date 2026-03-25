const express = require('express');
const router = express.Router();
const authenticate = require('../middleware/authenticate');
const { APP_ROLES } = require('../middleware/authorize');
const CosmosConnectionManager = require('../config/cosmos-connection-manager');
const { DEFAULT_LIST_LIMIT } = require('../config/constants');
const { v4: uuidv4 } = require('uuid');
const { AssessmentInstanceQueries, AssessmentTypeQueries } = require('../utility/assessment-queries');
const { logger, withReq } = require('../utility/logger');

const cosmosManager= new CosmosConnectionManager();

// Collection names
const ASSESSMENT_INSTANCES_COLLECTION = 'AssessmentInstances';
const ASSESSMENT_TYPES_COLLECTION = 'AssessmentTypes';
const ASSESSMENT_ANALYTICS_COLLECTION = 'AssessmentAnalytics';

// Helper function to calculate assessment progress
function calculateProgress(responses, schemaDefinition) {
    if (!schemaDefinition || !schemaDefinition.sections) {
        return { currentSection: null, completedSections: [], totalSections: 0, percentComplete: 0 };
    }
    
    const sections = Object.keys(schemaDefinition.sections);
    const completedSections = [];
    let currentSection = null;
    
    sections.forEach(sectionKey => {
        const sectionResponses = responses[sectionKey] || {};
        const sectionQuestions = schemaDefinition.sections[sectionKey];
        
        if (typeof sectionQuestions === 'object') {
            const questionKeys = Object.keys(sectionQuestions);
            const answeredQuestions = questionKeys.filter(qKey => 
                sectionResponses[qKey] && sectionResponses[qKey].value !== undefined
            );
            
            if (answeredQuestions.length === questionKeys.length) {
                completedSections.push(sectionKey);
            } else if (answeredQuestions.length > 0 && !currentSection) {
                currentSection = sectionKey;
            }
        }
    });
    
    const percentComplete = Math.round((completedSections.length / sections.length) * 100);
    
    return {
        currentSection,
        completedSections,
        totalSections: sections.length,
        percentComplete
    };
}

// Helper function to calculate scores
function calculateScores(responses, schemaDefinition) {
    if (!schemaDefinition || !schemaDefinition.scoring) {
        return { overall: 0 };
    }
    
    // Implement scoring logic based on schema definition
    // This is a simplified version - you would implement your actual scoring algorithm
    const scores = { overall: 0, sections: {} };
    
    if (schemaDefinition.sections) {
        Object.keys(schemaDefinition.sections).forEach(sectionKey => {
            const sectionResponses = responses[sectionKey] || {};
            let sectionScore = 0;
            let questionCount = 0;
            
            Object.keys(sectionResponses).forEach(questionKey => {
                const response = sectionResponses[questionKey];
                if (response && response.value !== undefined) {
                    sectionScore += response.value || 0;
                    questionCount++;
                }
            });
            
            scores.sections[sectionKey] = questionCount > 0 ? sectionScore / questionCount : 0;
        });
        
        // Calculate overall score
        const sectionScores = Object.values(scores.sections);
        scores.overall = sectionScores.length > 0 
            ? sectionScores.reduce((sum, score) => sum + score, 0) / sectionScores.length 
            : 0;
    }
    
    return scores;
}

// GET /api/assessment-instances - Get assessment instances for current user
router.get('/', authenticate, async (req, res) => {
    try {
        const userUPN = req.user?.emails?.[0]?.value || 'anonymous';
        const { status, assessmentType, limit = DEFAULT_LIST_LIMIT, offset = 0 } = req.query;
        
        // Note: userId field contains UPN (email address) - see line 185 where userId: userUPN is set
        // Use centralized query library for better maintainability
        let queryObj = AssessmentInstanceQueries.getByUserId(userUPN);
        
        // Filter by status
        if (status) {
            queryObj.query += ' AND c.status = @status';
            queryObj.parameters.push({ name: '@status', value: status });
        }
        
        // Filter by assessment type
        if (assessmentType) {
            queryObj.query += ' AND c.assessmentTypeKey = @assessmentType';
            queryObj.parameters.push({ name: '@assessmentType', value: assessmentType });
        }
        
        queryObj.query += ' ORDER BY c.lastSavedDate DESC';
        queryObj.query += ` OFFSET ${parseInt(offset)} LIMIT ${parseInt(limit)}`;
        
        const instances = await cosmosManager.queryDocuments(ASSESSMENT_INSTANCES_COLLECTION, queryObj);
        
        res.json(instances);
    } catch (error) {
        logger.error('Error fetching assessment instances', withReq(req, { error: error.message, stack: error.stack }));
        res.status(500).json({ error: 'Failed to fetch assessment instances' });
    }
});

// GET /api/assessment-instances/:id - Get specific assessment instance
router.get('/:id', authenticate, async (req, res) => {
    try {
        const { id } = req.params;
        const userUPN = req.user?.emails?.[0]?.value || 'anonymous';
        
        const instance = await cosmosManager.getDocument(ASSESSMENT_INSTANCES_COLLECTION, id);
        
        if (!instance) {
            return res.status(404).json({ error: 'Assessment instance not found' });
        }
        
        // Check if user owns this instance or is admin
        if (instance.userId !== userUPN && !req.user?.roles?.includes(APP_ROLES.ADMIN) && !req.user?.roles?.includes(APP_ROLES.PLATFORM_ADMIN)) {
            return res.status(403).json({ error: 'Access denied' });
        }
        
        res.json(instance);
    } catch (error) {
        logger.error('Error fetching assessment instance', withReq(req, { instanceId: req.params.id, error: error.message, stack: error.stack }));
        res.status(500).json({ error: 'Failed to fetch assessment instance' });
    }
});

// POST /api/assessment-instances - Create new assessment instance
router.post('/', authenticate, async (req, res) => {
    try {
        const {
            assessmentTypeKey,
            assessmentVersion,
            groupId,
            groupName
        } = req.body;
        
        if (!assessmentTypeKey) {
            return res.status(400).json({ error: 'assessmentTypeKey is required' });
        }
        
        const userUPN = req.user?.emails?.[0]?.value || 'anonymous';
        const userDisplayName = req.user?.displayName || 'Anonymous User';
        const now = new Date().toISOString();
        
        // Get assessment type to validate and get latest version
        // Using centralized query library for better maintainability and debugging
        const typeQuery = AssessmentTypeQueries.getByKeyAndVersion(assessmentTypeKey, assessmentVersion);
        
        const assessmentTypes = await cosmosManager.queryDocuments(ASSESSMENT_TYPES_COLLECTION, typeQuery);
        
        if (assessmentTypes.length === 0) {
            return res.status(404).json({ error: 'Assessment type not found' });
        }
        
        const assessmentType = assessmentTypes[0];
        
        if (assessmentType.status !== 'published') {
            return res.status(400).json({ error: 'Assessment type is not published' });
        }
        
        // Create assessment instance
        const instance = {
            id: uuidv4(),
            userId: userUPN,
            userDisplayName,
            assessmentTypeId: assessmentType.id,
            assessmentTypeKey,
            assessmentVersion: assessmentType.version,
            groupId: groupId || null,
            groupName: groupName || null,
            status: 'draft',
            startedDate: now,
            lastSavedDate: now,
            completedDate: null,
            submittedDate: null,
            responses: {},
            scores: {},
            progress: {
                currentSection: null,
                completedSections: [],
                totalSections: 0,
                percentComplete: 0
            },
            metadata: {
                timeSpent: 0,
                ipAddress: req.ip ? require('crypto').createHash('sha256').update(req.ip).digest('hex') : null,
                userAgent: req.get('User-Agent') || '',
                sessionId: uuidv4()
            },
            deleted: false
        };
        
        await cosmosManager.createDocument(ASSESSMENT_INSTANCES_COLLECTION, instance);
        
        res.status(201).json({
            message: 'Assessment instance created successfully',
            instance
        });
        
    } catch (error) {
        logger.error('Error creating assessment instance', withReq(req, { error: error.message, stack: error.stack }));
        res.status(500).json({ error: 'Failed to create assessment instance' });
    }
});

// PUT /api/assessment-instances/:id - Update assessment instance (save progress)
router.put('/:id', authenticate, async (req, res) => {
    try {
        const { id } = req.params;
        const { responses, status, groupId, groupName } = req.body;
        const userUPN = req.user?.emails?.[0]?.value || 'anonymous';
        const now = new Date().toISOString();
        
        // Get current instance
        const current = await cosmosManager.getDocument(ASSESSMENT_INSTANCES_COLLECTION, id);
        
        if (!current) {
            return res.status(404).json({ error: 'Assessment instance not found' });
        }
        
        // Check ownership
        if (current.userId !== userUPN) {
            return res.status(403).json({ error: 'Access denied' });
        }
        
        // Block edits to completed assessments unless config allows it
        if (current.status === 'completed') {
            const configPath = require('path').join(__dirname, '..', 'config', 'dev-fallback', 'coecheck', 'data', 'system-config.json');
            let allowEditCompleted = false;
            try {
                if (process.env.NODE_ENV === 'development' || !process.env.NODE_ENV) {
                    const sysConfig = JSON.parse(require('fs').readFileSync(configPath, 'utf8'));
                    allowEditCompleted = sysConfig?.assessment?.allowEditCompleted === true;
                } else {
                    const results = await cosmosManager.queryDocuments('SystemConfig', {
                        query: 'SELECT * FROM c WHERE c.id = @id',
                        parameters: [{ name: '@id', value: 'system-config' }],
                    });
                    allowEditCompleted = results[0]?.config?.assessment?.allowEditCompleted === true;
                }
            } catch { /* default: disallow */ }
            if (!allowEditCompleted) {
                return res.status(403).json({ error: 'Completed assessments cannot be edited' });
            }
        }
        
        // Get assessment type for schema definition
        // Using centralized query library
        const typeQuery = AssessmentTypeQueries.getByKeyAndVersion(current.assessmentTypeKey, current.assessmentVersion);
        
        const assessmentTypes = await cosmosManager.queryDocuments(ASSESSMENT_TYPES_COLLECTION, typeQuery);
        const assessmentType = assessmentTypes[0];
        
        // Calculate progress and scores
        const updatedResponses = { ...current.responses, ...responses };
        const progress = assessmentType ? 
            calculateProgress(updatedResponses, assessmentType.schemaDefinition) : 
            current.progress;
        const scores = assessmentType ? 
            calculateScores(updatedResponses, assessmentType.schemaDefinition) : 
            current.scores;
        
        // Derive next status. If caller explicitly provided status use it; otherwise auto-complete when progress hits 100%.
        let nextStatus = status || current.status;
        if (!status && progress && progress.percentComplete === 100 && (current.status === 'draft' || current.status === 'in-progress')) {
            nextStatus = 'completed';
            if (!current.completedDate) {
                logger.info('Auto-marking instance as completed', withReq(req, { instanceId: id, reason: 'progress=100%' }));
            }
        }

        // Update instance
        const updated = {
            ...current,
            responses: updatedResponses,
            scores,
            progress,
            status: nextStatus,
            groupId: groupId !== undefined ? groupId : current.groupId,
            groupName: groupName !== undefined ? groupName : current.groupName,
            lastSavedDate: now,
            metadata: {
                ...current.metadata,
                timeSpent: (current.metadata.timeSpent || 0) + (req.body.timeSpent || 0)
            }
        };
        
        // Set completed date if status is completed
        if ((nextStatus === 'completed' || status === 'completed') && !current.completedDate) {
            updated.completedDate = now;
        }
        
        // Set submitted date if status is submitted
        if (status === 'submitted' && !current.submittedDate) {
            updated.submittedDate = now;
        }
        
        await cosmosManager.updateDocument(ASSESSMENT_INSTANCES_COLLECTION, id, updated);
        
        res.json({
            message: 'Assessment instance updated successfully',
            instance: updated
        });
        
    } catch (error) {
        logger.error('Error updating assessment instance', withReq(req, { instanceId: req.params.id, error: error.message, stack: error.stack }));
        res.status(500).json({ error: 'Failed to update assessment instance' });
    }
});

// DELETE /api/assessment-instances/:id - Soft delete assessment instance
router.delete('/:id', authenticate, async (req, res) => {
    try {
        const { id } = req.params;
        const userUPN = req.user?.emails?.[0]?.value || 'anonymous';
        
        const instance = await cosmosManager.getDocument(ASSESSMENT_INSTANCES_COLLECTION, id);
        
        if (!instance) {
            return res.status(404).json({ error: 'Assessment instance not found' });
        }
        
        // Check ownership or admin rights
        if (instance.userId !== userUPN && !req.user?.roles?.includes(APP_ROLES.ADMIN) && !req.user?.roles?.includes(APP_ROLES.PLATFORM_ADMIN)) {
            return res.status(403).json({ error: 'Access denied' });
        }
        
        // Soft delete
        const updated = {
            ...instance,
            deleted: true,
            deletedDate: new Date().toISOString(),
            deletedBy: userUPN
        };
        
        await cosmosManager.updateDocument(ASSESSMENT_INSTANCES_COLLECTION, id, updated);
        
        res.json({ message: 'Assessment instance deleted successfully' });
        
    } catch (error) {
        logger.error('Error deleting assessment instance', withReq(req, { instanceId: req.params.id, error: error.message, stack: error.stack }));
        res.status(500).json({ error: 'Failed to delete assessment instance' });
    }
});

// POST /api/assessment-instances/:id/submit - Submit assessment for review
router.post('/:id/submit', authenticate, async (req, res) => {
    try {
        const { id } = req.params;
        const userUPN = req.user?.emails?.[0]?.value || 'anonymous';
        const now = new Date().toISOString();
        
        const instance = await cosmosManager.getDocument(ASSESSMENT_INSTANCES_COLLECTION, id);
        
        if (!instance) {
            return res.status(404).json({ error: 'Assessment instance not found' });
        }
        
        if (instance.userId !== userUPN) {
            return res.status(403).json({ error: 'Access denied' });
        }
        
        if (instance.status === 'submitted') {
            return res.status(400).json({ error: 'Assessment already submitted' });
        }
        
        // Update status to submitted
        const updated = {
            ...instance,
            status: 'submitted',
            submittedDate: now,
            lastSavedDate: now
        };
        
        await cosmosManager.updateDocument(ASSESSMENT_INSTANCES_COLLECTION, id, updated);
        
        // Update telemetry for assessment type
        try {
            await updateAssessmentTelemetry(instance.assessmentTypeKey, instance.assessmentVersion, {
                completedAttempt: true,
                completionTime: instance.metadata.timeSpent,
                score: instance.scores.overall || 0
            });
        } catch (telemetryError) {
            logger.warn('Failed to update telemetry', withReq(req, { error: telemetryError.message }));
        }
        
        res.json({
            message: 'Assessment submitted successfully',
            instance: updated
        });
        
    } catch (error) {
        logger.error('Error submitting assessment', withReq(req, { instanceId: req.params.id, error: error.message, stack: error.stack }));
        res.status(500).json({ error: 'Failed to submit assessment' });
    }
});

// Helper function to update assessment telemetry
async function updateAssessmentTelemetry(typeKey, version, data) {
    const period = new Date().toISOString().substring(0, 7); // YYYY-MM format
    const analyticsId = `${typeKey}-${version}-${period}`;
    
    try {
        let analytics = await cosmosManager.getDocument(ASSESSMENT_ANALYTICS_COLLECTION, analyticsId);
        
        if (!analytics) {
            analytics = {
                id: analyticsId,
                period,
                assessmentTypeKey: typeKey,
                assessmentVersion: version,
                aggregationType: 'monthly',
                metrics: {
                    totalAttempts: 0,
                    completedAttempts: 0,
                    abandonedAttempts: 0,
                    averageCompletionTime: 0,
                    averageScore: 0,
                    scoreDistribution: {},
                    completionRate: 0,
                    userRetentionRate: 0
                },
                lastUpdated: new Date().toISOString()
            };
        }
        
        // Update metrics
        if (data.completedAttempt) {
            analytics.metrics.completedAttempts++;
            
            // Update average completion time
            const totalTime = analytics.metrics.averageCompletionTime * (analytics.metrics.completedAttempts - 1) + data.completionTime;
            analytics.metrics.averageCompletionTime = totalTime / analytics.metrics.completedAttempts;
            
            // Update average score
            const totalScore = analytics.metrics.averageScore * (analytics.metrics.completedAttempts - 1) + data.score;
            analytics.metrics.averageScore = totalScore / analytics.metrics.completedAttempts;
        }
        
        analytics.metrics.totalAttempts++;
        analytics.metrics.completionRate = (analytics.metrics.completedAttempts / analytics.metrics.totalAttempts) * 100;
        analytics.lastUpdated = new Date().toISOString();
        
        await cosmosManager.upsertDocument(ASSESSMENT_ANALYTICS_COLLECTION, analytics);
    } catch (error) {
        logger.error('Error updating telemetry', { typeKey, version, error: error.message, stack: error.stack });
        throw error;
    }
}

module.exports = router;
