---
description: Add a new assessment type to NextRung with schema, UI definitions, scoring, and tests
---

# New Assessment Type

Create a new assessment type for NextRung following the established patterns.

## Context

- Assessment schemas live at `app/config/assessment-types/{type}/schemas/schema.json`
- UI definitions live at `app/config/assessment-types/{type}/ui/`
- Shared UI components are in `app/config/assessment-common/ui/`
- Two scoring systems exist: Traditional (1-4 scale) and L0-L400 (100/200/300/400, normalized to 0-4)
- Server-side scoring: `calculateScores()` in `app/routes/assessment-instances.js`
- All 8 existing types follow the same schema patterns

## Steps

1. Create the assessment type directory: `app/config/assessment-types/{new-type}/`
2. Create `schemas/schema.json` following existing patterns (flat questions for skills, nested sections for COE-style)
3. Create UI definition files: `home-ui.json`, `assessment-ui.json`, `review-ui.json`
4. Register the type in the assessment routing/factory
5. Add unit tests for scoring calculations
6. Add schema validation tests to `tests/unit/scoring-calculations.test.js`
7. Verify RBAC: reader role should NOT see assessment creation options

## Security

- NEVER include real Azure resource names, IDs, or endpoints in test data
- Use placeholder values for any mock data
