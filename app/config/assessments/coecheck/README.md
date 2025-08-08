# COECheck File Organization

## Overview
The COECheck assessment files have been reorganized into a logical folder structure based on the Center of Excellence (COE) assessment framework.

## New Folder Structure

```
config/documents/coecheck/
├── ui/                     # User Interface Definitions
│   ├── admin-ui.json
│   ├── assessment-print-ui.json
│   ├── assessment-review-ui.json
│   ├── group-edit-modal-ui.json
│   ├── group-new-modal-ui.json
│   ├── group-ui.json
│   ├── groups-ui.json
│   ├── help-ui.json
│   ├── home-ui.json
│   ├── login-ui.json
│   ├── new-assessment-ui.json
│   ├── topnav-ui.json
│   └── ui_definitions.json
├── schemas/                # JSON Schema Definitions
│   ├── dev_schema.json
│   ├── rubric-schema.json
│   └── schema.json
├── data/                   # Assessment and Group Data
│   ├── assessments.json
│   └── groups.json
└── rubrics/               # Assessment Rubrics and Scoring
    └── skilling_plan.json
```

## Purpose of Each Folder

### `/ui/` - User Interface Definitions
Contains JSON files that define the Dynamic UI components for each page and modal in the application. These files control:
- Page titles and descriptions
- Form field configurations
- Button labels and help text
- Navigation elements
- Modal content

### `/schemas/` - JSON Schema Definitions  
Contains validation schemas for the assessment data structures:
- `schema.json` - Main assessment rubric schema
- `rubric-schema.json` - Schema definition for rubric structure
- `dev_schema.json` - Development/testing schema variants

### `/data/` - Assessment and Group Data
Contains the actual data files used by the application:
- `assessments.json` - Historical assessment data and results
- `groups.json` - Organization group definitions and membership

### `/rubrics/` - Assessment Rubrics and Scoring
Contains rubric definitions and scoring methodologies:
- `skilling_plan.json` - Skills assessment and development planning rubrics

## Code Changes Made

### Routes Updated
The following route files have been updated to reference the new paths:

**`routes/ui.js`**
- Updated all UI file paths to use `../config/documents/coecheck/ui/`

**`routes/dev-routes.js`**  
- Updated assessments.json path to `../config/documents/coecheck/data/`
- Updated groups.json path to `../config/documents/coecheck/data/`
- Updated schema.json path to `../config/documents/coecheck/schemas/`

### Backward Compatibility
The Dynamic UI system maintains backward compatibility through:
1. Fallback mechanisms in the route handlers
2. Multiple path checking (config documents → public app directories)
3. Comprehensive error handling

## Benefits of New Structure

1. **Logical Organization** - Files are grouped by purpose and function
2. **Easier Maintenance** - Related files are co-located
3. **Scalability** - Structure supports adding new assessment types
4. **Clear Separation** - UI, data, and schema concerns are separated
5. **Development Workflow** - Easier to locate and modify specific components

## Future Considerations

This structure prepares the application for:
- Multiple assessment types (beyond COE)
- Assessment versioning and history
- Modular UI component development
- Schema evolution and migration
- Multi-tenant assessment frameworks

## Migration Notes

All existing functionality remains intact. The file reorganization is transparent to end users and maintains all current assessment capabilities while providing a foundation for future enhancements.
