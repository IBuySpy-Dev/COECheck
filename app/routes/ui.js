const express = require('express');
const router = express.Router();
const path = require('path');
const fs = require('fs');
const authenticate = require('../middleware/authenticate');
const CosmosConnectionManager = require('../config/cosmos-connection-manager');

const cosmosManager = new CosmosConnectionManager();

const UI_COLLECTION = 'ui_definitions';

// GET /api/ui/:pageKey - Anonymous access
router.get('/:pageKey', async (req, res) => {
  try {
    const pageKey = req.params.pageKey;
    
    // In development mode, try local files first
    if (process.env.NODE_ENV === 'development') {
      // Try config documents first
      const configFilePath = path.join(__dirname, `../config/documents/coecheck/ui/${pageKey}-ui.json`);
      if (fs.existsSync(configFilePath)) {
        const fileData = fs.readFileSync(configFilePath, 'utf8');
        return res.json(JSON.parse(fileData));
      }
      
      // Then try the public app directory
      const filePath = path.join(__dirname, `../public/app/${pageKey}/${pageKey}-ui.json`);
      if (fs.existsSync(filePath)) {
        const fileData = fs.readFileSync(filePath, 'utf8');
        return res.json(JSON.parse(fileData));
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
    
    // Fallback to local file if not found in Cosmos
    const configFilePath = path.join(__dirname, `../config/documents/coecheck/ui/${pageKey}-ui.json`);
    if (fs.existsSync(configFilePath)) {
      const fileData = fs.readFileSync(configFilePath, 'utf8');
      return res.json(JSON.parse(fileData));
    }
    
    const filePath = path.join(__dirname, `../public/app/${pageKey}/${pageKey}-ui.json`);
    if (fs.existsSync(filePath)) {
      const fileData = fs.readFileSync(filePath, 'utf8');
      return res.json(JSON.parse(fileData));
    }
    
    res.status(404).json({ error: 'UI definition not found.' });
  } catch (err) {
    console.error(`Error loading UI definition for ${req.params.pageKey}:`, err.message);
    
    // In case of any error, try fallback to local files
    const pageKey = req.params.pageKey;
    try {
      const configFilePath = path.join(__dirname, `../config/documents/coecheck/ui/${pageKey}-ui.json`);
      if (fs.existsSync(configFilePath)) {
        const fileData = fs.readFileSync(configFilePath, 'utf8');
        return res.json(JSON.parse(fileData));
      }
      
      const filePath = path.join(__dirname, `../public/app/${pageKey}/${pageKey}-ui.json`);
      if (fs.existsSync(filePath)) {
        const fileData = fs.readFileSync(filePath, 'utf8');
        return res.json(JSON.parse(fileData));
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
