/**
 * Schema Validation Utility
 * Validates assessment schemas against v2.0 specification
 * 
 * Usage:
 * const validator = require('./schema-validator');
 * const result = validator.validateSchema(schema);
 * if (!result.isValid) {
 *   console.log('Validation errors:', result.errors);
 * }
 */

class SchemaValidator {
    constructor() {
        this.requiredMetadataFields = ['name', 'description', 'type', 'created', 'creator'];
        this.allowedTypes = ['levels', 'options'];
        this.allowedResourceTypes = ['article', 'documentation', 'tool', 'training', 'video', 'website'];
        this.validLevelKeys = ['level_100', 'level_200', 'level_300', 'level_400'];
    }

    /**
     * Main validation function
     * @param {Object} schema - Schema to validate
     * @returns {Object} Validation result with isValid flag and errors array
     */
    validateSchema(schema) {
        const errors = [];
        const warnings = [];

        try {
            // Check version
            this.validateVersion(schema, errors);
            
            // Check metadata
            this.validateMetadata(schema.metadata, errors, warnings);
            
            // Check sections
            this.validateSections(schema.sections, errors, warnings);

            return {
                isValid: errors.length === 0,
                errors: errors,
                warnings: warnings,
                summary: this.generateSummary(schema, errors, warnings)
            };

        } catch (error) {
            errors.push(`Critical validation error: ${error.message}`);
            return {
                isValid: false,
                errors: errors,
                warnings: warnings,
                summary: { error: 'Validation failed due to critical error' }
            };
        }
    }

    /**
     * Validate schema version
     * @param {Object} schema - Full schema object
     * @param {Array} errors - Errors array to populate
     */
    validateVersion(schema, errors) {
        if (!schema.version) {
            errors.push('Schema must have a version field');
        } else if (schema.version !== 2) {
            errors.push(`Schema version must be 2, found: ${schema.version}`);
        }
    }

    /**
     * Validate metadata section
     * @param {Object} metadata - Metadata object
     * @param {Array} errors - Errors array to populate
     * @param {Array} warnings - Warnings array to populate
     */
    validateMetadata(metadata, errors, warnings) {
        if (!metadata) {
            errors.push('Schema must have a metadata section');
            return;
        }

        // Check required fields
        this.requiredMetadataFields.forEach(field => {
            if (!metadata[field]) {
                errors.push(`Metadata missing required field: ${field}`);
            }
        });

        // Validate type
        if (metadata.type && !this.allowedTypes.includes(metadata.type)) {
            errors.push(`Invalid metadata type: ${metadata.type}. Must be one of: ${this.allowedTypes.join(', ')}`);
        }

        // Validate created date
        if (metadata.created && !this.isValidISODate(metadata.created)) {
            errors.push(`Invalid created date format: ${metadata.created}. Must be ISO 8601 format.`);
        }

        // Validate tags
        if (metadata.tags && !Array.isArray(metadata.tags)) {
            errors.push('Metadata tags must be an array');
        }

        // Optional field warnings
        if (!metadata.estimatedTime) {
            warnings.push('Consider adding estimatedTime to metadata');
        }
        if (!metadata.difficulty) {
            warnings.push('Consider adding difficulty to metadata');
        }
        if (!metadata.tags || metadata.tags.length === 0) {
            warnings.push('Consider adding tags to metadata for better categorization');
        }
    }

    /**
     * Validate sections
     * @param {Object} sections - Sections object
     * @param {Array} errors - Errors array to populate
     * @param {Array} warnings - Warnings array to populate
     */
    validateSections(sections, errors, warnings) {
        if (!sections || Object.keys(sections).length === 0) {
            errors.push('Schema must have at least one section');
            return;
        }

        Object.entries(sections).forEach(([sectionKey, section]) => {
            this.validateSection(sectionKey, section, errors, warnings);
        });
    }

    /**
     * Validate individual section
     * @param {string} sectionKey - Section identifier
     * @param {Object} section - Section object
     * @param {Array} errors - Errors array to populate
     * @param {Array} warnings - Warnings array to populate
     */
    validateSection(sectionKey, section, errors, warnings) {
        const sectionPath = `sections.${sectionKey}`;

        // Required section fields
        if (!section.name) {
            errors.push(`${sectionPath}: Missing required field 'name'`);
        }
        if (!section.type) {
            errors.push(`${sectionPath}: Missing required field 'type'`);
        } else if (!this.allowedTypes.includes(section.type)) {
            errors.push(`${sectionPath}: Invalid type '${section.type}'. Must be one of: ${this.allowedTypes.join(', ')}`);
        }

        // Validate weight
        if (section.weight !== undefined) {
            if (typeof section.weight !== 'number' || section.weight < 0) {
                errors.push(`${sectionPath}: Weight must be a non-negative number`);
            }
        }

        // Validate based on section type
        if (section.type === 'levels') {
            this.validateLevelsSection(sectionPath, section, errors, warnings);
        } else if (section.type === 'options') {
            this.validateOptionsSection(sectionPath, section, errors, warnings);
        }
    }

    /**
     * Validate levels-type section
     * @param {string} sectionPath - Section path for error reporting
     * @param {Object} section - Section object
     * @param {Array} errors - Errors array to populate
     * @param {Array} warnings - Warnings array to populate
     */
    validateLevelsSection(sectionPath, section, errors, warnings) {
        if (!section.levels) {
            errors.push(`${sectionPath}: Levels section must have 'levels' property`);
            return;
        }

        const levelKeys = Object.keys(section.levels);
        
        // Check for at least one level
        if (levelKeys.length === 0) {
            errors.push(`${sectionPath}: Levels section must have at least one level`);
            return;
        }

        // Validate level keys
        levelKeys.forEach(levelKey => {
            if (!this.validLevelKeys.includes(levelKey)) {
                warnings.push(`${sectionPath}.levels.${levelKey}: Non-standard level key. Standard keys are: ${this.validLevelKeys.join(', ')}`);
            }
            
            this.validateLevel(`${sectionPath}.levels.${levelKey}`, section.levels[levelKey], errors, warnings);
        });
    }

    /**
     * Validate options-type section
     * @param {string} sectionPath - Section path for error reporting
     * @param {Object} section - Section object
     * @param {Array} errors - Errors array to populate
     * @param {Array} warnings - Warnings array to populate
     */
    validateOptionsSection(sectionPath, section, errors, warnings) {
        if (!section.items) {
            errors.push(`${sectionPath}: Options section must have 'items' property`);
            return;
        }

        const itemKeys = Object.keys(section.items);
        
        // Check for at least one item
        if (itemKeys.length === 0) {
            errors.push(`${sectionPath}: Options section must have at least one item`);
            return;
        }

        // Validate each item
        itemKeys.forEach(itemKey => {
            this.validateOptionsItem(`${sectionPath}.items.${itemKey}`, section.items[itemKey], errors, warnings);
        });
    }

    /**
     * Validate individual level
     * @param {string} levelPath - Level path for error reporting
     * @param {Object} level - Level object
     * @param {Array} errors - Errors array to populate
     * @param {Array} warnings - Warnings array to populate
     */
    validateLevel(levelPath, level, errors, warnings) {
        // Required fields
        if (level.value === undefined) {
            errors.push(`${levelPath}: Missing required field 'value'`);
        } else if (typeof level.value !== 'number') {
            errors.push(`${levelPath}: Field 'value' must be a number`);
        }

        if (!level.description) {
            errors.push(`${levelPath}: Missing required field 'description'`);
        }

        // Validate arrays
        this.validateSuggestedActions(`${levelPath}.suggestedActions`, level.suggestedActions, errors, warnings);
        this.validateResources(`${levelPath}.resources`, level.resources, errors, warnings);
    }

    /**
     * Validate options item
     * @param {string} itemPath - Item path for error reporting
     * @param {Object} item - Item object
     * @param {Array} errors - Errors array to populate
     * @param {Array} warnings - Warnings array to populate
     */
    validateOptionsItem(itemPath, item, errors, warnings) {
        // Required fields
        if (!item.name) {
            errors.push(`${itemPath}: Missing required field 'name'`);
        }

        if (!item.options) {
            errors.push(`${itemPath}: Missing required field 'options'`);
        } else if (!Array.isArray(item.options)) {
            errors.push(`${itemPath}: Field 'options' must be an array`);
        } else {
            // Validate each option
            item.options.forEach((option, index) => {
                this.validateOption(`${itemPath}.options[${index}]`, option, errors, warnings);
            });
        }
    }

    /**
     * Validate individual option
     * @param {string} optionPath - Option path for error reporting
     * @param {Object} option - Option object
     * @param {Array} errors - Errors array to populate
     * @param {Array} warnings - Warnings array to populate
     */
    validateOption(optionPath, option, errors, warnings) {
        // Required fields
        if (option.value === undefined) {
            errors.push(`${optionPath}: Missing required field 'value'`);
        } else if (typeof option.value !== 'number') {
            errors.push(`${optionPath}: Field 'value' must be a number`);
        }

        if (!option.title) {
            errors.push(`${optionPath}: Missing required field 'title'`);
        }

        if (!option.description) {
            errors.push(`${optionPath}: Missing required field 'description'`);
        }

        // Validate arrays
        this.validateSuggestedActions(`${optionPath}.suggestedActions`, option.suggestedActions, errors, warnings);
        this.validateResources(`${optionPath}.resources`, option.resources, errors, warnings);
    }

    /**
     * Validate suggested actions array
     * @param {string} path - Path for error reporting
     * @param {Array} actions - Actions array
     * @param {Array} errors - Errors array to populate
     * @param {Array} warnings - Warnings array to populate
     */
    validateSuggestedActions(path, actions, errors, warnings) {
        if (!actions) {
            warnings.push(`${path}: Consider adding suggested actions`);
            return;
        }

        if (!Array.isArray(actions)) {
            errors.push(`${path}: Suggested actions must be an array`);
            return;
        }

        actions.forEach((action, index) => {
            if (typeof action !== 'string' || action.trim() === '') {
                errors.push(`${path}[${index}]: Action must be a non-empty string`);
            }
        });

        if (actions.length === 0) {
            warnings.push(`${path}: Suggested actions array is empty`);
        }
    }

    /**
     * Validate resources array
     * @param {string} path - Path for error reporting
     * @param {Array} resources - Resources array
     * @param {Array} errors - Errors array to populate
     * @param {Array} warnings - Warnings array to populate
     */
    validateResources(path, resources, errors, warnings) {
        if (!resources) {
            warnings.push(`${path}: Consider adding resources`);
            return;
        }

        if (!Array.isArray(resources)) {
            errors.push(`${path}: Resources must be an array`);
            return;
        }

        resources.forEach((resource, index) => {
            const resourcePath = `${path}[${index}]`;
            
            if (!resource.title) {
                errors.push(`${resourcePath}: Resource missing required field 'title'`);
            }
            if (!resource.url) {
                errors.push(`${resourcePath}: Resource missing required field 'url'`);
            }
            if (!resource.type) {
                errors.push(`${resourcePath}: Resource missing required field 'type'`);
            } else if (!this.allowedResourceTypes.includes(resource.type)) {
                errors.push(`${resourcePath}: Invalid resource type '${resource.type}'. Must be one of: ${this.allowedResourceTypes.join(', ')}`);
            }
        });

        if (resources.length === 0) {
            warnings.push(`${path}: Resources array is empty`);
        }
    }

    /**
     * Check if date string is valid ISO 8601 format
     * @param {string} dateString - Date to validate
     * @returns {boolean} True if valid ISO date
     */
    isValidISODate(dateString) {
        const date = new Date(dateString);
        return date instanceof Date && !isNaN(date) && dateString.includes('T');
    }

    /**
     * Generate validation summary
     * @param {Object} schema - Original schema
     * @param {Array} errors - Validation errors
     * @param {Array} warnings - Validation warnings
     * @returns {Object} Summary object
     */
    generateSummary(schema, errors, warnings) {
        const sectionCount = schema.sections ? Object.keys(schema.sections).length : 0;
        let levelCount = 0;
        let optionCount = 0;

        if (schema.sections) {
            Object.values(schema.sections).forEach(section => {
                if (section.type === 'levels' && section.levels) {
                    levelCount += Object.keys(section.levels).length;
                }
                if (section.type === 'options' && section.items) {
                    Object.values(section.items).forEach(item => {
                        if (item.options) {
                            optionCount += item.options.length;
                        }
                    });
                }
            });
        }

        return {
            schemaVersion: schema.version || 'unknown',
            assessmentType: schema.metadata?.type || 'unknown',
            sectionCount: sectionCount,
            levelCount: levelCount,
            optionCount: optionCount,
            errorCount: errors.length,
            warningCount: warnings.length,
            isValid: errors.length === 0,
            completenessScore: this.calculateCompletenessScore(schema, warnings)
        };
    }

    /**
     * Calculate schema completeness score
     * @param {Object} schema - Schema to analyze
     * @param {Array} warnings - Validation warnings
     * @returns {number} Score from 0-100
     */
    calculateCompletenessScore(schema, warnings) {
        let score = 100;

        // Deduct for missing optional metadata
        if (!schema.metadata?.estimatedTime) score -= 5;
        if (!schema.metadata?.difficulty) score -= 5;
        if (!schema.metadata?.tags || schema.metadata.tags.length === 0) score -= 5;

        // Deduct for warnings (up to 30 points)
        const warningDeduction = Math.min(warnings.length * 2, 30);
        score -= warningDeduction;

        return Math.max(score, 0);
    }

    /**
     * Validate multiple schemas
     * @param {Array} schemas - Array of schemas to validate
     * @returns {Object} Batch validation results
     */
    validateBatch(schemas) {
        const results = schemas.map((schema, index) => ({
            index: index,
            name: schema.metadata?.name || `Schema ${index + 1}`,
            result: this.validateSchema(schema)
        }));

        const summary = {
            totalSchemas: schemas.length,
            validSchemas: results.filter(r => r.result.isValid).length,
            invalidSchemas: results.filter(r => !r.result.isValid).length,
            totalErrors: results.reduce((sum, r) => sum + r.result.errors.length, 0),
            totalWarnings: results.reduce((sum, r) => sum + r.result.warnings.length, 0),
            averageCompleteness: results.reduce((sum, r) => sum + r.result.summary.completenessScore, 0) / schemas.length
        };

        return {
            results: results,
            summary: summary
        };
    }
}

module.exports = new SchemaValidator();
