const express = require('express');
const router = express.Router();
const path = require('path');
const fs = require('fs');
const authenticate = require('../middleware/authenticate');
const CosmosConnectionManager = require('../config/cosmos-connection-manager');
const assessmentConfig = require('../config/assessment-config');
const { logger, withReq } = require('../utility/logger');
const { resolvePathWithin, isSafeRouteKey } = require('../utility/safe-path');

const cosmosManager= new CosmosConnectionManager();

const UI_COLLECTION = 'ui_definitions';

// Helper function to load and extend UI components
function loadUIWithExtends(filePath) {
  try {
    const fileData = fs.readFileSync(filePath, 'utf8');
    const uiData = JSON.parse(fileData);
    
    // Check if this UI extends a common component
    if (uiData.extends) {
      // Handle both string and array formats for extends
      const extendsArray = Array.isArray(uiData.extends) ? uiData.extends : [uiData.extends];
      let mergedUI = { ...uiData };
      
      // Process each extends path
      for (const extendsItem of extendsArray) {
        const extendsPath = extendsItem.replace('/common/ui/', '../config/assessment-common/ui/');
        const commonPath = path.join(__dirname, extendsPath);
        
        if (fs.existsSync(commonPath)) {
          const commonData = fs.readFileSync(commonPath, 'utf8');
          const commonUI = JSON.parse(commonData);
          
          // Merge common UI with current UI (current UI overwrites common)
          mergedUI = { ...commonUI, ...mergedUI };
        } else {
          logger.warn('Common UI file not found', { path: commonPath });
        }
      }
      
      delete mergedUI.extends; // Remove the extends property from final output
      return mergedUI;
    }
    
    return uiData;
  } catch (error) {
    logger.error('Error loading UI file', { filePath, error: error.message, stack: error.stack });
    return null;
  }
}

// Dynamic UI file path resolution using assessment-config
function getUIPaths(pageKey) {
  // Use the centralized configuration to get dynamic paths
  return assessmentConfig.getDynamicUIPaths(pageKey);
}

// GET /api/ui/:pageKey - Anonymous access
router.get('/:pageKey', async (req, res) => {
  try {
    const pageKey = req.params.pageKey;
    if (!isSafeRouteKey(pageKey)) {
      return res.status(400).json({ error: 'Invalid page key' });
    }
    
    // Handle common UI file requests
    if (pageKey.endsWith('-common')) {
      const commonUIPath = path.resolve(__dirname, '../config/assessment-common/ui');
      const commonFilePath = resolvePathWithin(commonUIPath, `${pageKey}.json`);
      if (fs.existsSync(commonFilePath)) {
        const commonData = fs.readFileSync(commonFilePath, 'utf8');
        return res.json(JSON.parse(commonData));
      } else {
        return res.status(404).json({ error: `Common UI file not found: ${pageKey}` });
      }
    }

    // In development mode, try local files first using dynamic path resolution
    if (process.env.NODE_ENV === "development") {
      const possiblePaths = getUIPaths(pageKey);

      for (const filePath of possiblePaths) {
        if (fs.existsSync(filePath)) {
          logger.info('Loading UI from file', withReq(req, { filePath }));
          const uiData = loadUIWithExtends(filePath);
          if (uiData) return res.json(uiData);
        }
      }

      // If no local file found, return a comprehensive fallback
      logger.info('No UI file found, using fallback', withReq(req, { pageKey }));
      return res.json(assessmentConfig.getFallbackUIDefinition(pageKey));
    }

    // In production mode, try Cosmos first
    const uiDef = await cosmosManager.getDocument(UI_COLLECTION, pageKey);
    if (uiDef) {
      return res.json(uiDef);
    }

    // Fallback to local files using dynamic path resolution
    const possiblePaths = getUIPaths(pageKey);
    for (const filePath of possiblePaths) {
      if (fs.existsSync(filePath)) {
        logger.info('Loading UI from file', withReq(req, { filePath }));
        const uiData = loadUIWithExtends(filePath);
        if (uiData) return res.json(uiData);
      }
    }

    // Final fallback - return a common "no assessments found" response
    logger.info('No UI file found, using fallback', withReq(req, { pageKey }));
    return res.json(assessmentConfig.getFallbackUIDefinition(pageKey));

  } catch (err) {
    logger.error('Error loading UI definition', withReq(req, { pageKey: req.params.pageKey, error: err.message }));
    
    // In case of any error, try local file fallback using dynamic paths
    const pageKey = req.params.pageKey;
    try {
      const possiblePaths = getUIPaths(pageKey);
      for (const filePath of possiblePaths) {
        if (fs.existsSync(filePath)) {
          logger.info('Error fallback loading UI from file', withReq(req, { filePath }));
          const uiData = loadUIWithExtends(filePath);
          if (uiData) return res.json(uiData);
        }
      }
      
      // Final error fallback
      return res.json(assessmentConfig.getFallbackUIDefinition(pageKey));
    } catch (fallbackErr) {
      logger.error('Fallback to local files also failed', withReq(req, { error: fallbackErr.message }));
      // Return error fallback definition
      return res.status(500).json({
        pageKey: pageKey,
        title: 'Error Loading Page',
        description: 'Unable to load page configuration',
        error: err.message,
        loading: false
      });
    }
  }
});

// POST /api/ui/:pageKey - Secure
router.post('/:pageKey', authenticate, async (req, res) => {
  try {
    const pageKey = req.params.pageKey;
    if (!isSafeRouteKey(pageKey)) {
      return res.status(400).json({ error: 'Invalid page key' });
    }
    const uiDef = req.body;
    await cosmosManager.upsertDocument(UI_COLLECTION, pageKey, uiDef);
    res.json({ success: true });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// PUT /api/ui/:pageKey - Secure
router.put('/:pageKey', authenticate, async (req, res) => {
  try {
    const pageKey = req.params.pageKey;
    if (!isSafeRouteKey(pageKey)) {
      return res.status(400).json({ error: 'Invalid page key' });
    }
    const uiDef = req.body;
    await cosmosManager.upsertDocument(UI_COLLECTION, pageKey, uiDef);
    res.json({ success: true });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// DELETE /api/ui/:pageKey - Secure
router.delete('/:pageKey', authenticate, async (req, res) => {
  try {
    const pageKey = req.params.pageKey;
    if (!isSafeRouteKey(pageKey)) {
      return res.status(400).json({ error: 'Invalid page key' });
    }
    await cosmosManager.deleteDocument(UI_COLLECTION, pageKey);
    res.json({ success: true });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;
