const express = require('express');
const router = express.Router();
const path = require('path');
const fs = require('fs');
const authenticate = require('../middleware/authenticate');
const CosmosConnectionManager = require('../config/cosmos-connection-manager');

const cosmosManager = new CosmosConnectionManager();

const UI_COLLECTION = 'ui_definitions';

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

// Dynamic UI file path resolution  
function getUIPaths(pageKey) {
  const basePaths = [
    // Assessment-specific UI files
    path.join(__dirname, '../config/assessments/coecheck/ui'),
    path.join(__dirname, '../config/assessments/ghskills/ui'),
    // Legacy public app directory
    path.join(__dirname, `../public/app/${pageKey}`),
    // Future assessment types can be added here
  ];
  
  return basePaths.map(basePath => {
    // Handle both direct filename and subfolder patterns
    if (basePath.includes(`/${pageKey}`)) {
      // Legacy pattern: /public/app/pageKey/pageKey-ui.json
      return path.join(basePath, `${pageKey}-ui.json`);
    } else {
      // New pattern: /config/assessments/type/ui/pageKey-ui.json
      return path.join(basePath, `${pageKey}-ui.json`);
    }
  });
}

// GET /api/ui/:pageKey - Anonymous access
router.get('/:pageKey', async (req, res) => {
  try {
    const pageKey = req.params.pageKey;
    
    // In development mode, try local files first using dynamic path resolution
    if (process.env.NODE_ENV === 'development') {
      const possiblePaths = getUIPaths(pageKey);
      
      for (const filePath of possiblePaths) {
        if (fs.existsSync(filePath)) {
          console.log(`📄 Loading UI from: ${filePath}`);
          const uiData = loadUIWithExtends(filePath);
          if (uiData) return res.json(uiData);
        }
      }
      
      // If no local file found, return a basic fallback
      console.log(`⚠️ No UI file found for ${pageKey}, using fallback`);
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
    const configFilePath = path.join(__dirname, `../config/assessments/coecheck/ui/${pageKey}-ui.json`);
    if (fs.existsSync(configFilePath)) {
      const uiData = loadUIWithExtends(configFilePath);
      if (uiData) return res.json(uiData);
    }
    
    // Try GitHub Skills assessment
    const ghSkillsPath = path.join(__dirname, `../config/assessments/ghskills/ui/${pageKey}-ui.json`);
    if (fs.existsSync(ghSkillsPath)) {
      const uiData = loadUIWithExtends(ghSkillsPath);
      if (uiData) return res.json(uiData);
    }

    const filePath = path.join(__dirname, `../public/app/${pageKey}/${pageKey}-ui.json`);
    if (fs.existsSync(filePath)) {
      const uiData = loadUIWithExtends(filePath);
      if (uiData) return res.json(uiData);
    }
    
    res.status(404).json({ error: 'UI definition not found.' });
  } catch (err) {
    console.error(`Error loading UI definition for ${req.params.pageKey}:`, err.message);
    
    // In case of any error, try fallback to local files
    const pageKey = req.params.pageKey;
    try {
      const configFilePath = path.join(__dirname, `../config/assessments/coecheck/ui/${pageKey}-ui.json`);
      if (fs.existsSync(configFilePath)) {
        const uiData = loadUIWithExtends(configFilePath);
        if (uiData) return res.json(uiData);
      }
      
      const ghSkillsPath = path.join(__dirname, `../config/assessments/ghskills/ui/${pageKey}-ui.json`);
      if (fs.existsSync(ghSkillsPath)) {
        const uiData = loadUIWithExtends(ghSkillsPath);
        if (uiData) return res.json(uiData);
      }
      
      const filePath = path.join(__dirname, `../public/app/${pageKey}/${pageKey}-ui.json`);
      if (fs.existsSync(filePath)) {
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
