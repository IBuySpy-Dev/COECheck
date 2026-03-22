/**
 * Tests for assessment-config module
 * Validates assessment type scanning, path resolution, and fallback UI definitions.
 */

const path = require('path');

describe('assessment-config', () => {
    let assessmentConfig;
    let mockReaddirSync, mockExistsSync;

    beforeEach(() => {
        jest.resetModules();

        // Build mock directory entries (Dirent-like objects)
        const makeDirent = (name, isDir) => ({ name, isDirectory: () => isDir });

        mockReaddirSync = jest.fn().mockReturnValue([
            makeDirent('coecheck', true),
            makeDirent('ghskills', true),
            makeDirent('appseskills', true),
            makeDirent('README.md', false), // file, not directory
        ]);

        mockExistsSync = jest.fn().mockReturnValue(true);

        jest.mock('fs', () => {
            const actual = jest.requireActual('fs');
            return {
                ...actual,
                readdirSync: (...args) => {
                    // Only mock the assessment-types directory
                    if (args[0] && args[0].includes('assessment-types')) {
                        return mockReaddirSync(...args);
                    }
                    return actual.readdirSync(...args);
                },
                existsSync: (...args) => {
                    if (args[0] && (args[0].includes('assessment-types') || args[0].includes('ui'))) {
                        return mockExistsSync(...args);
                    }
                    return actual.existsSync(...args);
                },
            };
        });

        assessmentConfig = require('../../../app/config/assessment-config');
    });

    afterEach(() => {
        jest.restoreAllMocks();
        jest.resetModules();
    });

    describe('formatAssessmentName', () => {
        it('should return known assessment names from pattern map', () => {
            expect(assessmentConfig.formatAssessmentName('coecheck')).toBe('COE Check');
            expect(assessmentConfig.formatAssessmentName('ghskills')).toBe('GitHub Skills');
            expect(assessmentConfig.formatAssessmentName('appseskills')).toBe('Apps SE Skills');
            expect(assessmentConfig.formatAssessmentName('azureseskills')).toBe('Azure SE Skills');
            expect(assessmentConfig.formatAssessmentName('dataseskills')).toBe('Data SE Skills');
            expect(assessmentConfig.formatAssessmentName('infraeskills')).toBe('Infra SE Skills');
            expect(assessmentConfig.formatAssessmentName('semanagerskills')).toBe('SE Manager Skills');
        });

        it('should format unknown names with camelCase splitting', () => {
            expect(assessmentConfig.formatAssessmentName('myCustomType')).toBe('My Custom Type');
        });

        it('should capitalize first letter of unknown names', () => {
            expect(assessmentConfig.formatAssessmentName('simple')).toBe('Simple');
        });
    });

    describe('getAvailableAssessmentTypes', () => {
        it('should return assessment types with UI directories', () => {
            const types = assessmentConfig.getAvailableAssessmentTypes();

            expect(types).toHaveLength(3);
            expect(types.map(t => t.key)).toEqual(['coecheck', 'ghskills', 'appseskills']);
        });

        it('should include key, name, uiPath, dataPath, schemaPath for each type', () => {
            const types = assessmentConfig.getAvailableAssessmentTypes();
            const coe = types.find(t => t.key === 'coecheck');

            expect(coe.name).toBe('COE Check');
            expect(coe.uiPath).toContain(path.join('assessment-types', 'coecheck', 'ui'));
            expect(coe.dataPath).toContain(path.join('assessment-types', 'coecheck', 'data'));
            expect(coe.schemaPath).toContain(path.join('assessment-types', 'coecheck', 'schemas'));
        });

        it('should exclude directories without ui folder', () => {
            mockExistsSync = jest.fn((p) => {
                // Only coecheck has a ui folder
                return p.includes('coecheck');
            });
            jest.resetModules();
            jest.mock('fs', () => {
                const actual = jest.requireActual('fs');
                return {
                    ...actual,
                    readdirSync: (...args) => {
                        if (args[0] && args[0].includes('assessment-types')) {
                            const makeDirent = (name, isDir) => ({ name, isDirectory: () => isDir });
                            return [makeDirent('coecheck', true), makeDirent('notype', true)];
                        }
                        return actual.readdirSync(...args);
                    },
                    existsSync: mockExistsSync,
                };
            });

            const config = require('../../../app/config/assessment-config');
            const types = config.getAvailableAssessmentTypes();
            expect(types).toHaveLength(1);
            expect(types[0].key).toBe('coecheck');
        });

        it('should return empty array when directory scan fails', () => {
            mockReaddirSync.mockImplementation(() => { throw new Error('ENOENT'); });
            jest.resetModules();
            jest.mock('fs', () => {
                const actual = jest.requireActual('fs');
                return {
                    ...actual,
                    readdirSync: (...args) => {
                        if (args[0] && args[0].includes('assessment-types')) {
                            throw new Error('ENOENT');
                        }
                        return actual.readdirSync(...args);
                    },
                    existsSync: () => true,
                };
            });

            const config = require('../../../app/config/assessment-config');
            const types = config.getAvailableAssessmentTypes();
            expect(types).toEqual([]);
        });
    });

    describe('getDynamicUIPaths', () => {
        it('should return paths for each assessment type plus common paths', () => {
            const paths = assessmentConfig.getDynamicUIPaths('home');

            // 3 assessment types + common/ui + fallback-ui + legacy
            expect(paths.length).toBeGreaterThanOrEqual(6);
            // Each assessment type should contribute a home-ui.json path
            expect(paths.some(p => p.includes('coecheck') && p.endsWith('home-ui.json'))).toBe(true);
            expect(paths.some(p => p.includes('ghskills') && p.endsWith('home-ui.json'))).toBe(true);
        });

        it('should include common UI paths', () => {
            const paths = assessmentConfig.getDynamicUIPaths('login');

            expect(paths.some(p => p.includes('assessment-common'))).toBe(true);
            expect(paths.some(p => p.includes('fallback-ui'))).toBe(true);
        });

        it('should format filenames as pageKey-ui.json', () => {
            const paths = assessmentConfig.getDynamicUIPaths('results');
            paths.forEach(p => {
                expect(p).toMatch(/results-ui\.json$/);
            });
        });
    });

    describe('getFallbackUIDefinition', () => {
        it('should return definition with assessment types when types are available', () => {
            const result = assessmentConfig.getFallbackUIDefinition('home');

            expect(result.pageKey).toBe('home');
            expect(result.title).toBe('Home Page');
            expect(result.loading).toBe(false);
            expect(result.assessmentTypes).toBeDefined();
            expect(result.assessmentTypes.length).toBeGreaterThan(0);
            expect(result.assessmentTypes[0]).toHaveProperty('key');
            expect(result.assessmentTypes[0]).toHaveProperty('name');
            expect(result.assessmentTypes[0]).toHaveProperty('available');
        });

        it('should return error definition when no types are configured', () => {
            mockReaddirSync.mockReturnValue([]);
            jest.resetModules();
            jest.mock('fs', () => {
                const actual = jest.requireActual('fs');
                return {
                    ...actual,
                    readdirSync: (...args) => {
                        if (args[0] && args[0].includes('assessment-types')) return [];
                        return actual.readdirSync(...args);
                    },
                    existsSync: () => true,
                };
            });

            const config = require('../../../app/config/assessment-config');
            const result = config.getFallbackUIDefinition('admin');

            expect(result.pageKey).toBe('admin');
            expect(result.error).toBe('NO_ASSESSMENTS_CONFIGURED');
            expect(result.message).toContain('configure assessment types');
        });

        it('should capitalize pageKey in title', () => {
            const result = assessmentConfig.getFallbackUIDefinition('dashboard');
            expect(result.title).toBe('Dashboard Page');
        });
    });
});
