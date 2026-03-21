const path = require('path');
const fs = require('fs');

const FLAGS_FILE = path.join(__dirname, '..', 'config', 'dev-fallback', 'coecheck', 'data', 'feature-flags.json');

const DEFAULT_FLAGS = {
  'view-modes': { enabled: true, status: 'ga' },
  'system-config': { enabled: true, status: 'ga' },
  'system-setup': { enabled: true, status: 'ga' },
  'assessment-editor': { enabled: true, status: 'ga' },
  'assessment-detail': { enabled: true, status: 'ga' },
  'type-editor': { enabled: true, status: 'preview' },
  'authoring-toolkit': { enabled: true, status: 'preview' },
  'user-management': { enabled: true, status: 'experimental' },
  'activity-log': { enabled: true, status: 'preview' },
  'excel-import': { enabled: false, status: 'hidden' },
  'ai-assistant': { enabled: false, status: 'hidden' },
};

function readFlags() {
  const isDevMode = (process.env.NODE_ENV || 'development') === 'development';

  if (isDevMode) {
    try {
      const data = JSON.parse(fs.readFileSync(FLAGS_FILE, 'utf8'));
      return data.flags || DEFAULT_FLAGS;
    } catch {
      return { ...DEFAULT_FLAGS };
    }
  }

  // In production, flags are loaded asynchronously — fallback to defaults
  // for synchronous middleware. The route handler can do async checks.
  return { ...DEFAULT_FLAGS };
}

/**
 * Middleware factory: returns 404 if the named flag is disabled.
 * @param {string} flagName - The flag identifier to check
 */
function requireFlag(flagName) {
  return async function requireFlagMiddleware(req, res, next) {
    try {
      let flags;
      const isDevMode = (process.env.NODE_ENV || 'development') === 'development';

      if (isDevMode) {
        flags = readFlags();
      } else {
        // Production: read from Cosmos DB
        const CosmosConnectionManager = require('../config/cosmos-connection-manager');
        const cosmosManager = new CosmosConnectionManager();
        await cosmosManager.getClient();

        try {
          const results = await cosmosManager.queryDocuments('SystemConfig', {
            query: 'SELECT * FROM c WHERE c.id = @id',
            parameters: [{ name: '@id', value: 'feature-flags' }],
          });
          flags = results[0]?.flags || DEFAULT_FLAGS;
        } catch {
          flags = { ...DEFAULT_FLAGS };
        }
      }

      const flag = flags[flagName];
      if (!flag || !flag.enabled) {
        return res.status(404).json({ error: 'Not found' });
      }

      next();
    } catch {
      next();
    }
  };
}

module.exports = requireFlag;
