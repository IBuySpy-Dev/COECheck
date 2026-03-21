#!/usr/bin/env node
/**
 * Migration script: Convert V1 nested assessment schemas to V2 flat format.
 *
 * V1 (nested):  values[sectionKey][questionKey] = [ {value:1, title, suggested, resources}, ... ]
 * V2 (flat):    values[sectionKey_questionKey] = { name, description, level_100, level_200, ... }
 *
 * Also updates assessment-types.json to add questionKeys and weight to each section.
 */

const fs = require('fs');
const path = require('path');

const ASSESSMENT_TYPES_DIR = path.join(__dirname, '..', 'app', 'config', 'assessment-types');
const DEV_FALLBACK_PATH = path.join(__dirname, '..', 'app', 'config', 'dev-fallback', 'coecheck', 'data', 'assessment-types.json');

// Maps old level values (1-4) to new level values (100-400)
const LEVEL_MAP = { 1: 100, 2: 200, 3: 300, 4: 400 };

/**
 * Title-case an underscore-separated key.
 * "organizational_support" → "Organizational Support"
 */
function titleCase(key) {
  return key.replace(/_/g, ' ').replace(/\b\w/g, c => c.toUpperCase());
}

/**
 * Detect if a schema uses V1 nested format.
 * V1: values[sectionKey] is an object whose sub-values are arrays of level objects.
 * V2: values[questionKey] is an object with level_100/level_200/... properties.
 */
function isV1Nested(schema) {
  if (!schema || !schema.values) return false;
  for (const key of Object.keys(schema.values)) {
    const val = schema.values[key];
    if (typeof val !== 'object' || val === null) continue;
    // V1: sub-value is an object whose own values are arrays
    if (!Array.isArray(val) && !('level_100' in val) && !('name' in val)) {
      // Check if it contains sub-keys whose values are arrays of level objects
      for (const subKey of Object.keys(val)) {
        if (Array.isArray(val[subKey]) && val[subKey].length > 0 && typeof val[subKey][0].value === 'number') {
          return true;
        }
      }
    }
  }
  return false;
}

/**
 * Detect if scoring uses old 1-4 scale.
 */
function isOldScale(schema) {
  const scale = schema?.scoring?.scale;
  if (!scale) return false;
  return scale.min === 1 && scale.max === 4;
}

/**
 * Convert a V1 level array entry to a V2 level object.
 */
function convertLevel(levelObj, newValue) {
  return {
    value: newValue,
    description: levelObj.title || '',
    suggestedActions: (levelObj.suggested || []).map(s => s.title || s),
    resources: (levelObj.resources || []).map(r => ({ title: r.title || '', url: r.url || '' })),
  };
}

/**
 * Migrate a V1 nested schema to V2 flat format.
 * Returns { schema, questionKeysBySection }.
 */
function migrateSchema(schema) {
  const oldValues = schema.values || {};
  const newValues = {};
  const questionKeysBySection = {};

  // Determine whether we need to remap level values (1-4 → 100-400)
  const needsScaleRemap = isOldScale(schema);

  for (const sectionKey of Object.keys(oldValues)) {
    const sectionData = oldValues[sectionKey];
    if (typeof sectionData !== 'object' || sectionData === null || Array.isArray(sectionData)) continue;

    const flatSectionKey = sectionKey.replace(/ /g, '_');
    const sectionQuestionKeys = [];

    for (const questionKey of Object.keys(sectionData)) {
      const levels = sectionData[questionKey];
      if (!Array.isArray(levels)) continue;

      const flatQuestionId = `${flatSectionKey}_${questionKey}`;
      sectionQuestionKeys.push(flatQuestionId);

      const question = {
        name: titleCase(questionKey),
        description: '',
        helpText: '',
        required: true,
      };

      // Sort levels by value and assign to level_100..level_400
      const sortedLevels = [...levels].sort((a, b) => a.value - b.value);
      for (const levelObj of sortedLevels) {
        const newValue = needsScaleRemap ? (LEVEL_MAP[levelObj.value] || levelObj.value * 100) : levelObj.value;
        const levelKey = `level_${newValue}`;
        question[levelKey] = convertLevel(levelObj, newValue);
      }

      newValues[flatQuestionId] = question;
    }

    questionKeysBySection[sectionKey] = sectionQuestionKeys;
  }

  // Build new scoring
  const oldLabels = schema.scoring?.labels || {};
  const newLabels = {};
  if (needsScaleRemap) {
    for (const [oldKey, label] of Object.entries(oldLabels)) {
      const newKey = LEVEL_MAP[parseInt(oldKey)] || parseInt(oldKey) * 100;
      newLabels[String(newKey)] = label;
    }
  } else {
    Object.assign(newLabels, oldLabels);
  }

  const newSchema = {
    version: 2,
    scoring: {
      type: schema.scoring?.type === 'traditional' ? 'rubric' : (schema.scoring?.type || 'rubric'),
      scale: {
        min: needsScaleRemap ? 100 : (schema.scoring?.scale?.min || 100),
        max: needsScaleRemap ? 400 : (schema.scoring?.scale?.max || 400),
        divideBy: schema.scoring?.scale?.divideBy || 1,
      },
      labels: newLabels,
    },
    values: newValues,
  };

  return { schema: newSchema, questionKeysBySection };
}

/**
 * Process a single schema file.
 */
function processSchemaFile(schemaPath, assessmentId) {
  console.log(`\nProcessing: ${assessmentId}`);
  console.log(`  File: ${schemaPath}`);

  const raw = fs.readFileSync(schemaPath, 'utf8');
  const schema = JSON.parse(raw);

  if (!isV1Nested(schema)) {
    console.log(`  ✓ Already in V2 flat format (or not nested). Skipping.`);
    return null;
  }

  console.log(`  ⚡ Detected V1 nested format. Migrating...`);

  const { schema: newSchema, questionKeysBySection } = migrateSchema(schema);

  const questionCount = Object.keys(newSchema.values).length;
  console.log(`  → Converted ${questionCount} questions across ${Object.keys(questionKeysBySection).length} sections`);
  for (const [sec, keys] of Object.entries(questionKeysBySection)) {
    console.log(`    ${sec}: ${keys.length} questions`);
  }

  // Write migrated schema
  fs.writeFileSync(schemaPath, JSON.stringify(newSchema, null, 2), 'utf8');
  console.log(`  ✓ Schema written to ${schemaPath}`);

  return questionKeysBySection;
}

/**
 * Update assessment-types.json with questionKeys and weights.
 */
function updateAssessmentTypes(migrationResults) {
  console.log(`\nUpdating assessment-types.json...`);
  console.log(`  File: ${DEV_FALLBACK_PATH}`);

  if (!fs.existsSync(DEV_FALLBACK_PATH)) {
    console.log(`  ✗ File not found. Skipping.`);
    return;
  }

  const types = JSON.parse(fs.readFileSync(DEV_FALLBACK_PATH, 'utf8'));
  let changed = false;

  for (const type of types) {
    if (!type.sections || type.sections.length === 0) continue;

    const qksBySection = migrationResults[type.id];
    let needsQuestionKeys = false;
    let needsWeight = false;

    // Check if sections need questionKeys or weight
    for (const section of type.sections) {
      if (!section.questionKeys || section.questionKeys.length === 0) needsQuestionKeys = true;
      if (section.weight === undefined || section.weight === null) needsWeight = true;
    }

    if (!needsQuestionKeys && !needsWeight) continue;

    // If we have migration results for this assessment, use them
    if (qksBySection) {
      console.log(`  Updating sections for ${type.id} (from migration results)...`);
      for (const section of type.sections) {
        if (!section.questionKeys || section.questionKeys.length === 0) {
          section.questionKeys = qksBySection[section.key] || [];
        }
      }
      changed = true;
    } else {
      // Try to derive questionKeys from the schema file
      const schemaRef = type.schema;
      if (typeof schemaRef === 'string') {
        const schemaPath = path.join(ASSESSMENT_TYPES_DIR, schemaRef);
        if (fs.existsSync(schemaPath)) {
          const schema = JSON.parse(fs.readFileSync(schemaPath, 'utf8'));
          if (schema.values) {
            console.log(`  Deriving questionKeys for ${type.id} from schema file...`);
            for (const section of type.sections) {
              if (!section.questionKeys || section.questionKeys.length === 0) {
                // For V2 flat schemas, match question keys that start with section key
                const sectionPrefix = section.key.replace(/ /g, '_') + '_';
                const matchingKeys = Object.keys(schema.values).filter(k => k.startsWith(sectionPrefix));
                if (matchingKeys.length > 0) {
                  section.questionKeys = matchingKeys;
                } else {
                  // Some schemas have question keys that don't follow prefix pattern;
                  // we can't auto-derive, leave empty
                  section.questionKeys = [];
                }
              }
            }
            changed = true;
          }
        }
      }
    }

    // Add weight if missing (distribute evenly)
    if (needsWeight) {
      const sectionCount = type.sections.length;
      const baseWeight = Math.floor(100 / sectionCount);
      const remainder = 100 - (baseWeight * sectionCount);
      for (let i = 0; i < type.sections.length; i++) {
        if (type.sections[i].weight === undefined || type.sections[i].weight === null) {
          type.sections[i].weight = baseWeight + (i < remainder ? 1 : 0);
        }
      }
      changed = true;
      console.log(`  Added weights to ${type.id} sections (${sectionCount} sections)`);
    }
  }

  if (changed) {
    fs.writeFileSync(DEV_FALLBACK_PATH, JSON.stringify(types, null, 2), 'utf8');
    console.log(`  ✓ assessment-types.json updated`);
  } else {
    console.log(`  ✓ No changes needed`);
  }
}

// ── Main ──────────────────────────────────────────────────────────────────────

function main() {
  console.log('=== Schema V2 Migration ===');
  console.log(`Assessment types directory: ${ASSESSMENT_TYPES_DIR}`);

  if (!fs.existsSync(ASSESSMENT_TYPES_DIR)) {
    console.error('Assessment types directory not found!');
    process.exit(1);
  }

  const migrationResults = {};

  // Find all schema files
  const assessmentDirs = fs.readdirSync(ASSESSMENT_TYPES_DIR, { withFileTypes: true })
    .filter(d => d.isDirectory())
    .map(d => d.name);

  console.log(`Found ${assessmentDirs.length} assessment types: ${assessmentDirs.join(', ')}`);

  for (const dirName of assessmentDirs) {
    const schemaPath = path.join(ASSESSMENT_TYPES_DIR, dirName, 'schemas', 'schema.json');
    if (!fs.existsSync(schemaPath)) {
      console.log(`\n⚠ No schema found for ${dirName}`);
      continue;
    }

    const result = processSchemaFile(schemaPath, dirName);
    if (result) {
      migrationResults[dirName] = result;
    }
  }

  // Update assessment-types.json
  updateAssessmentTypes(migrationResults);

  console.log('\n=== Migration Complete ===');
  const migratedCount = Object.keys(migrationResults).length;
  if (migratedCount > 0) {
    console.log(`Migrated ${migratedCount} schema(s): ${Object.keys(migrationResults).join(', ')}`);
  } else {
    console.log('No schemas needed migration (all already V2 format).');
  }
}

main();
