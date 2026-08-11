'use strict';

/**
 * DocumentDB SDK compatibility facade over @azure/cosmos.
 *
 * Many routes still call the legacy documentdb API shape:
 *   client.queryDocuments(collLink, query).toArrayAsync()
 *   client.readDocumentAsync(docLink)
 *   client.createDocumentAsync(collLink, doc)
 *   client.upsertDocumentAsync(collLink, doc)
 *   client.createDocumentAsync / deleteDocumentAsync
 *
 * The modern Cosmos SDK uses database().container().items instead.
 * This facade keeps call sites working while auth stays RBAC/MI.
 */

const { logger } = require('../utility/logger');

function asQ(promise) {
    const p = Promise.resolve(promise);
    if (typeof p.fail !== 'function') {
        p.fail = function fail(handler) {
            return p.catch(handler);
        };
    }
    return p;
}

function parseCollLink(collLink) {
    if (!collLink || typeof collLink !== 'string') {
        throw new Error(`Invalid collection link: ${collLink}`);
    }
    const match = collLink.match(/^dbs\/([^/]+)\/colls\/([^/]+)$/);
    if (!match) {
        throw new Error(`Invalid collection link: ${collLink}`);
    }
    return { databaseId: decodeURIComponent(match[1]), containerId: decodeURIComponent(match[2]) };
}

function parseDocLink(docLink) {
    if (!docLink || typeof docLink !== 'string') {
        throw new Error(`Invalid document link: ${docLink}`);
    }
    const match = docLink.match(/^dbs\/([^/]+)\/colls\/([^/]+)\/docs\/(.+)$/);
    if (!match) {
        throw new Error(`Invalid document link: ${docLink}`);
    }
    return {
        databaseId: decodeURIComponent(match[1]),
        containerId: decodeURIComponent(match[2]),
        id: decodeURIComponent(match[3]),
    };
}

/**
 * @param {() => Promise<import('@azure/cosmos').CosmosClient>} getSdkClient
 */
function createLegacyDocDbClient(getSdkClient) {
    async function containerFromCollLink(collLink) {
        const { databaseId, containerId } = parseCollLink(collLink);
        const sdk = await getSdkClient();
        return sdk.database(databaseId).container(containerId);
    }

    async function containerFromDocLink(docLink) {
        const { databaseId, containerId, id } = parseDocLink(docLink);
        const sdk = await getSdkClient();
        return { container: sdk.database(databaseId).container(containerId), id };
    }

    function queryDocuments(collLink, querySpec) {
        const run = async () => {
            const container = await containerFromCollLink(collLink);
            const { resources } = await container.items.query(querySpec || { query: 'SELECT * FROM c' }).fetchAll();
            return { feed: resources || [] };
        };

        return {
            toArrayAsync: () => asQ(run()),
        };
    }

    function readDocumentAsync(docLink) {
        return asQ((async () => {
            const { container, id } = await containerFromDocLink(docLink);
            const { resource } = await container.item(id, id).read();
            return { resource };
        })());
    }

    function createDocumentAsync(collLink, document) {
        return asQ((async () => {
            const container = await containerFromCollLink(collLink);
            const { resource } = await container.items.create(document);
            return { resource };
        })());
    }

    function upsertDocumentAsync(collLink, document) {
        return asQ((async () => {
            const container = await containerFromCollLink(collLink);
            const { resource } = await container.items.upsert(document);
            return { resource };
        })());
    }

    function replaceDocumentAsync(docLink, document) {
        return asQ((async () => {
            const { container, id } = await containerFromDocLink(docLink);
            document.id = document.id || id;
            const { resource } = await container.item(id, id).replace(document);
            return { resource };
        })());
    }

    function deleteDocumentAsync(docLink) {
        return asQ((async () => {
            const { container, id } = await containerFromDocLink(docLink);
            await container.item(id, id).delete();
            return { resource: null };
        })());
    }

    return {
        queryDocuments,
        readDocumentAsync,
        createDocumentAsync,
        upsertDocumentAsync,
        replaceDocumentAsync,
        deleteDocumentAsync,
        // Expose underlying SDK access for gradual migration
        getSdkClient,
    };
}

/**
 * Empty legacy client used when Cosmos is unavailable (local/dev fallback).
 */
function createEmptyLegacyClient() {
    logger.warn('Using empty legacy DocDB client fallback');
    const emptyFeed = () => asQ({ feed: [] });
    return {
        queryDocuments: () => ({ toArrayAsync: emptyFeed }),
        readDocumentAsync: () => asQ(Promise.reject(Object.assign(new Error('Not found'), { code: 404 }))),
        createDocumentAsync: (_link, doc) => asQ({ resource: { ...doc, id: doc.id || 'local-id' } }),
        upsertDocumentAsync: (_link, doc) => asQ({ resource: { ...doc } }),
        replaceDocumentAsync: (_link, doc) => asQ({ resource: { ...doc } }),
        deleteDocumentAsync: () => asQ({ resource: null }),
        getSdkClient: async () => null,
    };
}

module.exports = {
    createLegacyDocDbClient,
    createEmptyLegacyClient,
    parseCollLink,
    parseDocLink,
    asQ,
};
