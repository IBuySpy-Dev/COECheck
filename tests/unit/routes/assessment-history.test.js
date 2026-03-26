/**
 * Tests for assessment-history route
 * Validates period bucketing, score calculation, trend detection, and dev fallback.
 */

const {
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
} = require('../../../app/routes/assessment-history').helpers;

// --- Period Bucketing Tests ---

describe('assessment-history: period bucketing', () => {
    test('getHalfYearPeriod returns 1H for January', () => {
        expect(getHalfYearPeriod('2024-01-15T00:00:00Z')).toBe('1H 2024');
    });

    test('getHalfYearPeriod returns 1H for June', () => {
        expect(getHalfYearPeriod('2024-06-30T23:59:59Z')).toBe('1H 2024');
    });

    test('getHalfYearPeriod returns 2H for July', () => {
        expect(getHalfYearPeriod('2024-07-01T00:00:00Z')).toBe('2H 2024');
    });

    test('getHalfYearPeriod returns 2H for December', () => {
        expect(getHalfYearPeriod('2024-12-31T23:59:59Z')).toBe('2H 2024');
    });

    test('getHalfYearPeriod returns null for invalid date', () => {
        expect(getHalfYearPeriod('not-a-date')).toBeNull();
    });

    test('generatePeriodRange creates consecutive half-year periods', () => {
        const periods = generatePeriodRange(
            new Date('2023-07-01T00:00:00Z'),
            new Date('2025-07-01T00:00:00Z')
        );
        expect(periods).toEqual([
            '2H 2023', '1H 2024', '2H 2024', '1H 2025', '2H 2025'
        ]);
    });

    test('generatePeriodRange handles single period', () => {
        const periods = generatePeriodRange(
            new Date('2024-03-01'),
            new Date('2024-05-01')
        );
        expect(periods).toEqual(['1H 2024']);
    });

    test('groupByPeriod groups assessments correctly', () => {
        const assessments = [
            { id: '1', lastUpdated: '2024-01-15T00:00:00Z' },
            { id: '2', lastUpdated: '2024-03-20T00:00:00Z' },
            { id: '3', lastUpdated: '2024-08-10T00:00:00Z' },
        ];
        const groups = groupByPeriod(assessments);
        expect(groups.get('1H 2024')).toHaveLength(2);
        expect(groups.get('2H 2024')).toHaveLength(1);
    });

    test('groupByPeriod skips assessments without dates', () => {
        const assessments = [
            { id: '1' }, // no date
            { id: '2', lastUpdated: '2024-08-10T00:00:00Z' },
        ];
        const groups = groupByPeriod(assessments);
        expect(groups.size).toBe(1);
        expect(groups.get('2H 2024')).toHaveLength(1);
    });
});

// --- Score Calculation Tests ---

describe('assessment-history: score calculation', () => {
    test('normalizeScore converts 100 to 0%', () => {
        expect(normalizeScore(100)).toBe(0);
    });

    test('normalizeScore converts 400 to 100%', () => {
        expect(normalizeScore(400)).toBe(100);
    });

    test('normalizeScore converts 250 to 50%', () => {
        expect(normalizeScore(250)).toBe(50);
    });

    test('normalizeScore converts 175 to 25%', () => {
        expect(normalizeScore(175)).toBe(25);
    });

    test('normalizeScore returns null for null input', () => {
        expect(normalizeScore(null)).toBeNull();
    });

    test('normalizeScore returns null for undefined input', () => {
        expect(normalizeScore(undefined)).toBeNull();
    });

    test('extractQuestionValue reads from legacy sections.scores format', () => {
        const assessment = {
            sections: {
                pricing: { title: 'Pricing', scores: { q1: 200, q2: 300 } }
            }
        };
        expect(extractQuestionValue(assessment, 'pricing', 'q1')).toBe(200);
        expect(extractQuestionValue(assessment, 'pricing', 'q2')).toBe(300);
    });

    test('extractQuestionValue reads from responses format', () => {
        const assessment = {
            responses: {
                quality: { q1: { value: 300 }, q2: { value: 400 } }
            }
        };
        expect(extractQuestionValue(assessment, 'quality', 'q1')).toBe(300);
        expect(extractQuestionValue(assessment, 'quality', 'q2')).toBe(400);
    });

    test('extractQuestionValue reads from flat assessment format', () => {
        const assessment = {
            assessment: {
                q1: { value: 200, title: 'L200' },
                q2: { value: 300, title: 'L300' }
            }
        };
        expect(extractQuestionValue(assessment, 'any_section', 'q1')).toBe(200);
    });

    test('extractQuestionValue returns null for missing question', () => {
        const assessment = { sections: { pricing: { scores: {} } } };
        expect(extractQuestionValue(assessment, 'pricing', 'missing_key')).toBeNull();
    });

    test('calculateCategoryScore averages and normalizes question values', () => {
        const assessment = {
            sections: {
                quality: { scores: { q1: 100, q2: 400 } }
            }
        };
        // Average of 100 and 400 = 250 → normalized: (250-100)/(400-100)*100 = 50%
        expect(calculateCategoryScore(assessment, 'quality', ['q1', 'q2'])).toBe(50);
    });

    test('calculateCategoryScore returns null when no values found', () => {
        const assessment = { sections: {} };
        expect(calculateCategoryScore(assessment, 'missing', ['q1'])).toBeNull();
    });

    test('calculateCategoryScore ignores missing questions', () => {
        const assessment = {
            sections: {
                pricing: { scores: { q1: 400 } }
            }
        };
        // Only q1 has value (400) → normalized: 100%
        expect(calculateCategoryScore(assessment, 'pricing', ['q1', 'q2'])).toBe(100);
    });

    test('calculateOverallScore averages category scores', () => {
        expect(calculateOverallScore([50, 100, 0])).toBe(50);
    });

    test('calculateOverallScore handles nulls', () => {
        expect(calculateOverallScore([null, 60, null, 80])).toBe(70);
    });

    test('calculateOverallScore returns null for empty array', () => {
        expect(calculateOverallScore([])).toBeNull();
    });
});

// --- Trend Detection Tests ---

describe('assessment-history: trend detection', () => {
    test('trend is "up" when last score is >5% higher', () => {
        expect(calculateTrend([50, 60, 70])).toBe('up');
    });

    test('trend is "down" when last score is >5% lower', () => {
        expect(calculateTrend([70, 60, 50])).toBe('down');
    });

    test('trend is "stable" when difference is within 5%', () => {
        expect(calculateTrend([70, 72, 73])).toBe('stable');
    });

    test('trend is "stable" for a single non-zero value', () => {
        expect(calculateTrend([0, 0, 70])).toBe('stable');
    });

    test('trend is "stable" for empty scores', () => {
        expect(calculateTrend([])).toBe('stable');
    });

    test('trend skips zero values when comparing', () => {
        // Non-zero values: 60, 80 → difference 20 → "up"
        expect(calculateTrend([60, 0, 80])).toBe('up');
    });

    test('trend boundary: exactly 5% difference is stable', () => {
        expect(calculateTrend([70, 75])).toBe('stable');
    });

    test('trend boundary: just over 5% difference is up', () => {
        expect(calculateTrend([70, 75.01])).toBe('up');
    });

    test('trend boundary: just under -5% difference is down', () => {
        expect(calculateTrend([75.01, 70])).toBe('down');
    });
});

// --- getAssessmentDate Tests ---

describe('assessment-history: getAssessmentDate', () => {
    test('prefers completedDate', () => {
        const a = { completedDate: '2024-06-01', lastUpdated: '2024-05-01', created: '2024-01-01' };
        expect(getAssessmentDate(a)).toBe('2024-06-01');
    });

    test('falls back to lastUpdated', () => {
        const a = { lastUpdated: '2024-05-01', created: '2024-01-01' };
        expect(getAssessmentDate(a)).toBe('2024-05-01');
    });

    test('falls back to created', () => {
        const a = { created: '2024-01-01' };
        expect(getAssessmentDate(a)).toBe('2024-01-01');
    });

    test('returns null when no date fields exist', () => {
        expect(getAssessmentDate({})).toBeNull();
    });
});

// --- buildHistoryResponse Integration Tests ---

describe('assessment-history: buildHistoryResponse', () => {
    const categoryDefs = [
        { key: 'pricing', name: 'Cost / Value', questionKeys: ['p1', 'p2'] },
        { key: 'quality', name: 'Quality', questionKeys: ['q1', 'q2'] },
    ];

    test('builds correct response with multiple periods', () => {
        const assessments = [
            {
                id: 'a1',
                completedDate: '2024-02-15T00:00:00Z',
                sections: {
                    pricing: { scores: { p1: 200, p2: 300 } },
                    quality: { scores: { q1: 300, q2: 400 } }
                }
            },
            {
                id: 'a2',
                completedDate: '2024-08-15T00:00:00Z',
                sections: {
                    pricing: { scores: { p1: 300, p2: 400 } },
                    quality: { scores: { q1: 200, q2: 200 } }
                }
            }
        ];

        const result = buildHistoryResponse(assessments, categoryDefs, 'test', 'TestVendor');

        expect(result.supplier).toBe('TestVendor');
        expect(result.assessmentType).toBe('test');
        expect(result.periods).toEqual(['1H 2024', '2H 2024']);

        // 1H 2024: pricing avg = (200+300)/2 = 250 → norm = 50%
        expect(result.categories[0].key).toBe('pricing');
        expect(result.categories[0].scores[0]).toBe(50);

        // 2H 2024: pricing avg = (300+400)/2 = 350 → norm = 83.33%
        expect(result.categories[0].scores[1]).toBeCloseTo(83.33, 1);

        // 1H 2024: quality avg = (300+400)/2 = 350 → norm = 83.33%
        expect(result.categories[1].scores[0]).toBeCloseTo(83.33, 1);

        // 2H 2024: quality avg = (200+200)/2 = 200 → norm = 33.33%
        expect(result.categories[1].scores[1]).toBeCloseTo(33.33, 1);

        // Overall scores should be averages of category scores
        expect(result.overall.scores).toHaveLength(2);
        // 1H: (50 + 83.33) / 2 ≈ 66.67
        expect(result.overall.scores[0]).toBeCloseTo(66.67, 0);
    });

    test('returns empty response when no assessments provided', () => {
        const result = buildHistoryResponse([], categoryDefs, 'test', null);
        expect(result.periods).toEqual([]);
        expect(result.categories).toHaveLength(2);
        expect(result.categories[0].scores).toEqual([]);
        expect(result.overall.scores).toEqual([]);
        expect(result.overall.trend).toBe('stable');
    });

    test('fills gaps between periods with 0 scores', () => {
        const assessments = [
            {
                id: 'a1',
                completedDate: '2024-01-15T00:00:00Z',
                sections: {
                    pricing: { scores: { p1: 300, p2: 300 } },
                    quality: { scores: { q1: 300, q2: 300 } }
                }
            },
            {
                id: 'a2',
                completedDate: '2025-01-15T00:00:00Z',
                sections: {
                    pricing: { scores: { p1: 400, p2: 400 } },
                    quality: { scores: { q1: 400, q2: 400 } }
                }
            }
        ];

        const result = buildHistoryResponse(assessments, categoryDefs, 'test', null);
        // Should have 3 periods: 1H 2024, 2H 2024, 1H 2025
        expect(result.periods).toEqual(['1H 2024', '2H 2024', '1H 2025']);
        // 2H 2024 should have 0 scores (gap period)
        expect(result.categories[0].scores[1]).toBe(0);
        expect(result.categories[1].scores[1]).toBe(0);
    });
});

// --- Dev Fallback Tests ---

describe('assessment-history: dev fallback data', () => {
    test('supplier-history.json is valid JSON with required structure', () => {
        const path = require('path');
        const fs = require('fs');
        const filePath = path.join(__dirname, '../../../app/config/dev-fallback/coecheck/data/supplier-history.json');
        const data = JSON.parse(fs.readFileSync(filePath, 'utf8'));

        expect(data).toHaveProperty('supplier');
        expect(data).toHaveProperty('assessmentType');
        expect(data).toHaveProperty('periods');
        expect(data).toHaveProperty('currentPeriod');
        expect(data).toHaveProperty('categories');
        expect(data).toHaveProperty('overall');
    });

    test('dev fallback has 5 periods', () => {
        const path = require('path');
        const fs = require('fs');
        const filePath = path.join(__dirname, '../../../app/config/dev-fallback/coecheck/data/supplier-history.json');
        const data = JSON.parse(fs.readFileSync(filePath, 'utf8'));

        expect(data.periods).toHaveLength(5);
    });

    test('dev fallback has 5 categories with correct structure', () => {
        const path = require('path');
        const fs = require('fs');
        const filePath = path.join(__dirname, '../../../app/config/dev-fallback/coecheck/data/supplier-history.json');
        const data = JSON.parse(fs.readFileSync(filePath, 'utf8'));

        expect(data.categories).toHaveLength(5);
        data.categories.forEach(cat => {
            expect(cat).toHaveProperty('key');
            expect(cat).toHaveProperty('name');
            expect(cat).toHaveProperty('scores');
            expect(cat).toHaveProperty('trend');
            expect(cat.scores).toHaveLength(5);
            expect(['up', 'down', 'stable']).toContain(cat.trend);
        });
    });

    test('dev fallback overall has scores array matching periods length', () => {
        const path = require('path');
        const fs = require('fs');
        const filePath = path.join(__dirname, '../../../app/config/dev-fallback/coecheck/data/supplier-history.json');
        const data = JSON.parse(fs.readFileSync(filePath, 'utf8'));

        expect(data.overall.scores).toHaveLength(data.periods.length);
        expect(['up', 'down', 'stable']).toContain(data.overall.trend);
    });

    test('dev fallback category scores are valid numbers', () => {
        const path = require('path');
        const fs = require('fs');
        const filePath = path.join(__dirname, '../../../app/config/dev-fallback/coecheck/data/supplier-history.json');
        const data = JSON.parse(fs.readFileSync(filePath, 'utf8'));

        data.categories.forEach(cat => {
            cat.scores.forEach(score => {
                expect(typeof score).toBe('number');
                expect(score).toBeGreaterThanOrEqual(0);
                expect(score).toBeLessThanOrEqual(100);
            });
        });
    });
});

// --- Route Handler Tests ---

describe('assessment-history: route handler', () => {
    let router;
    let originalNodeEnv;

    beforeEach(() => {
        originalNodeEnv = process.env.NODE_ENV;
        process.env.NODE_ENV = 'development';
        jest.resetModules();

        // Mock logger
        jest.mock('../../../app/utility/logger', () => ({
            logger: { info: jest.fn(), warn: jest.fn(), error: jest.fn() },
            withReq: jest.fn(() => ({ info: jest.fn(), warn: jest.fn(), error: jest.fn() }))
        }));
    });

    afterEach(() => {
        process.env.NODE_ENV = originalNodeEnv;
        jest.restoreAllMocks();
    });

    function getRouteHandler() {
        const routerModule = require('../../../app/routes/assessment-history');
        const layer = routerModule.stack.find(l => l.route && l.route.path === '/' && l.route.methods.get);
        return layer.route.stack[0].handle;
    }

    test('returns 400 when type parameter is missing', async () => {
        const handler = getRouteHandler();
        const req = { query: {} };
        const res = {
            statusCode: 200,
            body: null,
            status(code) { this.statusCode = code; return this; },
            json(data) { this.body = data; return this; }
        };

        await handler(req, res);
        expect(res.statusCode).toBe(400);
        expect(res.body.error).toContain('type');
    });

    test('returns dev fallback data in development mode', async () => {
        const handler = getRouteHandler();
        const req = { query: { type: 'supplierskills' } };
        const res = {
            statusCode: 200,
            body: null,
            status(code) { this.statusCode = code; return this; },
            json(data) { this.body = data; return this; }
        };

        await handler(req, res);
        expect(res.statusCode).toBe(200);
        expect(res.body).toHaveProperty('supplier');
        expect(res.body).toHaveProperty('periods');
        expect(res.body).toHaveProperty('categories');
        expect(res.body).toHaveProperty('overall');
    });
});
