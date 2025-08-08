/**
 * Schema Migration Utility
 * Converts existing v1.0 assessment schemas to standardized v2.0 format
 * 
 * Usage:
 * const migrator = require('./schema-migrator');
 * const upgradedSchema = migrator.migrateToV2(existingSchema, 'levels'); // or 'options'
 */

const fs = require('fs');
const path = require('path');

class SchemaMigrator {
    /**
     * Main migration function - converts v1.0 schemas to v2.0
     * @param {Object} schema - The existing schema to migrate
     * @param {string} type - Target schema type: 'levels' or 'options'
     * @param {Object} metadata - Optional metadata override
     * @returns {Object} Migrated v2.0 schema
     */
    migrateToV2(schema, type = 'auto', metadata = {}) {
        // Auto-detect type if not specified
        if (type === 'auto') {
            type = this.detectSchemaType(schema);
        }

        const baseMetadata = {
            version: 2,
            metadata: {
                name: metadata.name || schema.name || 'Migrated Assessment',
                description: metadata.description || schema.description || 'Assessment migrated from v1.0 to v2.0 format',
                type: type,
                created: new Date().toISOString(),
                creator: metadata.creator || 'migration-tool@coecheck.com',
                tags: metadata.tags || ['migrated', type],
                estimatedTime: metadata.estimatedTime || '15-25 minutes',
                difficulty: metadata.difficulty || 'intermediate',
                originalVersion: schema.version || '1.0'
            }
        };

        if (type === 'levels') {
            return this.migrateToLevelsFormat(schema, baseMetadata);
        } else if (type === 'options') {
            return this.migrateToOptionsFormat(schema, baseMetadata);
        } else {
            throw new Error(`Unsupported migration type: ${type}`);
        }
    }

    /**
     * Auto-detect schema type based on structure
     * @param {Object} schema - Schema to analyze
     * @returns {string} Detected type: 'levels' or 'options'
     */
    detectSchemaType(schema) {
        // Check for level-based structure (GitHub Skills pattern)
        const hasLevelPattern = schema.levels || 
            Object.keys(schema).some(key => key.match(/level_\d+/)) ||
            (schema.sections && Object.values(schema.sections).some(section => 
                section.level_100 || section.level_200 || section.level_300 || section.level_400
            ));

        if (hasLevelPattern) {
            return 'levels';
        }

        // Check for options-based structure (COE pattern)
        const hasOptionsPattern = schema.sections && 
            Object.values(schema.sections).some(section => 
                section.groups && Object.values(section.groups).some(group => 
                    Array.isArray(group.options) || Array.isArray(group)
                )
            );

        if (hasOptionsPattern) {
            return 'options';
        }

        // Default to levels if uncertain
        console.warn('Could not auto-detect schema type, defaulting to levels');
        return 'levels';
    }

    /**
     * Migrate to levels-based v2.0 format
     * @param {Object} schema - Original schema
     * @param {Object} baseMetadata - Base metadata structure
     * @returns {Object} Migrated levels schema
     */
    migrateToLevelsFormat(schema, baseMetadata) {
        const migrated = { ...baseMetadata, sections: {} };

        // Handle direct level properties (GitHub Skills pattern)
        if (schema.levels) {
            migrated.sections.skill_levels = {
                name: 'Skill Levels',
                description: 'Progressive skill development levels',
                type: 'levels',
                weight: 1.0,
                levels: this.normalizeLevels(schema.levels)
            };
        }
        // Handle sections with level properties
        else if (schema.sections) {
            Object.entries(schema.sections).forEach(([sectionKey, section]) => {
                migrated.sections[sectionKey] = {
                    name: section.name || this.formatSectionName(sectionKey),
                    description: section.description || `${section.name || sectionKey} assessment levels`,
                    type: 'levels',
                    weight: section.weight || 1.0,
                    levels: this.extractAndNormalizeLevels(section)
                };
            });
        }
        // Handle flat level structure
        else {
            const levels = this.extractLevelsFromFlat(schema);
            if (Object.keys(levels).length > 0) {
                migrated.sections.skill_levels = {
                    name: 'Skill Levels',
                    description: 'Progressive skill development levels',
                    type: 'levels',
                    weight: 1.0,
                    levels: levels
                };
            }
        }

        return migrated;
    }

    /**
     * Migrate to options-based v2.0 format
     * @param {Object} schema - Original schema
     * @param {Object} baseMetadata - Base metadata structure
     * @returns {Object} Migrated options schema
     */
    migrateToOptionsFormat(schema, baseMetadata) {
        const migrated = { ...baseMetadata, sections: {} };

        if (schema.sections) {
            Object.entries(schema.sections).forEach(([sectionKey, section]) => {
                migrated.sections[sectionKey] = {
                    name: section.name || this.formatSectionName(sectionKey),
                    description: section.description || `${section.name || sectionKey} assessment options`,
                    type: 'options',
                    weight: section.weight || 1.0,
                    items: this.extractAndNormalizeOptions(section)
                };
            });
        }

        return migrated;
    }

    /**
     * Normalize levels to v2.0 format
     * @param {Object} levels - Original levels structure
     * @returns {Object} Normalized levels
     */
    normalizeLevels(levels) {
        const normalized = {};
        Object.entries(levels).forEach(([levelKey, level]) => {
            normalized[levelKey] = {
                value: level.value || parseInt(levelKey.replace('level_', '')) || 0,
                description: level.description || level.desc || '',
                suggestedActions: this.normalizeActions(level.suggestedActions || level.actions || []),
                resources: this.normalizeResources(level.resources || [])
            };
        });
        return normalized;
    }

    /**
     * Extract and normalize levels from section
     * @param {Object} section - Section containing level data
     * @returns {Object} Normalized levels
     */
    extractAndNormalizeLevels(section) {
        const levels = {};
        
        // Look for level_xxx properties
        Object.entries(section).forEach(([key, value]) => {
            if (key.match(/level_\d+/)) {
                levels[key] = {
                    value: value.value || parseInt(key.replace('level_', '')) || 0,
                    description: value.description || value.desc || '',
                    suggestedActions: this.normalizeActions(value.suggestedActions || value.actions || []),
                    resources: this.normalizeResources(value.resources || [])
                };
            }
        });

        return levels;
    }

    /**
     * Extract levels from flat schema structure
     * @param {Object} schema - Flat schema
     * @returns {Object} Extracted levels
     */
    extractLevelsFromFlat(schema) {
        const levels = {};
        Object.entries(schema).forEach(([key, value]) => {
            if (key.match(/level_\d+/) && typeof value === 'object') {
                levels[key] = {
                    value: value.value || parseInt(key.replace('level_', '')) || 0,
                    description: value.description || value.desc || '',
                    suggestedActions: this.normalizeActions(value.suggestedActions || value.actions || []),
                    resources: this.normalizeResources(value.resources || [])
                };
            }
        });
        return levels;
    }

    /**
     * Extract and normalize options from section
     * @param {Object} section - Section containing options data
     * @returns {Object} Normalized options items
     */
    extractAndNormalizeOptions(section) {
        const items = {};

        if (section.groups) {
            Object.entries(section.groups).forEach(([groupKey, group]) => {
                const options = Array.isArray(group) ? group : (group.options || []);
                
                items[groupKey] = {
                    name: group.name || this.formatSectionName(groupKey),
                    description: group.description || `${groupKey} assessment options`,
                    options: options.map(option => ({
                        value: option.value || 0,
                        title: option.title || option.name || '',
                        description: option.description || option.desc || '',
                        suggestedActions: this.normalizeActions(option.suggestedActions || option.actions || []),
                        resources: this.normalizeResources(option.resources || [])
                    }))
                };
            });
        }

        return items;
    }

    /**
     * Normalize suggested actions to v2.0 format
     * @param {Array|string} actions - Original actions
     * @returns {Array} Normalized actions array
     */
    normalizeActions(actions) {
        if (!actions) return [];
        if (typeof actions === 'string') return [actions];
        if (Array.isArray(actions)) return actions.filter(action => action);
        return [];
    }

    /**
     * Normalize resources to v2.0 format
     * @param {Array} resources - Original resources
     * @returns {Array} Normalized resources array
     */
    normalizeResources(resources) {
        if (!Array.isArray(resources)) return [];
        
        return resources.map(resource => {
            if (typeof resource === 'string') {
                return {
                    title: resource,
                    url: '#',
                    type: 'article'
                };
            }
            
            return {
                title: resource.title || resource.name || 'Resource',
                url: resource.url || resource.link || '#',
                type: resource.type || 'article'
            };
        });
    }

    /**
     * Format section name from key
     * @param {string} key - Section key
     * @returns {string} Formatted name
     */
    formatSectionName(key) {
        return key
            .replace(/_/g, ' ')
            .replace(/\b\w/g, l => l.toUpperCase());
    }

    /**
     * Batch migrate multiple assessment files
     * @param {string} sourceDir - Directory containing v1.0 assessments
     * @param {string} targetDir - Directory for v2.0 assessments
     * @param {Object} options - Migration options
     */
    async batchMigrate(sourceDir, targetDir, options = {}) {
        const results = {
            success: [],
            errors: [],
            skipped: []
        };

        try {
            const files = fs.readdirSync(sourceDir).filter(file => file.endsWith('.json'));
            
            for (const file of files) {
                try {
                    const sourcePath = path.join(sourceDir, file);
                    const targetPath = path.join(targetDir, file.replace('.json', '-v2.json'));
                    
                    const originalSchema = JSON.parse(fs.readFileSync(sourcePath, 'utf8'));
                    
                    // Skip if already v2.0
                    if (originalSchema.version === 2) {
                        results.skipped.push({ file, reason: 'Already v2.0 format' });
                        continue;
                    }

                    const migratedSchema = this.migrateToV2(
                        originalSchema, 
                        options.type || 'auto',
                        options.metadata || {}
                    );

                    // Ensure target directory exists
                    fs.mkdirSync(targetDir, { recursive: true });
                    
                    fs.writeFileSync(targetPath, JSON.stringify(migratedSchema, null, 2));
                    
                    results.success.push({ 
                        file, 
                        source: sourcePath, 
                        target: targetPath,
                        type: migratedSchema.metadata.type
                    });
                    
                } catch (error) {
                    results.errors.push({ 
                        file, 
                        error: error.message 
                    });
                }
            }
            
        } catch (error) {
            throw new Error(`Batch migration failed: ${error.message}`);
        }

        return results;
    }
}

module.exports = new SchemaMigrator();
