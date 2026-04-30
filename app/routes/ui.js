const express = require('express');
const router = express.Router();
const path = require('path');
const fs = require('fs');
const authenticate = require('../middleware/authenticate');
const CosmosConnectionManager = require('../config/cosmos-connection-manager');
const { safePath } = require('../utility/safe-path');

const cosmosManager = new CosmosConnectionManager();

const UI_COLLECTION = 'ui_definitions';

// Base directories for path validation
const configBaseDir = path.resolve(__dirname, '../config/assessments');
const publicBaseDir = path.resolve(__dirname, '../public/app');

// Validate a pageKey: must be alphanumeric/hyphens only, no traversal
function validatePageKey(pageKey) {
  if (!pageKey || typeof pageKey !== 'string') return false;
  // Allow only lowercase letters, digits, and hyphens
  return /^[a-z0-9][a-z0-9-]*$/.test(pageKey);
}

// Helper function to load and extend UI components
function loadUIWithExtends(filePath) {
  try {
    const fileData = fs.readFileSync(filePath, 'utf8');
    const uiData = JSON.parse(fileData);
    
    // Check if this UI extends a common component
    if (uiData.extends) {
      const extendsPath = uiData.extends.replace('/common/ui/', '../config/assessments/common/ui/');
      const commonPath = path.join(__dirname, extendsPath);
      
      if (fs.existsSync(commonPath)) {
        const commonData = fs.readFileSync(commonPath, 'utf8');
        const commonUI = JSON.parse(commonData);
        
        // Merge common UI with specific UI (specific overwrites common)
        const mergedUI = { ...commonUI, ...uiData };
        delete mergedUI.extends; // Remove the extends property from final output
        return mergedUI;
      } else {
        console.warn(`Common UI file not found: ${commonPath}`);
        // Remove extends property and return as-is if common file not found
        delete uiData.extends;
        return uiData;
      }
    }
    
    return uiData;
  } catch (error) {
    console.error(`Error loading UI from ${filePath}:`, error);
    return null;
  }
}

// GET /api/ui/:pageKey - Anonymous access
router.get('/:pageKey', async (req, res) => {
  try {
    const pageKey = req.params.pageKey;

    // Validate pageKey to prevent path traversal
    if (!validatePageKey(pageKey)) {
      return res.status(400).json({ error: 'Invalid page key' });
    }
    
    // In development mode, try local files first
    if (process.env.NODE_ENV === 'development') {
      // Try config documents first (COECheck)
      const configFilePath = safePath(configBaseDir, 'coecheck', 'ui', `${pageKey}-ui.json`);
      if (configFilePath && fs.existsSync(configFilePath)) {
        const uiData = loadUIWithExtends(configFilePath);
        if (uiData) return res.json(uiData);
      }
      
      // Try GitHub Skills assessment
      const ghSkillsPath = safePath(configBaseDir, 'ghskills', 'ui', `${pageKey}-ui.json`);
      if (ghSkillsPath && fs.existsSync(ghSkillsPath)) {
        const uiData = loadUIWithExtends(ghSkillsPath);
        if (uiData) return res.json(uiData);
      }
      
      // Then try the public app directory (legacy)
      const filePath = safePath(publicBaseDir, pageKey, `${pageKey}-ui.json`);
      if (filePath && fs.existsSync(filePath)) {
        const uiData = loadUIWithExtends(filePath);
        if (uiData) return res.json(uiData);
      }
      
      // If no local file found, return a basic fallback
      return res.json({
        pageKey: pageKey,
        title: `${pageKey.charAt(0).toUpperCase() + pageKey.slice(1)} Page`,
        description: `Development fallback for ${pageKey} page`,
        loading: false
      });
    }
    
    // In production mode, try Cosmos first
    const uiDef = await cosmosManager.getDocument(UI_COLLECTION, pageKey);
    if (uiDef) {
      return res.json(uiDef);
    }
    
    // Fallback to local files if not found in Cosmos
    const configFilePath = safePath(configBaseDir, 'coecheck', 'ui', `${pageKey}-ui.json`);
    if (configFilePath && fs.existsSync(configFilePath)) {
      const uiData = loadUIWithExtends(configFilePath);
      if (uiData) return res.json(uiData);
    }
    
    // Try GitHub Skills assessment
    const ghSkillsPath = safePath(configBaseDir, 'ghskills', 'ui', `${pageKey}-ui.json`);
    if (ghSkillsPath && fs.existsSync(ghSkillsPath)) {
      const uiData = loadUIWithExtends(ghSkillsPath);
      if (uiData) return res.json(uiData);
    }

    const filePath = safePath(publicBaseDir, pageKey, `${pageKey}-ui.json`);
    if (filePath && fs.existsSync(filePath)) {
      const uiData = loadUIWithExtends(filePath);
      if (uiData) return res.json(uiData);
    }
    
    res.status(404).json({ error: 'UI definition not found.' });
  } catch (err) {
    console.error(`Error loading UI definition for ${req.params.pageKey}:`, err.message);
    
    // In case of any error, try fallback to local files
    const pageKey = req.params.pageKey;
    if (!validatePageKey(pageKey)) {
      return res.status(400).json({ error: 'Invalid page key' });
    }
    try {
      const configFilePath = safePath(configBaseDir, 'coecheck', 'ui', `${pageKey}-ui.json`);
      if (configFilePath && fs.existsSync(configFilePath)) {
        const uiData = loadUIWithExtends(configFilePath);
        if (uiData) return res.json(uiData);
      }
      
      const ghSkillsPath = safePath(configBaseDir, 'ghskills', 'ui', `${pageKey}-ui.json`);
      if (ghSkillsPath && fs.existsSync(ghSkillsPath)) {
        const uiData = loadUIWithExtends(ghSkillsPath);
        if (uiData) return res.json(uiData);
      }
      
      const filePath = safePath(publicBaseDir, pageKey, `${pageKey}-ui.json`);
      if (filePath && fs.existsSync(filePath)) {
        const uiData = loadUIWithExtends(filePath);
        if (uiData) return res.json(uiData);
      }
    } catch (fallbackErr) {
      console.error('Fallback to local files also failed:', fallbackErr.message);
    }
    
    res.status(500).json({ error: err.message });
  }
});

// POST /api/ui/:pageKey - Secure
router.post('/:pageKey', authenticate, async (req, res) => {
  try {
    const pageKey = req.params.pageKey;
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
    await cosmosManager.deleteDocument(UI_COLLECTION, pageKey);
    res.json({ success: true });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;
