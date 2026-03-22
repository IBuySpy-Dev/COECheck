/**
 * Tests for assessment-queries utility
 * Validates query builders produce correct SQL and parameters.
 */

const { AssessmentInstanceQueries, AssessmentTypeQueries, QueryUtils } =
    require('../../../app/utility/assessment-queries');

describe('AssessmentInstanceQueries', () => {
    describe('getByUserId', () => {
        it('should build query with userId parameter', () => {
            const result = AssessmentInstanceQueries.getByUserId('user@test.com');
            expect(result.query).toContain('c.userId = @userId');
            expect(result.query).toContain('c.deleted != true');
            expect(result.parameters).toEqual([
                { name: '@userId', value: 'user@test.com' }
            ]);
        });
    });

    describe('getById', () => {
        it('should build query with instanceId parameter', () => {
            const result = AssessmentInstanceQueries.getById('inst-123');
            expect(result.query).toContain('c.id = @instanceId');
            expect(result.parameters).toEqual([
                { name: '@instanceId', value: 'inst-123' }
            ]);
        });
    });

    describe('getByUserIdAndType', () => {
        it('should build query filtering by userId and assessmentTypeKey', () => {
            const result = AssessmentInstanceQueries.getByUserIdAndType('user@test.com', 'coecheck');
            expect(result.query).toContain('c.userId = @userId');
            expect(result.query).toContain('c.assessmentTypeKey = @typeKey');
            expect(result.query).toContain('c.deleted != true');
            expect(result.parameters).toHaveLength(2);
            expect(result.parameters).toContainEqual({ name: '@userId', value: 'user@test.com' });
            expect(result.parameters).toContainEqual({ name: '@typeKey', value: 'coecheck' });
        });
    });

    describe('search', () => {
        it('should build query with no filters', () => {
            const result = AssessmentInstanceQueries.search();
            expect(result.query).toContain('SELECT * FROM c');
            expect(result.query).toContain('c.deleted != true');
            expect(result.parameters).toEqual([]);
        });

        it('should add userId filter when provided', () => {
            const result = AssessmentInstanceQueries.search({ userId: 'user@test.com' });
            expect(result.query).toContain('c.userId = @userId');
            expect(result.parameters).toContainEqual({ name: '@userId', value: 'user@test.com' });
        });

        it('should add assessmentTypeKey filter when provided', () => {
            const result = AssessmentInstanceQueries.search({ assessmentTypeKey: 'coecheck' });
            expect(result.query).toContain('c.assessmentTypeKey = @typeKey');
            expect(result.parameters).toContainEqual({ name: '@typeKey', value: 'coecheck' });
        });

        it('should combine multiple filters', () => {
            const result = AssessmentInstanceQueries.search({
                userId: 'user@test.com',
                assessmentTypeKey: 'coecheck'
            });
            expect(result.query).toContain('c.userId = @userId');
            expect(result.query).toContain('c.assessmentTypeKey = @typeKey');
            expect(result.query).toContain('c.deleted != true');
            expect(result.parameters).toHaveLength(2);
        });

        it('should skip deleted filter when includeDeleted is true', () => {
            const result = AssessmentInstanceQueries.search({ includeDeleted: true });
            expect(result.query).not.toContain('deleted');
            expect(result.parameters).toEqual([]);
        });

        it('should return empty WHERE when includeDeleted and no filters', () => {
            const result = AssessmentInstanceQueries.search({ includeDeleted: true });
            expect(result.query).toBe('SELECT * FROM c ');
        });
    });
});

describe('AssessmentTypeQueries', () => {
    describe('getByKeyAndVersion', () => {
        it('should query by typeKey and version when version is provided', () => {
            const result = AssessmentTypeQueries.getByKeyAndVersion('coecheck', '2.0');
            expect(result.query).toContain('c.typeKey = @typeKey');
            expect(result.query).toContain('c.version = @version');
            expect(result.parameters).toContainEqual({ name: '@typeKey', value: 'coecheck' });
            expect(result.parameters).toContainEqual({ name: '@version', value: '2.0' });
        });

        it('should query latest version when version is not provided', () => {
            const result = AssessmentTypeQueries.getByKeyAndVersion('coecheck');
            expect(result.query).toContain('c.typeKey = @typeKey');
            expect(result.query).toContain('c.isLatestVersion = true');
            expect(result.query).not.toContain('@version');
            expect(result.parameters).toHaveLength(1);
        });

        it('should query latest version when version is null', () => {
            const result = AssessmentTypeQueries.getByKeyAndVersion('coecheck', null);
            expect(result.query).toContain('c.isLatestVersion = true');
            expect(result.parameters).toHaveLength(1);
        });
    });

    describe('getAll', () => {
        it('should return only latest versions by default', () => {
            const result = AssessmentTypeQueries.getAll();
            expect(result.query).toContain('c.isLatestVersion = true');
            expect(result.parameters).toEqual([]);
        });

        it('should return all versions when latestOnly is false', () => {
            const result = AssessmentTypeQueries.getAll(false);
            expect(result.query).toBe('SELECT * FROM c');
            expect(result.parameters).toEqual([]);
        });
    });

    describe('getLatestByKey', () => {
        it('should query latest version for a specific typeKey', () => {
            const result = AssessmentTypeQueries.getLatestByKey('ghskills');
            expect(result.query).toContain('c.typeKey = @typeKey');
            expect(result.query).toContain('c.isLatestVersion = true');
            expect(result.parameters).toEqual([{ name: '@typeKey', value: 'ghskills' }]);
        });
    });
});

describe('QueryUtils', () => {
    describe('addOrderBy', () => {
        it('should append ORDER BY clause', () => {
            const base = { query: 'SELECT * FROM c', parameters: [] };
            const result = QueryUtils.addOrderBy(base, 'timestamp', 'DESC');
            expect(result.query).toBe('SELECT * FROM c ORDER BY c.timestamp DESC');
            expect(result.parameters).toEqual([]);
        });

        it('should default to ASC direction', () => {
            const base = { query: 'SELECT * FROM c', parameters: [] };
            const result = QueryUtils.addOrderBy(base, 'name');
            expect(result.query).toContain('ORDER BY c.name ASC');
        });

        it('should not mutate the original query object', () => {
            const base = { query: 'SELECT * FROM c', parameters: [] };
            QueryUtils.addOrderBy(base, 'name');
            expect(base.query).toBe('SELECT * FROM c');
        });
    });

    describe('addTop', () => {
        it('should replace SELECT with SELECT TOP N', () => {
            const base = { query: 'SELECT * FROM c', parameters: [] };
            const result = QueryUtils.addTop(base, 10);
            expect(result.query).toBe('SELECT TOP 10 * FROM c');
        });

        it('should not mutate the original query object', () => {
            const base = { query: 'SELECT * FROM c', parameters: [] };
            QueryUtils.addTop(base, 5);
            expect(base.query).toBe('SELECT * FROM c');
        });

        it('should preserve existing parameters', () => {
            const base = {
                query: 'SELECT * FROM c WHERE c.id = @id',
                parameters: [{ name: '@id', value: '123' }]
            };
            const result = QueryUtils.addTop(base, 1);
            expect(result.query).toBe('SELECT TOP 1 * FROM c WHERE c.id = @id');
            expect(result.parameters).toEqual([{ name: '@id', value: '123' }]);
        });
    });
});
