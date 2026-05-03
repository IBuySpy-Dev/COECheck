/**
 * Centralized query library for assessment-related database operations
 * This module provides standardized queries for assessment instances and types
 * to improve maintainability and debugging capabilities.
 */

/**
 * Queries for assessment instances collection
 */
const AssessmentInstanceQueries = {
    /**
     * Get all non-deleted assessment instances for a user
     * @param {string} userId - User identifier (email/UPN)
     * @returns {Object} Query object with SQL and parameters
     */
    getByUserId: function(userId) {
        return {
            query: 'SELECT * FROM c WHERE c.userId = @userId AND (c.deleted != true OR IS_NULL(c.deleted))',
            parameters: [
                { name: '@userId', value: userId }
            ]
        };
    },

    /**
     * Get assessment instance by ID
     * @param {string} instanceId - Assessment instance ID
     * @returns {Object} Query object with SQL and parameters
     */
    getById: function(instanceId) {
        return {
            query: 'SELECT * FROM c WHERE c.id = @instanceId',
            parameters: [
                { name: '@instanceId', value: instanceId }
            ]
        };
    },

    /**
     * Get assessment instances by type for a user
     * @param {string} userId - User identifier (email/UPN)
     * @param {string} assessmentTypeKey - Assessment type key
     * @returns {Object} Query object with SQL and parameters
     */
    getByUserIdAndType: function(userId, assessmentTypeKey) {
        return {
            query: 'SELECT * FROM c WHERE c.userId = @userId AND c.assessmentTypeKey = @typeKey AND (c.deleted != true OR IS_NULL(c.deleted))',
            parameters: [
                { name: '@userId', value: userId },
                { name: '@typeKey', value: assessmentTypeKey }
            ]
        };
    },

    /**
     * Search assessment instances with optional filters
     * @param {Object} filters - Filter criteria
     * @param {string} filters.userId - User ID filter (optional)
     * @param {string} filters.assessmentTypeKey - Assessment type filter (optional)
     * @param {boolean} filters.includeDeleted - Include deleted instances (default: false)
     * @returns {Object} Query object with SQL and parameters
     */
    search: function(filters = {}) {
        let whereClauses = [];
        let parameters = [];

        if (filters.userId) {
            whereClauses.push('c.userId = @userId');
            parameters.push({ name: '@userId', value: filters.userId });
        }

        if (filters.assessmentTypeKey) {
            whereClauses.push('c.assessmentTypeKey = @typeKey');
            parameters.push({ name: '@typeKey', value: filters.assessmentTypeKey });
        }

        if (!filters.includeDeleted) {
            whereClauses.push('(c.deleted != true OR IS_NULL(c.deleted))');
        }

        const whereClause = whereClauses.length > 0 ? 'WHERE ' + whereClauses.join(' AND ') : '';
        
        return {
            query: `SELECT * FROM c ${whereClause}`,
            parameters: parameters
        };
    }
};

/**
 * Queries for assessment types collection
 */
const AssessmentTypeQueries = {
    /**
     * Get assessment type by key and version
     * @param {string} typeKey - Assessment type key
     * @param {string} version - Specific version (optional, gets latest if not provided)
     * @returns {Object} Query object with SQL and parameters
     */
    getByKeyAndVersion: function(typeKey, version = null) {
        if (version) {
            return {
                query: 'SELECT * FROM c WHERE c.typeKey = @typeKey AND c.version = @version',
                parameters: [
                    { name: '@typeKey', value: typeKey },
                    { name: '@version', value: version }
                ]
            };
        } else {
            return {
                query: 'SELECT * FROM c WHERE c.typeKey = @typeKey AND c.isLatestVersion = true',
                parameters: [
                    { name: '@typeKey', value: typeKey }
                ]
            };
        }
    },

    /**
     * Get all assessment types
     * @param {boolean} latestOnly - Return only latest versions (default: true)
     * @returns {Object} Query object with SQL and parameters
     */
    getAll: function(latestOnly = true) {
        if (latestOnly) {
            return {
                query: 'SELECT * FROM c WHERE c.isLatestVersion = true',
                parameters: []
            };
        } else {
            return {
                query: 'SELECT * FROM c',
                parameters: []
            };
        }
    },

    /**
     * Get assessment type by key (latest version)
     * @param {string} typeKey - Assessment type key
     * @returns {Object} Query object with SQL and parameters
     */
    getLatestByKey: function(typeKey) {
        return {
            query: 'SELECT * FROM c WHERE c.typeKey = @typeKey AND c.isLatestVersion = true',
            parameters: [
                { name: '@typeKey', value: typeKey }
            ]
        };
    }
};

/**
 * Common query utilities
 */
const QueryUtils = {
    /**
     * Add ordering to a query
     * @param {Object} queryObj - Existing query object
     * @param {string} orderBy - Field to order by
     * @param {string} direction - ASC or DESC (default: ASC)
     * @returns {Object} Modified query object
     */
    addOrderBy: function(queryObj, orderBy, direction = 'ASC') {
        return {
            ...queryObj,
            query: `${queryObj.query} ORDER BY c.${orderBy} ${direction}`
        };
    },

    /**
     * Add TOP clause to limit results
     * @param {Object} queryObj - Existing query object
     * @param {number} count - Maximum number of results
     * @returns {Object} Modified query object
     */
    addTop: function(queryObj, count) {
        return {
            ...queryObj,
            query: queryObj.query.replace('SELECT', `SELECT TOP ${count}`)
        };
    }
};

module.exports = {
    AssessmentInstanceQueries,
    AssessmentTypeQueries,
    QueryUtils
};
