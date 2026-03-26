const express = require('express');
const router = express.Router();
const path = require('path');
const fs = require('fs');
const { v4: uuidv4 } = require('uuid');
const { logger, withReq } = require('../utility/logger');

// Dev mode file path
const DEV_DATA_PATH = path.join(__dirname, '../config/dev-fallback/coecheck/data/assessment-types.json');

// ── Middleware: require author or admin role ────────────────────────────────

function requireAuthorOrAdmin(req, res, next) {
  if (process.env.NODE_ENV === 'development') return next();
  const roles = req.user?.roles || [];
  if (!roles.includes('Platform.Admin') && !roles.includes('Assessment.Admin') && !roles.includes('Assessment.Author')) {
    return res.status(403).json({ error: 'Author or Admin role required' });
  }
  next();
}

router.use(requireAuthorOrAdmin);

// ── Helpers ────────────────────────────────────────────────────────────────

function readTypesFromFile() {
  try {
    if (fs.existsSync(DEV_DATA_PATH)) {
      return JSON.parse(fs.readFileSync(DEV_DATA_PATH, 'utf8'));
    }
  } catch (err) {
    logger.error('Error reading assessment types file', { error: err.message, stack: err.stack });
  }
  return [];
}

function writeTypesToFile(types) {
  fs.writeFileSync(DEV_DATA_PATH, JSON.stringify(types, null, 2), 'utf8');
}

function findTypeById(types, id) {
  return types.find(t => t.id === id);
}

function makeDefaultSchema() {
  return {
    version: 1,
    scoring: {
      scale: { min: 100, max: 400, divideBy: 1 },
      labels: {
        '100': 'Ad Hoc (L100)',
        '200': 'Establishing (L200)',
        '300': 'Optimizing (L300)',
        '400': 'Leading (L400)',
      },
    },
    values: {},
  };
}

function makeDefaultLevel(value) {
  return {
    value,
    description: '',
    suggestedActions: [],
    resources: [],
  };
}

// ── V1 → V2 on-the-fly migration ────────────────────────────────────────────

const V1_LEVEL_MAP = { 1: 100, 2: 200, 3: 300, 4: 400 };

/**
 * Detect V1 nested schema format:
 * values[sectionKey][questionKey] = [ { value, title, suggested, resources }, ... ]
 */
function isV1NestedSchema(schema) {
  if (!schema || !schema.values) return false;
  for (const key of Object.keys(schema.values)) {
    const val = schema.values[key];
    if (typeof val !== 'object' || val === null || Array.isArray(val)) continue;
    if ('level_100' in val || 'name' in val) continue;
    for (const subKey of Object.keys(val)) {
      if (Array.isArray(val[subKey]) && val[subKey].length > 0 && typeof val[subKey][0].value === 'number') {
        return true;
      }
    }
  }
  return false;
}

/**
 * Migrate a V1 nested schema to V2 flat format on the fly.
 * Returns { schema, questionKeysBySection }.
 */
function migrateSchemaV1ToV2(schema) {
  const oldValues = schema.values || {};
  const newValues = {};
  const questionKeysBySection = {};
  const needsScaleRemap = schema.scoring?.scale?.min === 1 && schema.scoring?.scale?.max === 4;

  for (const sectionKey of Object.keys(oldValues)) {
    const sectionData = oldValues[sectionKey];
    if (typeof sectionData !== 'object' || sectionData === null || Array.isArray(sectionData)) continue;

    const flatSectionKey = sectionKey.replace(/ /g, '_');
    const sectionQuestionKeys = [];

    for (const questionKey of Object.keys(sectionData)) {
      const levels = sectionData[questionKey];
      if (!Array.isArray(levels)) continue;

      const flatId = `${flatSectionKey}_${questionKey}`;
      sectionQuestionKeys.push(flatId);

      const question = {
        name: questionKey.replace(/_/g, ' ').replace(/\b\w/g, c => c.toUpperCase()),
        description: '',
        helpText: '',
        required: true,
      };

      for (const levelObj of levels) {
        const newVal = needsScaleRemap ? (V1_LEVEL_MAP[levelObj.value] || levelObj.value * 100) : levelObj.value;
        question[`level_${newVal}`] = {
          value: newVal,
          description: levelObj.title || '',
          suggestedActions: (levelObj.suggested || []).map(s => s.title || s),
          resources: (levelObj.resources || []).map(r => ({ title: r.title || '', url: r.url || '' })),
        };
      }
      newValues[flatId] = question;
    }
    questionKeysBySection[sectionKey] = sectionQuestionKeys;
  }

  const oldLabels = schema.scoring?.labels || {};
  const newLabels = {};
  if (needsScaleRemap) {
    for (const [k, v] of Object.entries(oldLabels)) {
      newLabels[String(V1_LEVEL_MAP[parseInt(k)] || parseInt(k) * 100)] = v;
    }
  } else {
    Object.assign(newLabels, oldLabels);
  }

  return {
    schema: {
      version: 2,
      scoring: {
        type: 'rubric',
        scale: { min: needsScaleRemap ? 100 : (schema.scoring?.scale?.min || 100), max: needsScaleRemap ? 400 : (schema.scoring?.scale?.max || 400), divideBy: 1 },
        labels: newLabels,
      },
      values: newValues,
    },
    questionKeysBySection,
  };
}

/**
 * Ensure sections have questionKeys populated from the schema.
 */
function ensureSectionQuestionKeys(type) {
  if (!type.sections || !type.schema?.values) return;
  for (const section of type.sections) {
    if (section.questionKeys && section.questionKeys.length > 0) continue;
    const prefix = section.key.replace(/ /g, '_') + '_';
    const matching = Object.keys(type.schema.values).filter(k => k.startsWith(prefix));
    if (matching.length > 0) {
      section.questionKeys = matching;
    }
  }
}

function makeDefaultQuestion(name) {
  return {
    name: name || 'New Question',
    description: '',
    level_100: makeDefaultLevel(100),
    level_200: makeDefaultLevel(200),
    level_300: makeDefaultLevel(300),
    level_400: makeDefaultLevel(400),
  };
}

/** Creates a version snapshot from the current state of an assessment type */
function createVersionSnapshot(type, changeNotes, publishedBy) {
  return {
    version: type.version || 1,
    publishedAt: new Date().toISOString(),
    publishedBy: publishedBy || 'unknown',
    changeNotes: changeNotes || '',
    snapshot: {
      title: type.title,
      description: type.description,
      icon: type.icon || '',
      sections: JSON.parse(JSON.stringify(type.sections || [])),
      schema: JSON.parse(JSON.stringify(type.schema || makeDefaultSchema())),
    },
  };
}

// ── Cosmos helpers (production) ────────────────────────────────────────────

let cosmosManager = null;
const COLLECTION = 'AssessmentTypes';

async function getCosmosManager() {
  if (!cosmosManager) {
    const CosmosConnectionManager = require('../config/cosmos-connection-manager');
    cosmosManager = new CosmosConnectionManager();
  }
  return cosmosManager;
}

// ── POST / — Create new assessment type ────────────────────────────────────

router.post('/', async (req, res) => {
  try {
    const { title, description, icon, sections, schema, allowEditAfterCompletion } = req.body;
    if (!title || !String(title).trim()) return res.status(400).json({ error: 'Title is required' });

    // Validate allowEditAfterCompletion if provided
    if (allowEditAfterCompletion !== undefined && allowEditAfterCompletion !== null && typeof allowEditAfterCompletion !== 'boolean') {
      return res.status(400).json({ error: 'allowEditAfterCompletion must be true, false, or null' });
    }

    const id = req.body.id || title.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
    if (!id || !/^[a-z0-9][a-z0-9-]*[a-z0-9]$|^[a-z0-9]$/.test(id)) {
      return res.status(400).json({ error: 'Key must be URL-safe (lowercase alphanumeric and hyphens, cannot start/end with hyphen)' });
    }
    const now = new Date().toISOString();

    const newType = {
      id,
      title,
      description: description || '',
      icon: icon || '',
      isDefault: false,
      isActive: false,
      status: 'draft',
      version: 1,
      publishedVersion: 0,
      versionHistory: [],
      created: now,
      lastModified: now,
      creator: req.user?.displayName || 'dev-user',
      sections: sections || [],
      schema: schema || makeDefaultSchema(),
      allowEditAfterCompletion: allowEditAfterCompletion ?? null,
    };

    if (process.env.NODE_ENV === 'development') {
      const types = readTypesFromFile();
      if (findTypeById(types, id)) {
        return res.status(409).json({ error: `Assessment type '${id}' already exists` });
      }
      types.push(newType);
      writeTypesToFile(types);
      logger.info('Assessment type created', withReq(req, { id, title }));
      return res.status(201).json(newType);
    }

    // Production: Cosmos DB
    const mgr = await getCosmosManager();
    await mgr.getClient();
    await mgr.createDocument(COLLECTION, newType);
    logger.info('Assessment type created', withReq(req, { id, title }));
    return res.status(201).json(newType);
  } catch (err) {
    logger.error('Error creating assessment type', withReq(req, { error: err.message, stack: err.stack }));
    return res.status(500).json({ error: 'Failed to create assessment type', details: err.message });
  }
});

// ── PUT /:id — Update assessment type ──────────────────────────────────────

router.put('/:id', async (req, res) => {
  try {
    const { id } = req.params;
    const updates = req.body;

    if (updates.title !== undefined && !String(updates.title).trim()) {
      return res.status(400).json({ error: 'Title cannot be empty' });
    }

    // Validate allowEditAfterCompletion if provided
    if (updates.allowEditAfterCompletion !== undefined && updates.allowEditAfterCompletion !== null && typeof updates.allowEditAfterCompletion !== 'boolean') {
      return res.status(400).json({ error: 'allowEditAfterCompletion must be true, false, or null' });
    }

    if (process.env.NODE_ENV === 'development') {
      const types = readTypesFromFile();
      const idx = types.findIndex(t => t.id === id);
      if (idx === -1) return res.status(404).json({ error: 'Assessment type not found' });

      const existing = types[idx];
      const currentVersion = existing.version || 1;
      types[idx] = {
        ...existing,
        ...updates,
        id: existing.id,
        version: currentVersion + 1,
        publishedVersion: existing.publishedVersion || 0,
        versionHistory: existing.versionHistory || [],
        status: 'draft',
        lastModified: new Date().toISOString(),
      };
      writeTypesToFile(types);
      logger.info('Assessment type updated', withReq(req, { id }));
      return res.json(types[idx]);
    }

    const mgr = await getCosmosManager();
    await mgr.getClient();
    const existing = await mgr.readDocument(COLLECTION, id, id);
    if (!existing) return res.status(404).json({ error: 'Assessment type not found' });

    const currentVersion = existing.version || 1;
    const updated = {
      ...existing,
      ...updates,
      id: existing.id,
      version: currentVersion + 1,
      publishedVersion: existing.publishedVersion || 0,
      versionHistory: existing.versionHistory || [],
      status: 'draft',
      lastModified: new Date().toISOString(),
    };
    await mgr.replaceDocument(COLLECTION, id, updated, id);
    logger.info('Assessment type updated', withReq(req, { id }));
    return res.json(updated);
  } catch (err) {
    logger.error('Error updating assessment type', withReq(req, { error: err.message, stack: err.stack }));
    return res.status(500).json({ error: 'Failed to update assessment type', details: err.message });
  }
});

// ── DELETE /:id — Soft delete ──────────────────────────────────────────────

router.delete('/:id', async (req, res) => {
  try {
    const { id } = req.params;

    if (process.env.NODE_ENV === 'development') {
      const types = readTypesFromFile();
      const idx = types.findIndex(t => t.id === id);
      if (idx === -1) return res.status(404).json({ error: 'Assessment type not found' });

      types[idx].deleted = true;
      types[idx].isActive = false;
      types[idx].lastModified = new Date().toISOString();
      writeTypesToFile(types);
      logger.info('Assessment type deleted', withReq(req, { id }));
      return res.json({ message: `Assessment type '${id}' deleted` });
    }

    const mgr = await getCosmosManager();
    await mgr.getClient();
    const existing = await mgr.readDocument(COLLECTION, id, id);
    if (!existing) return res.status(404).json({ error: 'Assessment type not found' });

    existing.deleted = true;
    existing.isActive = false;
    existing.lastModified = new Date().toISOString();
    await mgr.replaceDocument(COLLECTION, id, existing, id);
    logger.info('Assessment type deleted', withReq(req, { id }));
    return res.json({ message: `Assessment type '${id}' deleted` });
  } catch (err) {
    logger.error('Error deleting assessment type', withReq(req, { error: err.message, stack: err.stack }));
    return res.status(500).json({ error: 'Failed to delete assessment type', details: err.message });
  }
});

/** Validates that a type has at least 1 section with at least 1 question */
function validatePublishable(type) {
  const sections = type.sections || [];
  if (sections.length === 0) {
    return 'Cannot publish: assessment type must have at least 1 section';
  }
  const hasQuestion = sections.some(s => {
    const qKeys = s.questionKeys || [];
    return qKeys.length > 0;
  });
  if (!hasQuestion) {
    return 'Cannot publish: at least 1 section must have at least 1 question';
  }
  return null;
}

// ── POST /:id/publish — Publish draft → active ────────────────────────────

router.post('/:id/publish', async (req, res) => {
  try {
    const { id } = req.params;
    const { changeNotes } = req.body || {};

    if (process.env.NODE_ENV === 'development') {
      const types = readTypesFromFile();
      const idx = types.findIndex(t => t.id === id);
      if (idx === -1) return res.status(404).json({ error: 'Assessment type not found' });

      const type = types[idx];

      // Validate publishable
      const publishError = validatePublishable(type);
      if (publishError) return res.status(400).json({ error: publishError });

      const currentVersion = type.version || 1;
      const publishedBy = req.user?.displayName || req.user?.email || 'dev-user';

      // Create version snapshot
      logger.info('Publishing assessment type', withReq(req, { id, version: currentVersion, publishedBy }));
      const snapshot = createVersionSnapshot(type, changeNotes || `Published version ${currentVersion}`, publishedBy);
      if (!type.versionHistory) type.versionHistory = [];
      type.versionHistory.push(snapshot);

      type.isActive = true;
      type.status = 'active';
      type.publishedVersion = currentVersion;
      type.publishedAt = new Date().toISOString();
      type.lastModified = new Date().toISOString();
      writeTypesToFile(types);
      return res.json(type);
    }

    const mgr = await getCosmosManager();
    await mgr.getClient();
    const existing = await mgr.readDocument(COLLECTION, id, id);
    if (!existing) return res.status(404).json({ error: 'Assessment type not found' });

    // Validate publishable
    const publishError = validatePublishable(existing);
    if (publishError) return res.status(400).json({ error: publishError });

    const currentVersion = existing.version || 1;
    const publishedBy = req.user?.displayName || req.user?.email || 'unknown';

    const snapshot = createVersionSnapshot(existing, changeNotes || `Published version ${currentVersion}`, publishedBy);
    if (!existing.versionHistory) existing.versionHistory = [];
    existing.versionHistory.push(snapshot);

    existing.isActive = true;
    existing.status = 'active';
    existing.publishedVersion = currentVersion;
    existing.publishedAt = new Date().toISOString();
    existing.lastModified = new Date().toISOString();
    await mgr.replaceDocument(COLLECTION, id, existing, id);
    return res.json(existing);
  } catch (err) {
    logger.error('Error publishing assessment type', withReq(req, { error: err.message, stack: err.stack }));
    return res.status(500).json({ error: 'Failed to publish assessment type', details: err.message });
  }
});

// ── GET /:id/draft — Get draft version with full schema ───────────────────

router.get('/:id/draft', async (req, res) => {
  try {
    const { id } = req.params;

    if (process.env.NODE_ENV === 'development') {
      const types = readTypesFromFile();
      const type = findTypeById(types, id);
      if (!type) return res.status(404).json({ error: 'Assessment type not found' });

      // If no inline schema, try loading from file
      if (!type.schema || !type.schema.values) {
        const schemaPath = path.join(
          __dirname, '../config/assessment-types', id, 'schemas/schema.json'
        );
        if (fs.existsSync(schemaPath)) {
          type.schema = JSON.parse(fs.readFileSync(schemaPath, 'utf8'));
        } else {
          type.schema = makeDefaultSchema();
        }
      }

      // Auto-migrate V1 nested schemas on the fly
      if (isV1NestedSchema(type.schema)) {
        const { schema: migrated, questionKeysBySection } = migrateSchemaV1ToV2(type.schema);
        type.schema = migrated;
        for (const section of (type.sections || [])) {
          if (questionKeysBySection[section.key]) {
            section.questionKeys = questionKeysBySection[section.key];
          }
        }
      }

      // Ensure sections have questionKeys
      ensureSectionQuestionKeys(type);

      return res.json(type);
    }

    const mgr = await getCosmosManager();
    await mgr.getClient();
    const type = await mgr.readDocument(COLLECTION, id, id);
    if (!type) return res.status(404).json({ error: 'Assessment type not found' });
    return res.json(type);
  } catch (err) {
    logger.error('Error getting draft', withReq(req, { error: err.message, stack: err.stack }));
    return res.status(500).json({ error: 'Failed to get draft', details: err.message });
  }
});

// ── POST /:id/sections — Add section ──────────────────────────────────────

router.post('/:id/sections', async (req, res) => {
  try {
    const { id } = req.params;
    const { key, title, description } = req.body;
    if (!title) return res.status(400).json({ error: 'Section title is required' });

    const sectionKey = key || title.toLowerCase().replace(/[^a-z0-9]+/g, '_');
    const newSection = {
      key: sectionKey,
      title,
      description: description || '',
      questionKeys: [],
    };

    if (process.env.NODE_ENV === 'development') {
      const types = readTypesFromFile();
      const idx = types.findIndex(t => t.id === id);
      if (idx === -1) return res.status(404).json({ error: 'Assessment type not found' });

      if (!types[idx].sections) types[idx].sections = [];
      if (types[idx].sections.find(s => s.key === sectionKey)) {
        return res.status(409).json({ error: `Section '${sectionKey}' already exists` });
      }
      types[idx].sections.push(newSection);
      types[idx].lastModified = new Date().toISOString();
      writeTypesToFile(types);
      logger.info('Section added', withReq(req, { typeId: id, sectionKey }));
      return res.status(201).json(newSection);
    }

    const mgr = await getCosmosManager();
    await mgr.getClient();
    const type = await mgr.readDocument(COLLECTION, id, id);
    if (!type) return res.status(404).json({ error: 'Assessment type not found' });

    if (!type.sections) type.sections = [];
    if (type.sections.find(s => s.key === sectionKey)) {
      return res.status(409).json({ error: `Section '${sectionKey}' already exists` });
    }
    type.sections.push(newSection);
    type.lastModified = new Date().toISOString();
    await mgr.replaceDocument(COLLECTION, id, type, id);
    logger.info('Section added', withReq(req, { typeId: id, sectionKey }));
    return res.status(201).json(newSection);
  } catch (err) {
    logger.error('Error adding section', withReq(req, { error: err.message, stack: err.stack }));
    return res.status(500).json({ error: 'Failed to add section', details: err.message });
  }
});

// ── PUT /:id/sections/:sectionId — Update section ─────────────────────────

router.put('/:id/sections/:sectionId', async (req, res) => {
  try {
    const { id, sectionId } = req.params;
    const updates = req.body;

    if (process.env.NODE_ENV === 'development') {
      const types = readTypesFromFile();
      const typeIdx = types.findIndex(t => t.id === id);
      if (typeIdx === -1) return res.status(404).json({ error: 'Assessment type not found' });

      const secIdx = (types[typeIdx].sections || []).findIndex(s => s.key === sectionId);
      if (secIdx === -1) return res.status(404).json({ error: 'Section not found' });

      types[typeIdx].sections[secIdx] = {
        ...types[typeIdx].sections[secIdx],
        ...updates,
        key: types[typeIdx].sections[secIdx].key, // preserve key
      };
      types[typeIdx].lastModified = new Date().toISOString();
      writeTypesToFile(types);
      logger.info('Section updated', withReq(req, { typeId: id, sectionId }));
      return res.json(types[typeIdx].sections[secIdx]);
    }

    const mgr = await getCosmosManager();
    await mgr.getClient();
    const type = await mgr.readDocument(COLLECTION, id, id);
    if (!type) return res.status(404).json({ error: 'Assessment type not found' });

    const secIdx = (type.sections || []).findIndex(s => s.key === sectionId);
    if (secIdx === -1) return res.status(404).json({ error: 'Section not found' });

    type.sections[secIdx] = { ...type.sections[secIdx], ...updates, key: type.sections[secIdx].key };
    type.lastModified = new Date().toISOString();
    await mgr.replaceDocument(COLLECTION, id, type, id);
    logger.info('Section updated', withReq(req, { typeId: id, sectionId }));
    return res.json(type.sections[secIdx]);
  } catch (err) {
    logger.error('Error updating section', withReq(req, { error: err.message, stack: err.stack }));
    return res.status(500).json({ error: 'Failed to update section', details: err.message });
  }
});

// ── DELETE /:id/sections/:sectionId — Remove section ──────────────────────

router.delete('/:id/sections/:sectionId', async (req, res) => {
  try {
    const { id, sectionId } = req.params;

    if (process.env.NODE_ENV === 'development') {
      const types = readTypesFromFile();
      const typeIdx = types.findIndex(t => t.id === id);
      if (typeIdx === -1) return res.status(404).json({ error: 'Assessment type not found' });

      const secIdx = (types[typeIdx].sections || []).findIndex(s => s.key === sectionId);
      if (secIdx === -1) return res.status(404).json({ error: 'Section not found' });

      // Remove associated questions from schema
      const removedSection = types[typeIdx].sections[secIdx];
      if (removedSection.questionKeys && types[typeIdx].schema?.values) {
        for (const qKey of removedSection.questionKeys) {
          delete types[typeIdx].schema.values[qKey];
        }
      }

      types[typeIdx].sections.splice(secIdx, 1);
      types[typeIdx].lastModified = new Date().toISOString();
      writeTypesToFile(types);
      logger.info('Section removed', withReq(req, { typeId: id, sectionId }));
      return res.json({ message: `Section '${sectionId}' removed` });
    }

    const mgr = await getCosmosManager();
    await mgr.getClient();
    const type = await mgr.readDocument(COLLECTION, id, id);
    if (!type) return res.status(404).json({ error: 'Assessment type not found' });

    const secIdx = (type.sections || []).findIndex(s => s.key === sectionId);
    if (secIdx === -1) return res.status(404).json({ error: 'Section not found' });

    const removedSection = type.sections[secIdx];
    if (removedSection.questionKeys && type.schema?.values) {
      for (const qKey of removedSection.questionKeys) {
        delete type.schema.values[qKey];
      }
    }

    type.sections.splice(secIdx, 1);
    type.lastModified = new Date().toISOString();
    await mgr.replaceDocument(COLLECTION, id, type, id);
    logger.info('Section removed', withReq(req, { typeId: id, sectionId }));
    return res.json({ message: `Section '${sectionId}' removed` });
  } catch (err) {
    logger.error('Error removing section', withReq(req, { error: err.message, stack: err.stack }));
    return res.status(500).json({ error: 'Failed to remove section', details: err.message });
  }
});

// ── POST /:id/sections/:sectionId/questions — Add question ────────────────

router.post('/:id/sections/:sectionId/questions', async (req, res) => {
  try {
    const { id, sectionId } = req.params;
    const { key, name, description, level_100, level_200, level_300, level_400 } = req.body;
    if (!name) return res.status(400).json({ error: 'Question name is required' });

    const questionKey = key || name.toLowerCase().replace(/[^a-z0-9]+/g, '_');
    const question = {
      ...makeDefaultQuestion(name),
      name,
      description: description || '',
      ...(level_100 && { level_100 }),
      ...(level_200 && { level_200 }),
      ...(level_300 && { level_300 }),
      ...(level_400 && { level_400 }),
    };

    if (process.env.NODE_ENV === 'development') {
      const types = readTypesFromFile();
      const typeIdx = types.findIndex(t => t.id === id);
      if (typeIdx === -1) return res.status(404).json({ error: 'Assessment type not found' });

      const secIdx = (types[typeIdx].sections || []).findIndex(s => s.key === sectionId);
      if (secIdx === -1) return res.status(404).json({ error: 'Section not found' });

      if (!types[typeIdx].schema) types[typeIdx].schema = makeDefaultSchema();
      if (!types[typeIdx].schema.values) types[typeIdx].schema.values = {};

      if (types[typeIdx].schema.values[questionKey]) {
        return res.status(409).json({ error: `Question '${questionKey}' already exists` });
      }

      types[typeIdx].schema.values[questionKey] = question;
      if (!types[typeIdx].sections[secIdx].questionKeys) {
        types[typeIdx].sections[secIdx].questionKeys = [];
      }
      types[typeIdx].sections[secIdx].questionKeys.push(questionKey);
      types[typeIdx].lastModified = new Date().toISOString();
      writeTypesToFile(types);
      logger.info('Question added', withReq(req, { typeId: id, sectionId, questionKey }));
      return res.status(201).json({ key: questionKey, ...question });
    }

    const mgr = await getCosmosManager();
    await mgr.getClient();
    const type = await mgr.readDocument(COLLECTION, id, id);
    if (!type) return res.status(404).json({ error: 'Assessment type not found' });

    const secIdx = (type.sections || []).findIndex(s => s.key === sectionId);
    if (secIdx === -1) return res.status(404).json({ error: 'Section not found' });

    if (!type.schema) type.schema = makeDefaultSchema();
    if (!type.schema.values) type.schema.values = {};

    if (type.schema.values[questionKey]) {
      return res.status(409).json({ error: `Question '${questionKey}' already exists` });
    }

    type.schema.values[questionKey] = question;
    if (!type.sections[secIdx].questionKeys) type.sections[secIdx].questionKeys = [];
    type.sections[secIdx].questionKeys.push(questionKey);
    type.lastModified = new Date().toISOString();
    await mgr.replaceDocument(COLLECTION, id, type, id);
    logger.info('Question added', withReq(req, { typeId: id, sectionId, questionKey }));
    return res.status(201).json({ key: questionKey, ...question });
  } catch (err) {
    logger.error('Error adding question', withReq(req, { error: err.message, stack: err.stack }));
    return res.status(500).json({ error: 'Failed to add question', details: err.message });
  }
});

// ── PUT /:id/sections/:sectionId/questions/:qId — Update question ─────────

router.put('/:id/sections/:sectionId/questions/:qId', async (req, res) => {
  try {
    const { id, sectionId, qId } = req.params;
    const updates = req.body;

    if (process.env.NODE_ENV === 'development') {
      const types = readTypesFromFile();
      const typeIdx = types.findIndex(t => t.id === id);
      if (typeIdx === -1) return res.status(404).json({ error: 'Assessment type not found' });

      const secIdx = (types[typeIdx].sections || []).findIndex(s => s.key === sectionId);
      if (secIdx === -1) return res.status(404).json({ error: 'Section not found' });

      if (!types[typeIdx].schema?.values?.[qId]) {
        return res.status(404).json({ error: 'Question not found' });
      }

      types[typeIdx].schema.values[qId] = {
        ...types[typeIdx].schema.values[qId],
        ...updates,
      };
      types[typeIdx].lastModified = new Date().toISOString();
      writeTypesToFile(types);
      logger.info('Question updated', withReq(req, { typeId: id, sectionId, questionId: qId }));
      return res.json({ key: qId, ...types[typeIdx].schema.values[qId] });
    }

    const mgr = await getCosmosManager();
    await mgr.getClient();
    const type = await mgr.readDocument(COLLECTION, id, id);
    if (!type) return res.status(404).json({ error: 'Assessment type not found' });

    const secIdx = (type.sections || []).findIndex(s => s.key === sectionId);
    if (secIdx === -1) return res.status(404).json({ error: 'Section not found' });

    if (!type.schema?.values?.[qId]) {
      return res.status(404).json({ error: 'Question not found' });
    }

    type.schema.values[qId] = { ...type.schema.values[qId], ...updates };
    type.lastModified = new Date().toISOString();
    await mgr.replaceDocument(COLLECTION, id, type, id);
    logger.info('Question updated', withReq(req, { typeId: id, sectionId, questionId: qId }));
    return res.json({ key: qId, ...type.schema.values[qId] });
  } catch (err) {
    logger.error('Error updating question', withReq(req, { error: err.message, stack: err.stack }));
    return res.status(500).json({ error: 'Failed to update question', details: err.message });
  }
});

// ── DELETE /:id/sections/:sectionId/questions/:qId — Remove question ──────

router.delete('/:id/sections/:sectionId/questions/:qId', async (req, res) => {
  try {
    const { id, sectionId, qId } = req.params;

    if (process.env.NODE_ENV === 'development') {
      const types = readTypesFromFile();
      const typeIdx = types.findIndex(t => t.id === id);
      if (typeIdx === -1) return res.status(404).json({ error: 'Assessment type not found' });

      const secIdx = (types[typeIdx].sections || []).findIndex(s => s.key === sectionId);
      if (secIdx === -1) return res.status(404).json({ error: 'Section not found' });

      if (!types[typeIdx].schema?.values?.[qId]) {
        return res.status(404).json({ error: 'Question not found' });
      }

      delete types[typeIdx].schema.values[qId];
      // Remove from section's questionKeys
      const qKeys = types[typeIdx].sections[secIdx].questionKeys || [];
      types[typeIdx].sections[secIdx].questionKeys = qKeys.filter(k => k !== qId);
      types[typeIdx].lastModified = new Date().toISOString();
      writeTypesToFile(types);
      logger.info('Question removed', withReq(req, { typeId: id, sectionId, questionId: qId }));
      return res.json({ message: `Question '${qId}' removed` });
    }

    const mgr = await getCosmosManager();
    await mgr.getClient();
    const type = await mgr.readDocument(COLLECTION, id, id);
    if (!type) return res.status(404).json({ error: 'Assessment type not found' });

    const secIdx = (type.sections || []).findIndex(s => s.key === sectionId);
    if (secIdx === -1) return res.status(404).json({ error: 'Section not found' });

    if (!type.schema?.values?.[qId]) {
      return res.status(404).json({ error: 'Question not found' });
    }

    delete type.schema.values[qId];
    const qKeys = type.sections[secIdx].questionKeys || [];
    type.sections[secIdx].questionKeys = qKeys.filter(k => k !== qId);
    type.lastModified = new Date().toISOString();
    await mgr.replaceDocument(COLLECTION, id, type, id);
    logger.info('Question removed', withReq(req, { typeId: id, sectionId, questionId: qId }));
    return res.json({ message: `Question '${qId}' removed` });
  } catch (err) {
    logger.error('Error removing question', withReq(req, { error: err.message, stack: err.stack }));
    return res.status(500).json({ error: 'Failed to remove question', details: err.message });
  }
});

// ── GET /:id/versions — List version history ──────────────────────────────

router.get('/:id/versions', async (req, res) => {
  try {
    const { id } = req.params;

    if (process.env.NODE_ENV === 'development') {
      const types = readTypesFromFile();
      const type = findTypeById(types, id);
      if (!type) return res.status(404).json({ error: 'Assessment type not found' });

      const history = (type.versionHistory || []).map(({ snapshot, ...meta }) => ({
        ...meta,
        hasSnapshot: !!snapshot,
      }));
      return res.json({
        id: type.id,
        currentVersion: type.version || 1,
        publishedVersion: type.publishedVersion || 0,
        status: type.status || 'draft',
        versions: history,
      });
    }

    const mgr = await getCosmosManager();
    await mgr.getClient();
    const type = await mgr.readDocument(COLLECTION, id, id);
    if (!type) return res.status(404).json({ error: 'Assessment type not found' });

    const history = (type.versionHistory || []).map(({ snapshot, ...meta }) => ({
      ...meta,
      hasSnapshot: !!snapshot,
    }));
    return res.json({
      id: type.id,
      currentVersion: type.version || 1,
      publishedVersion: type.publishedVersion || 0,
      status: type.status || 'draft',
      versions: history,
    });
  } catch (err) {
    logger.error('Error getting version history', withReq(req, { error: err.message, stack: err.stack }));
    return res.status(500).json({ error: 'Failed to get version history', details: err.message });
  }
});

// ── GET /:id/versions/:version — Get specific version snapshot ────────────

router.get('/:id/versions/:version', async (req, res) => {
  try {
    const { id, version } = req.params;
    const versionNum = parseInt(version, 10);
    if (isNaN(versionNum)) return res.status(400).json({ error: 'Invalid version number' });

    if (process.env.NODE_ENV === 'development') {
      const types = readTypesFromFile();
      const type = findTypeById(types, id);
      if (!type) return res.status(404).json({ error: 'Assessment type not found' });

      const entry = (type.versionHistory || []).find(v => v.version === versionNum);
      if (!entry) return res.status(404).json({ error: `Version ${versionNum} not found` });
      return res.json(entry);
    }

    const mgr = await getCosmosManager();
    await mgr.getClient();
    const type = await mgr.readDocument(COLLECTION, id, id);
    if (!type) return res.status(404).json({ error: 'Assessment type not found' });

    const entry = (type.versionHistory || []).find(v => v.version === versionNum);
    if (!entry) return res.status(404).json({ error: `Version ${versionNum} not found` });
    return res.json(entry);
  } catch (err) {
    logger.error('Error getting version', withReq(req, { error: err.message, stack: err.stack }));
    return res.status(500).json({ error: 'Failed to get version', details: err.message });
  }
});

// ── POST /:id/rollback/:version — Rollback to a previous version ──────────

router.post('/:id/rollback/:version', async (req, res) => {
  try {
    const { id, version } = req.params;
    const versionNum = parseInt(version, 10);
    if (isNaN(versionNum)) return res.status(400).json({ error: 'Invalid version number' });

    if (process.env.NODE_ENV === 'development') {
      const types = readTypesFromFile();
      const idx = types.findIndex(t => t.id === id);
      if (idx === -1) return res.status(404).json({ error: 'Assessment type not found' });

      const type = types[idx];
      const entry = (type.versionHistory || []).find(v => v.version === versionNum);
      if (!entry) return res.status(404).json({ error: `Version ${versionNum} not found` });
      if (!entry.snapshot) return res.status(400).json({ error: 'Version snapshot is missing' });

      // Restore snapshot into a new draft version
      const currentVersion = type.version || 1;
      logger.info('Rolling back assessment type', withReq(req, { id, fromVersion: currentVersion, toVersion: versionNum }));
      types[idx] = {
        ...type,
        title: entry.snapshot.title,
        description: entry.snapshot.description,
        icon: entry.snapshot.icon || type.icon,
        sections: JSON.parse(JSON.stringify(entry.snapshot.sections)),
        schema: JSON.parse(JSON.stringify(entry.snapshot.schema)),
        version: currentVersion + 1,
        status: 'draft',
        isActive: false,
        lastModified: new Date().toISOString(),
      };
      writeTypesToFile(types);
      return res.json(types[idx]);
    }

    const mgr = await getCosmosManager();
    await mgr.getClient();
    const existing = await mgr.readDocument(COLLECTION, id, id);
    if (!existing) return res.status(404).json({ error: 'Assessment type not found' });

    const entry = (existing.versionHistory || []).find(v => v.version === versionNum);
    if (!entry) return res.status(404).json({ error: `Version ${versionNum} not found` });
    if (!entry.snapshot) return res.status(400).json({ error: 'Version snapshot is missing' });

    const currentVersion = existing.version || 1;
    logger.info('Rolling back assessment type', withReq(req, { id, fromVersion: currentVersion, toVersion: versionNum }));
    const updated = {
      ...existing,
      title: entry.snapshot.title,
      description: entry.snapshot.description,
      icon: entry.snapshot.icon || existing.icon,
      sections: JSON.parse(JSON.stringify(entry.snapshot.sections)),
      schema: JSON.parse(JSON.stringify(entry.snapshot.schema)),
      version: currentVersion + 1,
      status: 'draft',
      isActive: false,
      lastModified: new Date().toISOString(),
    };
    await mgr.replaceDocument(COLLECTION, id, updated, id);
    return res.json(updated);
  } catch (err) {
    logger.error('Error rolling back version', withReq(req, { error: err.message, stack: err.stack }));
    return res.status(500).json({ error: 'Failed to rollback version', details: err.message });
  }
});

module.exports = router;
