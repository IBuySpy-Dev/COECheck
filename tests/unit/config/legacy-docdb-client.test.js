/**
 * Unit tests for DocumentDB → Cosmos SDK compatibility facade (#655)
 */

const {
    createLegacyDocDbClient,
    parseCollLink,
    parseDocLink,
    asQ,
} = require('../../../app/config/legacy-docdb-client');

describe('legacy-docdb-client', () => {
    describe('parseCollLink', () => {
        it('given_valid_link_when_parse_then_returns_ids', () => {
            expect(parseCollLink('dbs/nextrung/colls/Assessments')).toEqual({
                databaseId: 'nextrung',
                containerId: 'Assessments',
            });
        });

        it('given_invalid_link_when_parse_then_throws', () => {
            expect(() => parseCollLink('bad')).toThrow(/Invalid collection link/);
        });
    });

    describe('parseDocLink', () => {
        it('given_valid_doc_link_when_parse_then_returns_ids', () => {
            expect(parseDocLink('dbs/nextrung/colls/Assessments/docs/abc-123')).toEqual({
                databaseId: 'nextrung',
                containerId: 'Assessments',
                id: 'abc-123',
            });
        });
    });

    describe('asQ', () => {
        it('given_promise_when_fail_then_handles_rejection', async () => {
            const err = new Error('boom');
            const q = asQ(Promise.reject(err));
            await new Promise((resolve) => {
                q.fail((e) => {
                    expect(e).toBe(err);
                    resolve();
                });
            });
        });
    });

    describe('createLegacyDocDbClient', () => {
        function mockSdk({ resources = [], resource = null, throwOnQuery = null } = {}) {
            const item = {
                read: jest.fn(async () => ({ resource })),
                replace: jest.fn(async () => ({ resource })),
                delete: jest.fn(async () => ({})),
            };
            const items = {
                query: jest.fn(() => ({
                    fetchAll: jest.fn(async () => {
                        if (throwOnQuery) throw throwOnQuery;
                        return { resources };
                    }),
                })),
                create: jest.fn(async (doc) => ({ resource: { ...doc, id: doc.id || 'new' } })),
                upsert: jest.fn(async (doc) => ({ resource: doc })),
            };
            const container = { items, item: jest.fn(() => item) };
            const database = { container: jest.fn(() => container) };
            const client = { database: jest.fn(() => database) };
            return { client, database, container, items, item };
        }

        it('given_query_when_toArrayAsync_then_returns_feed', async () => {
            const docs = [{ id: '1' }, { id: '2' }];
            const { client } = mockSdk({ resources: docs });
            const legacy = createLegacyDocDbClient(async () => client);

            const result = await legacy
                .queryDocuments('dbs/nextrung/colls/Assessments', { query: 'SELECT * FROM c' })
                .toArrayAsync();

            expect(result.feed).toEqual(docs);
        });

        it('given_create_when_createDocumentAsync_then_returns_resource', async () => {
            const { client } = mockSdk();
            const legacy = createLegacyDocDbClient(async () => client);
            const result = await legacy.createDocumentAsync('dbs/nextrung/colls/Activity', { action: 'LOGIN' });
            expect(result.resource.action).toBe('LOGIN');
        });

        it('given_read_when_readDocumentAsync_then_returns_resource', async () => {
            const { client } = mockSdk({ resource: { id: 'a1', title: 'T' } });
            const legacy = createLegacyDocDbClient(async () => client);
            const result = await legacy.readDocumentAsync('dbs/nextrung/colls/Assessments/docs/a1');
            expect(result.resource.title).toBe('T');
        });
    });
});
