# COECheck Assessment Schema Specification v2.0

## Overview
This document defines the standardized schema format for all COECheck assessments. The new format normalizes the differences between existing schemas and provides a consistent, extensible structure for creating new assessments.

## Schema Structure

### Root Schema
```json
{
  "version": 2,
  "metadata": {
    "name": "Assessment Display Name",
    "description": "Detailed assessment description",
    "type": "levels|options",
    "created": "ISO 8601 date string",
    "creator": "creator@email.com",
    "tags": ["tag1", "tag2"],
    "estimatedTime": "15-30 minutes",
    "difficulty": "beginner|intermediate|advanced"
  },
  "sections": {
    "section_key": {
      "name": "Section Display Name",
      "description": "Section description",
      "type": "levels|options",
      "weight": 1.0,
      "items": {
        // Content varies by type - see below
      }
    }
  }
}
```

### Section Types

#### 1. Levels Type (Simple Assessment)
For assessments with progressive skill levels (like GitHub Skills):

```json
"items": {
  "level_100": {
    "value": 100,
    "title": "Beginner Level",
    "description": "I have never used this technology",
    "suggestedActions": [
      "Complete basic training course",
      "Practice with simple examples"
    ],
    "resources": [
      {
        "title": "Getting Started Guide",
        "url": "https://example.com/guide",
        "type": "documentation"
      }
    ]
  },
  "level_200": {
    "value": 200,
    "title": "Basic Level", 
    "description": "I have completed basic training and can perform simple tasks",
    "suggestedActions": [...],
    "resources": [...]
  },
  "level_300": {
    "value": 300,
    "title": "Intermediate Level",
    "description": "I can build and deploy projects using this technology",
    "suggestedActions": [...],
    "resources": [...]
  },
  "level_400": {
    "value": 400,
    "title": "Advanced Level", 
    "description": "I can design enterprise-scale solutions and mentor others",
    "suggestedActions": [...],
    "resources": [...]
  }
}
```

#### 2. Options Type (Complex Assessment)
For assessments with multiple choice options per category (like COE):

```json
"items": {
  "group_name": {
    "name": "Group Display Name",
    "description": "Group description",
    "options": [
      {
        "value": 1,
        "title": "Option 1",
        "description": "Detailed description of this option",
        "suggestedActions": [
          "Action item 1",
          "Action item 2"
        ],
        "resources": [
          {
            "title": "Resource Name",
            "url": "https://example.com",
            "type": "documentation|training|tool"
          }
        ]
      },
      {
        "value": 2,
        "title": "Option 2", 
        "description": "Description of option 2",
        "suggestedActions": [...],
        "resources": [...]
      }
    ]
  }
}
```

## Standardized Properties

### Required Properties
- `version`: Schema version number
- `metadata.name`: Human-readable assessment name
- `metadata.type`: "levels" or "options"
- `sections`: Object containing assessment sections

### Standardized Resource Format
All resources must use this format:
```json
{
  "title": "Resource display name",
  "url": "https://example.com",
  "type": "documentation|training|tool|video|article"
}
```

### Standardized Action Format
All suggested actions are simple strings:
```json
"suggestedActions": [
  "Complete the basic training course",
  "Practice with sample projects",
  "Join the community forum"
]
```

## Migration Guidelines

### From GitHub Skills Schema (v1)
- Add metadata section
- Rename `suggestedActions` arrays to use consistent format
- Convert resource strings to objects with title/url/type
- Add section type and weight properties

### From COE Schema (v1) 
- Add metadata section
- Standardize `suggested` to `suggestedActions` 
- Ensure resource objects have consistent title/url/type format
- Restructure nested groups to use "options" pattern

## Validation Rules

1. Schema version must be 2 or higher
2. All sections must have a type ("levels" or "options")
3. Level-based sections must have level_100, level_200, level_300, level_400
4. Options-based sections must have at least one group with options array
5. All resources must have title, url, and type properties
6. All values must be numeric and unique within their section
7. Section weights should sum to reasonable totals (suggest sum = number of sections)

## Example Usage

See the template files in `/common/templates/` for complete examples of both assessment types.
