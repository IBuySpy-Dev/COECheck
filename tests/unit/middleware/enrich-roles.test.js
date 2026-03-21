/**
 * Tests for enrich-roles middleware
 * Validates group-to-role mapping, merging, caching, and fallback behavior.
 */

const path = require('path');

// Mutable mock data — prefixed with 'mock' so jest.mock() factories can reference it
let mockCurrentMappings = {};

// Mock fs at the top level so all requires within tests use it
jest.mock('fs', () => {
    const actual = jest.requireActual('fs');
    return {
        ...actual,
        readFileSync: jest.fn((filePath, encoding) => {
            if (filePath.includes('group-role-mappings.json')) {
                return JSON.stringify(mockCurrentMappings);
            }
            return actual.readFileSync(filePath, encoding);
        }),
        existsSync: actual.existsSync,
        writeFileSync: jest.fn(),
    };
});

describe('enrich-roles middleware', () => {
    let enrichRoles, clearCache;
    let req, res, next;
    let originalNodeEnv;

    const mockDefaultMappings = {
        mappings: [
            { groupId: 'aaa-111', groupName: 'Admins', role: 'Assessment.Admin', description: 'Admin access' },
            { groupId: 'bbb-222', groupName: 'Contributors', role: 'Assessment.Contributor', description: 'Contributor access' },
            { groupId: 'ccc-333', groupName: 'Readers', role: 'Assessment.Reader', description: 'Reader access' },
        ],
        settings: {
            enabled: true,
            source: 'groups',
            fallbackToDirectRoles: true,
        },
    };

    beforeEach(() => {
        originalNodeEnv = process.env.NODE_ENV;

        // Set default mock data
        mockCurrentMappings = JSON.parse(JSON.stringify(mockDefaultMappings));

        // Clear module cache to get fresh instance
        jest.resetModules();

        // Load the module in development mode (so loadMappings reads from mock fs)
        process.env.NODE_ENV = 'development';
        const enrichModule = require('../../../app/middleware/enrich-roles');
        enrichRoles = enrichModule;
        clearCache = enrichModule.clearCache;

        // Pre-populate cache while in dev mode (reads from mock fs, not Cosmos)
        enrichModule.clearCache();
        enrichModule.loadMappings();

        // Switch to production mode for middleware execution (so it doesn't skip)
        process.env.NODE_ENV = 'production-local';

        req = {
            user: {
                displayName: 'Test User',
                roles: [],
                _json: {
                    oid: 'test-oid',
                    groups: [],
                    roles: [],
                },
            },
        };

        res = {
            status: jest.fn(() => res),
            json: jest.fn(() => res),
        };

        next = jest.fn();
        // Don't clear cache here — it was pre-populated above
    });

    afterEach(() => {
        process.env.NODE_ENV = originalNodeEnv;
        jest.restoreAllMocks();
    });

    it('should skip enrichment when groups claim is empty', async () => {
        req.user._json.groups = [];
        req.user.roles = ['Assessment.Reader'];

        await enrichRoles(req, res, next);

        expect(next).toHaveBeenCalled();
        expect(req.user.roles).toEqual(['Assessment.Reader']);
    });

    it('should map single group to role correctly', async () => {
        req.user._json.groups = ['aaa-111'];
        req.user.roles = [];

        await enrichRoles(req, res, next);

        expect(next).toHaveBeenCalled();
        expect(req.user.roles).toContain('Assessment.Admin');
    });

    it('should map multiple groups to multiple roles', async () => {
        req.user._json.groups = ['aaa-111', 'bbb-222'];
        req.user.roles = [];

        await enrichRoles(req, res, next);

        expect(next).toHaveBeenCalled();
        expect(req.user.roles).toContain('Assessment.Admin');
        expect(req.user.roles).toContain('Assessment.Contributor');
        expect(req.user.roles).toHaveLength(2);
    });

    it('should merge group-derived roles with direct roles (no duplicates)', async () => {
        req.user._json.groups = ['aaa-111'];
        req.user.roles = ['Assessment.Admin', 'Assessment.Reader'];

        await enrichRoles(req, res, next);

        expect(next).toHaveBeenCalled();
        expect(req.user.roles).toContain('Assessment.Admin');
        expect(req.user.roles).toContain('Assessment.Reader');
        expect(req.user.roles).toHaveLength(2);
    });

    it('should fall back to direct roles when no mappings match (fallbackToDirectRoles: true)', async () => {
        req.user._json.groups = ['unknown-group-id'];
        req.user.roles = ['Assessment.Contributor'];

        await enrichRoles(req, res, next);

        expect(next).toHaveBeenCalled();
        expect(req.user.roles).toEqual(['Assessment.Contributor']);
    });

    it('should cache mappings for performance (does not reload on every request)', async () => {
        const fsMock = require('fs');

        req.user._json.groups = ['aaa-111'];
        await enrichRoles(req, res, next);

        // Second call — should use cache (no additional file read)
        next.mockClear();
        const readsBefore = fsMock.readFileSync.mock.calls.filter(
            c => c[0].includes('group-role-mappings.json')
        ).length;

        await enrichRoles(req, res, next);

        const readsAfter = fsMock.readFileSync.mock.calls.filter(
            c => c[0].includes('group-role-mappings.json')
        ).length;

        expect(next).toHaveBeenCalled();
        expect(readsAfter).toBe(readsBefore);
    });

    it('should return empty roles when groups claim missing and no direct roles', async () => {
        // Change mock data to disable fallback
        mockCurrentMappings.settings.fallbackToDirectRoles = false;

        jest.resetModules();
        process.env.NODE_ENV = 'development';
        const freshModule = require('../../../app/middleware/enrich-roles');
        freshModule.clearCache();
        // Pre-populate cache while in dev mode
        await freshModule.loadMappings();
        process.env.NODE_ENV = 'production-local';

        req.user._json.groups = [];
        req.user.roles = [];

        await freshModule(req, res, next);

        expect(next).toHaveBeenCalled();
        expect(req.user.roles).toEqual([]);
    });

    it('should skip enrichment in development mode', async () => {
        process.env.NODE_ENV = 'development';

        jest.resetModules();
        const devEnrich = require('../../../app/middleware/enrich-roles');

        req.user._json.groups = ['aaa-111'];
        req.user.roles = [];

        await devEnrich(req, res, next);

        expect(next).toHaveBeenCalled();
        expect(req.user.roles).toEqual([]);
    });

    it('should skip enrichment when no authenticated user', async () => {
        req.user = null;

        await enrichRoles(req, res, next);

        expect(next).toHaveBeenCalled();
    });

    it('should skip enrichment when settings.enabled is false', async () => {
        mockCurrentMappings.settings.enabled = false;

        jest.resetModules();
        process.env.NODE_ENV = 'development';
        const disabledEnrich = require('../../../app/middleware/enrich-roles');
        disabledEnrich.clearCache();
        // Pre-populate cache while in dev mode
        await disabledEnrich.loadMappings();
        process.env.NODE_ENV = 'production-local';

        req.user._json.groups = ['aaa-111'];
        req.user.roles = [];

        await disabledEnrich(req, res, next);

        expect(next).toHaveBeenCalled();
        expect(req.user.roles).toEqual([]);
    });
});

