const express = require('express');
const router = express.Router();
const { logger, withReq } = require('../utility/logger');

// --- Business logic helpers (exported for testing) ---

/**
 * Determine the half-year period label for a date.
 * Jan-Jun → "1H YYYY", Jul-Dec → "2H YYYY"
 */
function getHalfYearPeriod(dateString) {
    const date = new Date(dateString);
    if (isNaN(date.getTime())) return null;
    const year = date.getUTCFullYear();
    const month = date.getUTCMonth(); // 0-indexed
    return month < 6 ? `1H ${year}` : `2H ${year}`;
}

/**
 * Generate a sorted array of all half-year periods between two dates (inclusive).
 */
function generatePeriodRange(startDate, endDate) {
    const periods = [];
    const start = new Date(startDate);
    const end = new Date(endDate);
    if (isNaN(start.getTime()) || isNaN(end.getTime())) return periods;

    let year = start.getUTCFullYear();
    let half = start.getUTCMonth() < 6 ? 1 : 2;

    while (true) {
        const label = `${half}H ${year}`;
        periods.push(label);
        const periodEnd = half === 1
            ? new Date(year, 5, 30) // end of June
            : new Date(year, 11, 31); // end of December
        if (periodEnd >= end) break;
        if (half === 1) {
            half = 2;
        } else {
            half = 1;
            year++;
        }
    }
    return periods;
}

/**
 * Normalize a raw score (100–400 scale) to a 0–100 percentage.
 */
function normalizeScore(rawScore) {
    if (rawScore === null || rawScore === undefined) return null;
    const score = ((rawScore - 100) / (400 - 100)) * 100;
    return Math.round(score * 100) / 100; // 2 decimal places
}

/**
 * Extract a question value from an assessment document, handling multiple storage formats.
 * Returns the raw numeric value (100-400) or null.
 */
function extractQuestionValue(assessment, sectionKey, questionKey) {
    // Format 1: sections[sectionKey].scores[questionKey] (legacy)
    if (assessment.sections) {
        const section = assessment.sections[sectionKey];
        if (section && section.scores && section.scores[questionKey] !== undefined) {
            return section.scores[questionKey];
        }
    }

    // Format 2: responses[sectionKey][questionKey].value (assessment-instances)
    if (assessment.responses) {
        const sectionResponses = assessment.responses[sectionKey];
        if (sectionResponses && sectionResponses[questionKey]) {
            const val = sectionResponses[questionKey];
            return typeof val === 'object' ? val.value : val;
        }
    }

    // Format 3: assessment[questionKey].value (flat)
    if (assessment.assessment && assessment.assessment[questionKey]) {
        const val = assessment.assessment[questionKey];
        return typeof val === 'object' ? val.value : val;
    }

    return null;
}

/**
 * Calculate the average normalized score for a category (section) from an assessment.
 * @param {Object} assessment - The assessment document
 * @param {string} sectionKey - The section key
 * @param {string[]} questionKeys - Array of question keys for this section
 * @returns {number|null} - Normalized percentage (0-100) or null if no data
 */
function calculateCategoryScore(assessment, sectionKey, questionKeys) {
    const values = [];
    for (const qKey of questionKeys) {
        const val = extractQuestionValue(assessment, sectionKey, qKey);
        if (val !== null && val !== undefined && typeof val === 'number') {
            values.push(val);
        }
    }
    if (values.length === 0) return null;
    const avg = values.reduce((sum, v) => sum + v, 0) / values.length;
    return normalizeScore(avg);
}

/**
 * Calculate the overall score from an array of category scores.
 */
function calculateOverallScore(categoryScores) {
    const valid = categoryScores.filter(s => s !== null && s !== undefined);
    if (valid.length === 0) return null;
    const avg = valid.reduce((sum, v) => sum + v, 0) / valid.length;
    return Math.round(avg * 100) / 100;
}

/**
 * Determine trend by comparing the last 2 non-zero scores.
 * >5% improvement → "up", >5% decline → "down", otherwise → "stable"
 */
function calculateTrend(scores) {
    // Find last two non-null/non-zero scores
    const valid = [];
    for (let i = scores.length - 1; i >= 0 && valid.length < 2; i--) {
        if (scores[i] !== null && scores[i] !== undefined && scores[i] !== 0) {
            valid.unshift(scores[i]);
        }
    }
    if (valid.length < 2) return 'stable';
    const diff = valid[1] - valid[0]; // last - previous
    if (diff > 5) return 'up';
    if (diff < -5) return 'down';
    return 'stable';
}

/**
 * Get the best date to use for period bucketing from an assessment document.
 */
function getAssessmentDate(assessment) {
    return assessment.completedDate
        || assessment.lastUpdated
        || assessment.updatedAt
        || assessment.lastSavedDate
        || assessment.created
        || null;
}

/**
 * Group assessments by half-year period.
 * Returns a Map of period → [assessments].
 */
function groupByPeriod(assessments) {
    const groups = new Map();
    for (const assessment of assessments) {
        const date = getAssessmentDate(assessment);
        if (!date) continue;
        const period = getHalfYearPeriod(date);
        if (!period) continue;
        if (!groups.has(period)) {
            groups.set(period, []);
        }
        groups.get(period).push(assessment);
    }
    return groups;
}

/**
 * Build the full history response from assessments and category definitions.
 * @param {Object[]} assessments - Array of completed assessment documents
 * @param {Object[]} categoryDefs - Array of { key, name, questionKeys }
 * @param {string} assessmentType - The assessment type key
 * @param {string|null} supplierName - The supplier name filter
 * @returns {Object} The history response object
 */
function buildHistoryResponse(assessments, categoryDefs, assessmentType, supplierName) {
    const periodGroups = groupByPeriod(assessments);

    if (periodGroups.size === 0) {
        return {
            supplier: supplierName || null,
            assessmentType,
            periods: [],
            currentPeriod: getHalfYearPeriod(new Date().toISOString()),
            categories: categoryDefs.map(cat => ({
                key: cat.key,
                name: cat.name,
                scores: [],
                trend: 'stable'
            })),
            overall: { scores: [], trend: 'stable' }
        };
    }

    // Get sorted period keys and fill gaps
    const sortedPeriodKeys = Array.from(periodGroups.keys()).sort((a, b) => {
        const [aH, aY] = a.split(' ');
        const [bH, bY] = b.split(' ');
        if (aY !== bY) return parseInt(aY) - parseInt(bY);
        return aH.localeCompare(bH);
    });

    const firstPeriodDate = sortedPeriodKeys[0];
    const lastPeriodDate = sortedPeriodKeys[sortedPeriodKeys.length - 1];

    // Parse period to approximate date for range generation
    function periodToDate(period) {
        const [half, year] = period.split(' ');
        return half === '1H' ? new Date(parseInt(year), 0, 1) : new Date(parseInt(year), 6, 1);
    }

    const allPeriods = generatePeriodRange(
        periodToDate(firstPeriodDate),
        periodToDate(lastPeriodDate)
    );

    // For each period, average the assessments' scores per category
    const categories = categoryDefs.map(cat => {
        const scores = allPeriods.map(period => {
            const periodAssessments = periodGroups.get(period) || [];
            if (periodAssessments.length === 0) return 0;

            const catScores = periodAssessments
                .map(a => calculateCategoryScore(a, cat.key, cat.questionKeys))
                .filter(s => s !== null);

            if (catScores.length === 0) return 0;
            return Math.round(
                (catScores.reduce((sum, s) => sum + s, 0) / catScores.length) * 100
            ) / 100;
        });

        return {
            key: cat.key,
            name: cat.name,
            scores,
            trend: calculateTrend(scores)
        };
    });

    // Overall score per period = average of all category percentages for that period
    const overallScores = allPeriods.map((period, idx) => {
        const catScoresForPeriod = categories.map(c => c.scores[idx]).filter(s => s !== 0);
        if (catScoresForPeriod.length === 0) return 0;
        return Math.round(
            (catScoresForPeriod.reduce((sum, s) => sum + s, 0) / catScoresForPeriod.length) * 100
        ) / 100;
    });

    return {
        supplier: supplierName || null,
        assessmentType,
        periods: allPeriods,
        currentPeriod: getHalfYearPeriod(new Date().toISOString()),
        categories,
        overall: {
            scores: overallScores,
            trend: calculateTrend(overallScores)
        }
    };
}

// --- Dev fallback loader ---

function loadDevFallbackHistory() {
    try {
        const path = require('path');
        const fs = require('fs');
        const filePath = path.join(__dirname, '../config/dev-fallback/coecheck/data/supplier-history.json');
        if (fs.existsSync(filePath)) {
            return JSON.parse(fs.readFileSync(filePath, 'utf8'));
        }
    } catch (err) {
        logger.warn('Failed to load dev fallback supplier history: %s', err.message);
    }
    return null;
}

// --- Route handler ---

router.get('/', async function (req, res) {
    const { type, supplierName, groupBy } = req.query;

    if (!type) {
        return res.status(400).json({ error: 'Missing required query parameter: type' });
    }

    // withReq returns meta object, not a logger — always call logger.*(msg, withReq(...))
    logger.info('Assessment history requested', withReq(req, {
        type,
        supplierName,
        groupBy: groupBy || 'period',
    }));

    // In development mode, return mock data
    if (process.env.NODE_ENV === 'development') {
        const fallback = loadDevFallbackHistory();
        if (fallback) {
            // If supplierName filter is provided, check it matches
            if (supplierName && fallback.supplier && fallback.supplier !== supplierName) {
                return res.json({
                    supplier: supplierName,
                    assessmentType: type,
                    periods: [],
                    currentPeriod: getHalfYearPeriod(new Date().toISOString()),
                    categories: [],
                    overall: { scores: [], trend: 'stable' }
                });
            }
            return res.json(fallback);
        }
    }

    // Production: query Cosmos DB for completed assessments
    try {
        const CosmosConnectionManager = require('../config/cosmos-connection-manager');
        const cosmosManager = new CosmosConnectionManager();
        const container = await cosmosManager.getContainer('Assessments');

        let queryText = 'SELECT * FROM c WHERE c.deleted = false AND c.status = "completed"';
        const parameters = [];

        // Filter by assessment type
        queryText += ' AND (c.type = @type OR c.assessmentTypeKey = @type OR c.category = @type)';
        parameters.push({ name: '@type', value: type });

        // Filter by supplier name if provided
        if (supplierName) {
            queryText += ' AND (c.supplierName = @supplier OR c.metadata.supplierName = @supplier OR c.title LIKE @supplierLike)';
            parameters.push({ name: '@supplier', value: supplierName });
            parameters.push({ name: '@supplierLike', value: `%${supplierName}%` });
        }

        const { resources: assessments } = await container.items.query({
            query: queryText,
            parameters
        }).fetchAll();

        logger.info('Found completed assessments for history', withReq(req, {
            count: assessments.length,
        }));

        // Load assessment type definition to get sections/questionKeys
        const typeContainer = await cosmosManager.getContainer('AssessmentTypes');
        const { resources: typeResults } = await typeContainer.items.query({
            query: 'SELECT * FROM c WHERE c.id = @id OR c.key = @id',
            parameters: [{ name: '@id', value: type }]
        }).fetchAll();

        let categoryDefs = [];
        if (typeResults.length > 0) {
            const assessmentTypeDef = typeResults[0];
            const sections = assessmentTypeDef.sections || [];
            categoryDefs = sections.map(section => ({
                key: section.key,
                name: section.title || section.name || section.key,
                questionKeys: section.questionKeys || []
            }));
        }

        const response = buildHistoryResponse(assessments, categoryDefs, type, supplierName);
        res.json(response);
    } catch (err) {
        logger.error('Error fetching assessment history', withReq(req, {
            error: err.message,
            stack: err.stack,
        }));
        res.status(500).json({ error: 'Failed to fetch assessment history' });
    }
});

module.exports = router;

// Export helpers for testing
module.exports.helpers = {
    getHalfYearPeriod,
    generatePeriodRange,
    normalizeScore,
    extractQuestionValue,
    calculateCategoryScore,
    calculateOverallScore,
    calculateTrend,
    getAssessmentDate,
    groupByPeriod,
    buildHistoryResponse,
    loadDevFallbackHistory
};
