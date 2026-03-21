# Assessment Schema Standardization Framework

This directory contains the tools and templates for standardizing assessment schemas in Milepost to a unified v2.0 format.

## Overview

The standardization framework addresses the inconsistencies between different assessment types (GitHub Skills vs COE assessments) by providing:

- **Unified Schema Format**: Standardized v2.0 specification supporting both "levels" and "options" assessment types
- **Migration Tools**: Automated migration from legacy v1.0 formats
- **Validation System**: Comprehensive validation to ensure schema compliance
- **Templates**: Ready-to-use templates for creating new assessments

## Framework Components

### 📋 Schema Specification
- **File**: `schemas/schema-specification.md`
- **Purpose**: Complete v2.0 format documentation with migration guidelines
- **Key Features**: 
  - Standardized property naming
  - Consistent resource and action formats
  - Support for both "levels" and "options" types
  - Backward compatibility guidelines

### 🔄 Migration Tool
- **File**: `schema-migrator.js`
- **Purpose**: Convert existing v1.0 schemas to standardized v2.0 format
- **Features**:
  - Auto-detection of schema type (levels vs options)
  - Batch migration capabilities
  - Comprehensive normalization of properties
  - Metadata enhancement

### ✅ Validation System
- **File**: `schema-validator.js`
- **Purpose**: Validate schemas against v2.0 specification
- **Features**:
  - Complete schema structure validation
  - Error and warning reporting
  - Completeness scoring
  - Batch validation support

### 📄 Templates

#### Levels Template
- **File**: `templates/levels-template.json`
- **Type**: Skill-based assessments (GitHub Skills pattern)
- **Structure**: 3 sections with 4 progressive skill levels each
- **Use Case**: Technology skills, competency assessments

#### Options Template  
- **File**: `templates/options-template.json`
- **Type**: Organizational maturity assessments (COE pattern)
- **Structure**: Multiple sections with choice-based questions
- **Use Case**: Organizational readiness, process maturity

## Quick Start

### 1. Migrate Existing Assessment
```javascript
const migrator = require('./schema-migrator');

// Auto-detect and migrate
const upgradedSchema = migrator.migrateToV2(existingSchema);

// Specify type explicitly
const levelSchema = migrator.migrateToV2(githubSkillsSchema, 'levels');
const optionSchema = migrator.migrateToV2(coeSchema, 'options');
```

### 2. Validate Schema
```javascript
const validator = require('./schema-validator');

const result = validator.validateSchema(schema);
if (!result.isValid) {
  console.log('Errors:', result.errors);
  console.log('Warnings:', result.warnings);
}
console.log('Completeness:', result.summary.completenessScore + '%');
```

### 3. Create New Assessment
```javascript
// Copy template
const template = require('./templates/levels-template.json');

// Customize metadata
template.metadata.name = 'My New Assessment';
template.metadata.description = 'Custom assessment description';
template.metadata.tags = ['custom', 'new'];

// Modify sections as needed
// Save as new assessment file
```

### 4. Batch Operations
```javascript
// Migrate multiple assessments
const results = await migrator.batchMigrate('./old-assessments', './new-assessments');

// Validate multiple schemas
const validation = validator.validateBatch([schema1, schema2, schema3]);
```

## Schema Types

### 📈 Levels Type
**Best for**: Skill assessments, competency evaluations, progressive learning paths

**Structure**:
```json
{
  "sections": {
    "section_key": {
      "type": "levels",
      "levels": {
        "level_100": { "value": 100, "description": "...", ... },
        "level_200": { "value": 200, "description": "...", ... },
        "level_300": { "value": 300, "description": "...", ... },
        "level_400": { "value": 400, "description": "...", ... }
      }
    }
  }
}
```

### 🎯 Options Type
**Best for**: Organizational assessments, process maturity, multiple choice evaluations

**Structure**:
```json
{
  "sections": {
    "section_key": {
      "type": "options",
      "items": {
        "item_key": {
          "options": [
            { "value": 1, "title": "...", "description": "...", ... },
            { "value": 2, "title": "...", "description": "...", ... }
          ]
        }
      }
    }
  }
}
```

## Integration with Milepost

### Controller Updates Required
Controllers need updates to handle v2.0 format while maintaining v1.0 compatibility:

1. **Schema Loading**: Detect version and use appropriate parsing logic
2. **UI Rendering**: Template logic for both formats
3. **Answer Processing**: Handle both simple (value) and complex (nested) structures

### Template Updates Required
Assessment templates need conditional logic:

```html
<!-- v2.0 levels format -->
<div ng-if="assessment.version === 2 && section.type === 'levels'">
  <div ng-repeat="(levelKey, level) in section.levels">
    <!-- level content -->
  </div>
</div>

<!-- v2.0 options format -->
<div ng-if="assessment.version === 2 && section.type === 'options'">
  <div ng-repeat="(itemKey, item) in section.items">
    <!-- options content -->
  </div>
</div>

<!-- v1.0 fallback -->
<div ng-if="!assessment.version || assessment.version === 1">
  <!-- legacy content -->
</div>
```

## Testing Framework

### Demo Script
Run `node demo-standardization.js` to see the framework in action:
- Migrates example v1.0 schemas
- Validates results
- Shows batch processing
- Generates example files

### Validation Testing
```javascript
// Test individual schema
const result = validator.validateSchema(schema);

// Test completeness scoring
console.log('Schema completeness:', result.summary.completenessScore);

// Test batch validation
const batchResult = validator.validateBatch(schemas);
```

## Best Practices

### Creating New Assessments
1. **Start with Templates**: Use provided templates as base
2. **Validate Early**: Run validation during development
3. **Complete Metadata**: Include all optional metadata fields
4. **Rich Resources**: Provide comprehensive resources with proper types
5. **Clear Actions**: Write specific, actionable suggested actions

### Migration Strategy
1. **Backup First**: Always backup original schemas
2. **Test Migration**: Validate migrated schemas thoroughly
3. **Gradual Rollout**: Update assessments progressively
4. **Maintain Compatibility**: Keep v1.0 support during transition

### Quality Assurance
1. **Zero Errors**: All schemas must pass validation without errors
2. **Minimize Warnings**: Address validation warnings for completeness
3. **Test UI Integration**: Verify migrated schemas work in templates
4. **Performance Check**: Ensure migration doesn't impact load times

## File Organization

```
common/
├── STANDARDIZATION_README.md          # This documentation
├── schema-migrator.js                 # Migration utility
├── schema-validator.js                # Validation utility
├── demo-standardization.js            # Demo and testing script
├── schemas/
│   └── schema-specification.md        # v2.0 format specification
├── templates/
│   ├── levels-template.json          # Skills assessment template
│   └── options-template.json         # Organizational assessment template
└── examples/                         # Generated examples (created by demo)
    ├── migrated-github-skills-v2.json
    └── migrated-coe-v2.json
```

## Support and Maintenance

### Adding New Assessment Types
1. Update `schema-specification.md` with new type definition
2. Add validation rules in `schema-validator.js`
3. Create new template in `templates/` directory
4. Update migration logic if needed

### Extending Validation
1. Add new validation rules to `schema-validator.js`
2. Update allowed values arrays (types, resource types, etc.)
3. Add new warning categories for best practices
4. Test with existing schemas

### Performance Optimization
- Use schema caching for frequently accessed assessments
- Implement lazy validation for large batch operations
- Consider schema pre-compilation for production

---

This framework provides a solid foundation for assessment standardization while maintaining flexibility for future enhancements. The tools are designed to be used independently or together as part of a comprehensive migration strategy.
