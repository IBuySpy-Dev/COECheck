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
    // Try Cosmos first
    const pageKey = req.params.pageKey;
    const uiDef = await cosmosManager.getDocument(UI_COLLECTION, pageKey);
    if (uiDef) {
      return res.json(uiDef);
    }
    // Fallback to local file if not found in Cosmos
    const filePath = path.join(__dirname, `../public/app/${pageKey}/${pageKey}-ui.json`);
    if (fs.existsSync(filePath)) {
      const fileData = fs.readFileSync(filePath, 'utf8');
      return res.json(JSON.parse(fileData));
    }
    res.status(404).json({ error: 'UI definition not found.' });
  } catch (err) {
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
