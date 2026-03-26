const path = require('path');
const fs = require('fs');
const { logger } = require('./logger');

const CONFIG_FILE = path.join(__dirname, '..', 'config', 'dev-fallback', 'coecheck', 'data', 'system-config.json');

const DEFAULT_CONFIG = {
  display: { appName: 'NextRung', tagline: 'Maturity Assessment Platform', logoUrl: '', primaryColor: '#1976d2', defaultViewMode: 'card' },
  features: { enableAIAssistant: false, enableGroupAssessments: false, enableExport: true, enablePrintPreview: true, maxAssessmentsPerUser: 0 },
  assessment: { defaultLevelDisplay: 'descriptive', showScoreNumbers: true, allowSelfAssessment: true, requireApproval: false, allowEditCompleted: false },
};

async function getSystemConfig() {
  try {
    if (process.env.NODE_ENV === 'development' || !process.env.NODE_ENV) {
      return JSON.parse(fs.readFileSync(CONFIG_FILE, 'utf8'));
    }

    const CosmosConnectionManager = require('../config/cosmos-connection-manager');
    const cosmosManager = new CosmosConnectionManager();
    await cosmosManager.getClient();
    const results = await cosmosManager.queryDocuments('SystemConfig', {
      query: 'SELECT * FROM c WHERE c.id = @id',
      parameters: [{ name: '@id', value: 'system-config' }],
    });
    return results[0]?.config || DEFAULT_CONFIG;
  } catch (err) {
    logger.warn('Failed to read system config, using defaults', { error: err.message });
    return DEFAULT_CONFIG;
  }
}

/**
 * Check if a completed/submitted assessment is locked for editing.
 * Returns null if editable, or an error message string if locked.
 *
 * @param {object} doc - The assessment document
 * @param {object} [assessmentTypeConfig] - The assessment type config (with optional allowEditAfterCompletion)
 *
 * Priority:
 *   1. Not completed/submitted → editable
 *   2. Per-assessment admin unlock (`unlockedForEdit`) → editable
 *   3. Per-type `allowEditAfterCompletion` if set (true/false) → use that
 *   4. System config `allowEditCompleted` = true → editable
 *   5. Otherwise → locked
 */
async function checkEditLock(doc, assessmentTypeConfig) {
  if (doc.status !== 'completed' && doc.status !== 'submitted') {
    return null;
  }

  // Admin-unlocked individual assessment
  if (doc.unlockedForEdit === true) {
    return null;
  }

  // Per-type override takes precedence over system config when explicitly set
  const typeOverride = assessmentTypeConfig?.allowEditAfterCompletion;
  if (typeOverride === true) {
    logger.debug('Edit allowed by per-type allowEditAfterCompletion override');
    return null;
  }
  if (typeOverride === false) {
    return 'Completed assessments cannot be edited. An admin must unlock this assessment first.';
  }

  // Fall back to system config
  const config = await getSystemConfig();
  if (config?.assessment?.allowEditCompleted === true) {
    return null;
  }

  return 'Completed assessments cannot be edited. An admin must unlock this assessment first.';
}

module.exports = { getSystemConfig, checkEditLock, DEFAULT_CONFIG };
