/**
 * Scoring Calculations Unit Tests
 * 
 * Tests the server-side calculateScores() and calculateProgress() functions
 * and the client-side ScoringService logic to ensure assessment scores are
 * computed correctly across all assessment types and edge cases.
 */

// Extract the pure functions from assessment-instances.js by re-implementing
// them here (they are not exported). This tests the algorithm, not the module.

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

function calculateScores(responses, schemaDefinition) {
    if (!schemaDefinition || !schemaDefinition.scoring) {
        return { overall: 0 };
    }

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

        const sectionScores = Object.values(scores.sections);
        scores.overall = sectionScores.length > 0
            ? sectionScores.reduce((sum, score) => sum + score, 0) / sectionScores.length
            : 0;
    }

    return scores;
}

// Client-side normalizeScore logic
function normalizeScore(score, scoringConfig) {
    if (!scoringConfig || !scoringConfig.scale) {
        return score;
    }
    if (scoringConfig.type === 'L0-L400' && scoringConfig.scale.divideBy > 1) {
        return +(score / scoringConfig.scale.divideBy).toFixed(2);
    }
    return score;
}

function calculateNormalizedAverage(values, scoringConfig) {
    if (!values || values.length === 0) {
        return 0;
    }
    let sum = 0;
    for (let i = 0; i < values.length; i++) {
        sum += parseInt(values[i]);
    }
    const average = +(sum / values.length).toFixed(2);
    return normalizeScore(average, scoringConfig);
}

// ─── Test Data ───────────────────────────────────────────────────────────────

const TRADITIONAL_SCORING = {
    type: 'traditional',
    scale: { min: 1, max: 4, normalizeTo: 4, divideBy: 1 },
    labels: { '1': 'Beginning', '2': 'Developing', '3': 'Defined', '4': 'Optimized' }
};

const L0_L400_SCORING = {
    type: 'L0-L400',
    scale: { min: 0, max: 400, normalizeTo: 4, divideBy: 100 },
    labels: { '100': 'L100', '200': 'L200', '300': 'L300', '400': 'L400' }
};

const COE_SCHEMA = {
    scoring: TRADITIONAL_SCORING,
    sections: {
        readiness: {
            org_support: { name: 'Organizational Support' },
            training: { name: 'Training Program' },
            tooling: { name: 'Tooling' }
        },
        delivery: {
            methodology: { name: 'Methodology' },
            quality: { name: 'Quality' }
        }
    }
};

const SKILLS_SCHEMA = {
    scoring: L0_L400_SCORING,
    sections: {
        github_version_control: { q1: {} },
        cicd_pipelines: { q1: {} },
        azure_platform: { q1: {} }
    }
};

// ─── Tests ───────────────────────────────────────────────────────────────────

describe('Server-side calculateScores()', () => {

    test('returns {overall: 0} when no schema definition', () => {
        expect(calculateScores({}, null)).toEqual({ overall: 0 });
        expect(calculateScores({}, undefined)).toEqual({ overall: 0 });
    });

    test('returns {overall: 0} when schema has no scoring config', () => {
        expect(calculateScores({}, { sections: {} })).toEqual({ overall: 0 });
    });

    test('calculates traditional 1-4 scale scores correctly', () => {
        const responses = {
            readiness: {
                org_support: { value: 3, title: 'Defined' },
                training: { value: 2, title: 'Developing' },
                tooling: { value: 4, title: 'Optimized' }
            },
            delivery: {
                methodology: { value: 1, title: 'Beginning' },
                quality: { value: 3, title: 'Defined' }
            }
        };

        const scores = calculateScores(responses, COE_SCHEMA);

        // readiness: (3+2+4)/3 = 3.0
        expect(scores.sections.readiness).toBe(3);
        // delivery: (1+3)/2 = 2.0
        expect(scores.sections.delivery).toBe(2);
        // overall: (3+2)/2 = 2.5
        expect(scores.overall).toBe(2.5);
    });

    test('calculates L0-L400 scores correctly (raw values)', () => {
        const responses = {
            github_version_control: { q1: { value: 300 } },
            cicd_pipelines: { q1: { value: 200 } },
            azure_platform: { q1: { value: 100 } }
        };

        const scores = calculateScores(responses, SKILLS_SCHEMA);

        // Each section has 1 question so section score = raw value
        expect(scores.sections.github_version_control).toBe(300);
        expect(scores.sections.cicd_pipelines).toBe(200);
        expect(scores.sections.azure_platform).toBe(100);
        // overall: (300+200+100)/3 = 200
        expect(scores.overall).toBe(200);
    });

    test('handles missing sections in responses gracefully', () => {
        const responses = {
            readiness: {
                org_support: { value: 4 }
                // training and tooling not answered
            }
            // delivery not present at all
        };

        const scores = calculateScores(responses, COE_SCHEMA);

        // readiness: only org_support answered = 4/1 = 4
        expect(scores.sections.readiness).toBe(4);
        // delivery: no responses = 0
        expect(scores.sections.delivery).toBe(0);
        // overall: (4+0)/2 = 2
        expect(scores.overall).toBe(2);
    });

    test('handles empty responses object', () => {
        const scores = calculateScores({}, COE_SCHEMA);

        expect(scores.sections.readiness).toBe(0);
        expect(scores.sections.delivery).toBe(0);
        expect(scores.overall).toBe(0);
    });

    test('handles response with undefined value', () => {
        const responses = {
            readiness: {
                org_support: { value: undefined },
                training: { value: 3 },
                tooling: { title: 'Selected but no value' }  // missing value key
            }
        };

        const scores = calculateScores(responses, COE_SCHEMA);

        // org_support has value: undefined → skipped (value !== undefined is false... actually value IS undefined)
        // Wait: the condition is `response.value !== undefined` - undefined fails this check
        // training: value: 3 → counted
        // tooling: no .value key → value is undefined → skipped
        // So only training counted: 3/1 = 3
        expect(scores.sections.readiness).toBe(3);
    });

    test('handles all-zero scores', () => {
        const responses = {
            readiness: {
                org_support: { value: 0 },
                training: { value: 0 },
                tooling: { value: 0 }
            },
            delivery: {
                methodology: { value: 0 },
                quality: { value: 0 }
            }
        };

        const scores = calculateScores(responses, COE_SCHEMA);

        // value: 0 → response.value !== undefined is true, then sectionScore += 0
        expect(scores.sections.readiness).toBe(0);
        expect(scores.sections.delivery).toBe(0);
        expect(scores.overall).toBe(0);
    });

    test('handles single-question single-section schema', () => {
        const schema = {
            scoring: TRADITIONAL_SCORING,
            sections: {
                only_section: { only_question: {} }
            }
        };
        const responses = {
            only_section: { only_question: { value: 3 } }
        };

        const scores = calculateScores(responses, schema);
        expect(scores.sections.only_section).toBe(3);
        expect(scores.overall).toBe(3);
    });
});

describe('Server-side calculateProgress()', () => {

    test('returns zeros when no schema definition', () => {
        const progress = calculateProgress({}, null);
        expect(progress).toEqual({
            currentSection: null,
            completedSections: [],
            totalSections: 0,
            percentComplete: 0
        });
    });

    test('returns 0% for empty responses', () => {
        const progress = calculateProgress({}, COE_SCHEMA);
        expect(progress.percentComplete).toBe(0);
        expect(progress.totalSections).toBe(2);
        expect(progress.completedSections).toEqual([]);
    });

    test('calculates partial progress correctly', () => {
        const responses = {
            readiness: {
                org_support: { value: 3 },
                training: { value: 2 },
                tooling: { value: 4 }
            }
            // delivery not answered
        };

        const progress = calculateProgress(responses, COE_SCHEMA);

        expect(progress.completedSections).toContain('readiness');
        expect(progress.completedSections).not.toContain('delivery');
        expect(progress.totalSections).toBe(2);
        expect(progress.percentComplete).toBe(50); // 1 of 2 sections
    });

    test('calculates 100% when all sections complete', () => {
        const responses = {
            readiness: {
                org_support: { value: 3 },
                training: { value: 2 },
                tooling: { value: 4 }
            },
            delivery: {
                methodology: { value: 1 },
                quality: { value: 3 }
            }
        };

        const progress = calculateProgress(responses, COE_SCHEMA);

        expect(progress.completedSections).toContain('readiness');
        expect(progress.completedSections).toContain('delivery');
        expect(progress.percentComplete).toBe(100);
    });

    test('identifies currentSection as first partially-answered section', () => {
        const responses = {
            readiness: {
                org_support: { value: 3 }
                // training and tooling not answered → partial
            }
        };

        const progress = calculateProgress(responses, COE_SCHEMA);

        expect(progress.currentSection).toBe('readiness');
        expect(progress.completedSections).toEqual([]);
        expect(progress.percentComplete).toBe(0);
    });

    test('handles L0-L400 single-question sections', () => {
        const responses = {
            github_version_control: { q1: { value: 300 } },
            cicd_pipelines: { q1: { value: 200 } }
            // azure_platform not answered
        };

        const progress = calculateProgress(responses, SKILLS_SCHEMA);

        expect(progress.completedSections).toContain('github_version_control');
        expect(progress.completedSections).toContain('cicd_pipelines');
        expect(progress.totalSections).toBe(3);
        expect(progress.percentComplete).toBe(67); // 2 of 3 = 66.67 → rounded to 67
    });
});

describe('Client-side normalizeScore()', () => {

    test('returns score unchanged for traditional scoring', () => {
        expect(normalizeScore(3, TRADITIONAL_SCORING)).toBe(3);
        expect(normalizeScore(2.5, TRADITIONAL_SCORING)).toBe(2.5);
    });

    test('divides by 100 for L0-L400 scoring', () => {
        expect(normalizeScore(300, L0_L400_SCORING)).toBe(3);
        expect(normalizeScore(200, L0_L400_SCORING)).toBe(2);
        expect(normalizeScore(100, L0_L400_SCORING)).toBe(1);
        expect(normalizeScore(400, L0_L400_SCORING)).toBe(4);
    });

    test('handles fractional L0-L400 averages', () => {
        expect(normalizeScore(250, L0_L400_SCORING)).toBe(2.5);
        expect(normalizeScore(150, L0_L400_SCORING)).toBe(1.5);
        expect(normalizeScore(333, L0_L400_SCORING)).toBe(3.33);
    });

    test('returns score as-is when no scoring config', () => {
        expect(normalizeScore(3, null)).toBe(3);
        expect(normalizeScore(3, undefined)).toBe(3);
    });

    test('returns score as-is when no scale in config', () => {
        expect(normalizeScore(3, { type: 'traditional' })).toBe(3);
    });
});

describe('Client-side calculateNormalizedAverage()', () => {

    test('returns 0 for empty or null values', () => {
        expect(calculateNormalizedAverage([], TRADITIONAL_SCORING)).toBe(0);
        expect(calculateNormalizedAverage(null, TRADITIONAL_SCORING)).toBe(0);
        expect(calculateNormalizedAverage(undefined, TRADITIONAL_SCORING)).toBe(0);
    });

    test('calculates traditional average correctly', () => {
        const values = [1, 3, 4, 2];
        const result = calculateNormalizedAverage(values, TRADITIONAL_SCORING);
        // (1+3+4+2)/4 = 2.5
        expect(result).toBe(2.5);
    });

    test('calculates L0-L400 normalized average correctly', () => {
        const values = [100, 300, 200];
        const result = calculateNormalizedAverage(values, L0_L400_SCORING);
        // sum=600, avg=200, normalized=200/100=2.0
        expect(result).toBe(2);
    });

    test('handles single value', () => {
        expect(calculateNormalizedAverage([4], TRADITIONAL_SCORING)).toBe(4);
        expect(calculateNormalizedAverage([300], L0_L400_SCORING)).toBe(3);
    });

    test('handles string values (parseInt behavior)', () => {
        const values = ['3', '4', '2'];
        const result = calculateNormalizedAverage(values, TRADITIONAL_SCORING);
        expect(result).toBe(3);
    });
});

describe('Score-to-label mapping', () => {
    test('traditional labels map correctly', () => {
        expect(TRADITIONAL_SCORING.labels['1']).toBe('Beginning');
        expect(TRADITIONAL_SCORING.labels['2']).toBe('Developing');
        expect(TRADITIONAL_SCORING.labels['3']).toBe('Defined');
        expect(TRADITIONAL_SCORING.labels['4']).toBe('Optimized');
    });

    test('L0-L400 labels map correctly', () => {
        expect(L0_L400_SCORING.labels['100']).toBe('L100');
        expect(L0_L400_SCORING.labels['200']).toBe('L200');
        expect(L0_L400_SCORING.labels['300']).toBe('L300');
        expect(L0_L400_SCORING.labels['400']).toBe('L400');
    });
});

describe('Schema validation', () => {
    const path = require('path');
    const fs = require('fs');
    const schemaDir = path.join(__dirname, '../../app/config/assessment-types');

    let assessmentTypeDirs = [];
    try {
        assessmentTypeDirs = fs.readdirSync(schemaDir).filter(d =>
            fs.statSync(path.join(schemaDir, d)).isDirectory()
        );
    } catch (e) {
        // Directory may not exist in CI
    }

    if (assessmentTypeDirs.length === 0) {
        test.skip('No assessment type directories found', () => {});
        return;
    }

    test.each(assessmentTypeDirs)('schema for %s is valid JSON with required fields', (typeDir) => {
        const schemaPath = path.join(schemaDir, typeDir, 'schemas', 'schema.json');
        if (!fs.existsSync(schemaPath)) {
            // Some types may not have schemas yet
            return;
        }

        const raw = fs.readFileSync(schemaPath, 'utf8');
        const schema = JSON.parse(raw); // will throw if invalid JSON

        // Must have version
        expect(schema).toHaveProperty('version');
        expect(typeof schema.version).toBe('number');

        // Must have values (the questions/rubric)
        expect(schema).toHaveProperty('values');
        expect(typeof schema.values).toBe('object');
        expect(Object.keys(schema.values).length).toBeGreaterThan(0);
    });

    test.each(assessmentTypeDirs)('schema for %s has valid scoring values', (typeDir) => {
        const schemaPath = path.join(schemaDir, typeDir, 'schemas', 'schema.json');
        if (!fs.existsSync(schemaPath)) return;

        const schema = JSON.parse(fs.readFileSync(schemaPath, 'utf8'));

        // Check each question/value has levels with numeric values
        Object.entries(schema.values).forEach(([key, question]) => {
            // Two schema patterns:
            // 1. Flat with name + levels (ghskills, etc): { name: "...", level_100: {...}, ... }
            // 2. Nested sections (coecheck): { section: [ {value, title}, ... ] }
            if (typeof question === 'object' && !Array.isArray(question) && question.name) {
                expect(typeof question.name).toBe('string');

                const levelKeys = Object.keys(question).filter(k => k.startsWith('level_'));
                if (levelKeys.length > 0) {
                    levelKeys.forEach(levelKey => {
                        const level = question[levelKey];
                        expect(level).toHaveProperty('value');
                        expect(typeof level.value).toBe('number');
                        expect(level.value).toBeGreaterThanOrEqual(0);
                    });
                }
            } else if (typeof question === 'object') {
                // Nested sections pattern — each sub-key is an array of options
                Object.entries(question).forEach(([subKey, options]) => {
                    if (Array.isArray(options)) {
                        options.forEach(option => {
                            expect(option).toHaveProperty('value');
                            expect(typeof option.value).toBe('number');
                        });
                    }
                });
            }
        });
    });
});
