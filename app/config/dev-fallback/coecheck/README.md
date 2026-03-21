# Milepost Development Fallback Data

This directory contains development fallback data for Milepost when running in development mode or when database connections are unavailable.

## Purpose

The `dev-fallback` folder serves as a reliable data source during:
- Development and testing
- Local development without database connectivity
- Fallback scenarios when Azure Cosmos DB is unavailable
- CI/CD pipeline testing

## Structure

```
dev-fallback/
├── coecheck/
│   ├── data/                    # JSON data files for development
│   │   ├── assessments.json     # Sample assessments
│   │   ├── groups.json          # Sample groups
│   │   └── assessment-types.json # Available assessment types
│   └── README.md               # This file
└── fallback-ui/                # UI definitions for fallback scenarios
    ├── *.json                  # UI configuration files
    └── ui_definitions.json     # Page and component mappings
```

## Data Files

- **assessments.json**: Sample assessment data for testing
- **groups.json**: Sample group/organization data
- **assessment-types.json**: Configuration for available assessment types

## Usage

This data is automatically loaded by `dev-routes.js` when the application runs in development mode (`NODE_ENV=development`) or when database connections fail.

## Maintenance

Keep this data synchronized with production schema changes to ensure consistent testing and development experiences.
