# Assessment Structure Generation Guide

This guide explains how to generate assessment and UI structures for different skill types based on their respective skilling plans.

## Overview

The Milepost system supports multiple assessment types based on different skill domains:

- **appseskills**: Application Solutions Engineering Skills
- **dataseskills**: Data Solutions Engineering Skills  
- **infraeskills**: Infrastructure Solutions Engineering Skills
- **semanagerskills**: Solutions Engineering Manager Skills
- **ghskills**: GitHub Skills (already implemented)

Each assessment type follows a standardized structure with schemas and UI definitions.

## Assessment Structure Pattern

Each assessment folder should contain:

```
{assessment-type}/
├── schemas/
│   └── schema.json          # Assessment schema with skill levels
├── ui/
│   ├── new-assessment-ui.json       # New assessment form UI
│   ├── assessment-ui.json           # Assessment taking UI
│   ├── results-ui.json             # Results display UI
│   ├── assessment-review-ui.json   # Review/retake UI
│   └── assessment-print-ui.json    # Print-friendly UI
├── data/
│   └── {type}_goals.md             # Skill development goals
└── {type}_skilling_plan.json       # Original skilling plan (source)
```

## Schema Structure (v1.0 Format)

Based on the GitHub Skills pattern, each schema follows this structure:

```json
{
  "version": 1,
  "values": {
    "skill_category_key": {
      "name": "Human Readable Category Name",
      "description": "Description of what this category covers",
      "level_100": {
        "value": 100,
        "description": "Beginner level description",
        "suggestedActions": ["Action 1", "Action 2", "Action 3"],
        "resources": ["URL 1", "URL 2", "URL 3"]
      },
      "level_200": {
        "value": 200,
        "description": "Intermediate level description", 
        "suggestedActions": ["Action 1", "Action 2", "Action 3"],
        "resources": ["URL 1", "URL 2", "URL 3"]
      },
      "level_300": {
        "value": 300,
        "description": "Advanced level description",
        "suggestedActions": ["Action 1", "Action 2", "Action 3"],
        "resources": ["URL 1", "URL 2", "URL 3"]
      },
      "level_400": {
        "value": 400,
        "description": "Expert level description",
        "suggestedActions": ["Action 1", "Action 2", "Action 3"],
        "resources": ["URL 1", "URL 2", "URL 3"]
      }
    }
  }
}
```

## Transformation Process

The transformation from skilling plans to assessment schemas involves:

### 1. Category Mapping
- Each `category_name` from the skilling plan becomes a skill category in the schema
- Category names are converted to snake_case for keys (e.g., "Azure Application Platform & AI Apps" → "azure_application_platform_ai_apps")

### 2. Level Generation
- **Level 100**: Basic awareness/beginner level based on foundational actions
- **Level 200**: Functional knowledge with guided experience  
- **Level 300**: Proficient implementation and customer-facing capabilities
- **Level 400**: Expert level with teaching/mentoring capabilities

### 3. Action Distribution
- Actions from skilling plans are distributed across levels based on complexity
- Customer-facing activities typically map to Level 300+
- Advanced optimization and mentoring activities map to Level 400

### 4. Resource Extraction
- Resources from the skilling plan are distributed across appropriate levels
- Additional learning resources are added for progressive skill development

## UI Structure Patterns

### New Assessment UI
```json
{
  "title": "New {Assessment Type} Assessment",
  "subtitle": "Start your skills evaluation",
  "description": "Begin a new {Assessment Type} Assessment to evaluate your expertise and receive personalized development recommendations.",
  "form": {
    "title": "Assessment Information",
    "fields": [...]
  },
  "instructions": {...},
  "buttons": {...}
}
```

### Assessment Taking UI
```json
{
  "title": "{Assessment Type} Skills Assessment",
  "subtitle": "Evaluate your current skill level",
  "description": "Please select your current level for each skill area...",
  "levels": {
    "level_100": "Foundational",
    "level_200": "Functional", 
    "level_300": "Proficient",
    "level_400": "Expert"
  },
  "instructions": {...},
  "navigation": {...}
}
```

## Naming Conventions

### Assessment Types
- **appseskills**: Apps SE (Application Solutions Engineering)
- **dataseskills**: Data SE (Data Solutions Engineering)  
- **infraeskills**: Infra SE (Infrastructure Solutions Engineering)
- **semanagerskills**: SE Manager (Solutions Engineering Manager)

### File Naming
- Schema files: `schema.json`
- UI files: `{purpose}-ui.json` (e.g., `new-assessment-ui.json`)
- Goals files: `{type}_goals.md` (e.g., `appseskills_goals.md`)

### Key Naming
- Skill categories use snake_case derived from category names
- Remove special characters, convert spaces to underscores
- Keep keys descriptive but concise

## Level Descriptions Framework

### Level 100 (Foundational)
- "I have basic awareness of..."
- "I understand the concepts of..."
- "I have completed introductory training on..."

### Level 200 (Functional)
- "I have hands-on experience with..."
- "I can implement basic solutions using..."
- "I have successfully completed projects involving..."

### Level 300 (Proficient)
- "I have extensive experience and can guide customers..."
- "I can design and implement complex solutions..."
- "I regularly work with customers to..."

### Level 400 (Expert)
- "I am recognized as an expert and mentor others..."
- "I contribute to industry standards and best practices..."
- "I lead complex transformations and strategic initiatives..."

## Generation Process

1. **Read Skilling Plan**: Parse the source skilling plan JSON
2. **Extract Categories**: Identify unique categories and their actions
3. **Generate Schema**: Create v1.0 schema with levels mapped from actions
4. **Create UI Definitions**: Generate all required UI JSON files
5. **Write Goals Document**: Create markdown file with skill development goals
6. **Validate Structure**: Ensure all files follow the established patterns

## Quality Assurance

Before finalizing generated assessments:

1. **Schema Validation**: Ensure all required fields are present
2. **UI Consistency**: Verify UI files follow established patterns
3. **Content Review**: Check that level descriptions are progressive and logical
4. **Resource Validation**: Ensure all URLs and resources are accessible
5. **Language Consistency**: Maintain consistent terminology across files

## Integration with COECheck

Generated assessments integrate with the COECheck system through:

1. **Route Configuration**: Update routing to include new assessment types
2. **Controller Logic**: Ensure controllers can load the new schemas
3. **UI Templates**: Verify templates work with the new UI definitions
4. **Testing**: Run tests to ensure new assessments function correctly

## Future Enhancements

Consider these enhancements for future iterations:

1. **v2.0 Migration**: Upgrade to standardized v2.0 schema format
2. **Dynamic Categories**: Support for dynamically loaded skill categories
3. **Personalized Paths**: Tailored learning paths based on role and experience
4. **Progress Tracking**: Enhanced progress tracking and skill development analytics

---

This README provides the foundation for generating consistent, high-quality assessment structures across all skill domains in the COECheck system.
