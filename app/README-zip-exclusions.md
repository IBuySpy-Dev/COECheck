# Zip Exclusion Patterns

This directory contains the shared zip exclusion patterns used across multiple GitHub Actions workflows to ensure consistent deployment packaging.

## Files

- **`zip-exclude.txt`** - Contains exclusion patterns for zip command used by workflows

## Usage in Workflows

Use the shared exclusion file in your zip commands:

```bash
zip -r app.zip . -x@zip-exclude.txt
```

## Current Exclusion Patterns

- `tests/*` - Exclude test directories and files
- `*.map` - Exclude source map files
- `node_modules/.cache/*` - Exclude npm cache files
- `node_modules/*/test/*` - Exclude test directories in node modules
- `node_modules/*/tests/*` - Exclude tests directories in node modules

## Workflows Using This Pattern

- **20-build-zip.yml** - Builds application zip for deployment
- **deploy-app-service-direct.yml** - Direct deployment to App Service

## Adding New Exclusion Patterns

1. Edit `app/zip-exclude.txt`
2. Test the pattern using the test script: `./scripts/test-zip-exclusions.sh`
3. Document the new pattern in this README

## Testing

Run the validation test script to ensure exclusion patterns work correctly:

```bash
./scripts/test-zip-exclusions.sh
```

This script creates a test zip file and verifies that:
- Excluded patterns are not included in the zip
- Important application files are still included
- The zip creation process works without errors

## Benefits

- **DRY Principle**: Single source of truth for exclusion patterns
- **Consistency**: All workflows use identical patterns
- **Maintainability**: Easy to add/modify patterns across all workflows
- **Reduced Errors**: Less chance of pattern inconsistencies between deployments