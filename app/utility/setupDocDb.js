/**
 * Legacy bootstrap for document DB.
 *
 * This module is superseded by scripts/seed-database.js which provides the
 * consolidated seed logic for all assessment types. This wrapper delegates
 * to the consolidated module so that any remaining callers still work.
 */

const { runSeed, discoverAssessmentTypes } = require('../scripts/seed-database');
const { logger } = require('./logger');

async function bootstrapDocumentDB() {
  logger.info('bootstrapDocumentDB called — delegating to consolidated seed-database');
  try {
    const summary = await runSeed({});
    logger.info('bootstrapDocumentDB completed', { summary });
    return summary;
  } catch (error) {
    logger.error('bootstrapDocumentDB failed', { error: error.message });
    throw error;
  }
}

async function bootstrapCollection(_client, _config, collectionName, _jsonFilePath) {
  logger.warn('bootstrapCollection is deprecated — use runSeed() from scripts/seed-database.js', { collection: collectionName });
}

module.exports = {
  bootstrapDocumentDB,
  bootstrapCollection,
};

if (require.main === module) {
  bootstrapDocumentDB()
    .then(() => process.exit(0))
    .catch((error) => {
      logger.error('Bootstrap failed', { error: error.message });
      process.exit(1);
    });
}