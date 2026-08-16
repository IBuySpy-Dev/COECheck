# Testing Guide — COECheck

## Quick Start

All commands assume you are in the `app/` directory unless noted otherwise.

```bash
cd app

# Backend unit tests
npm test

# Backend tests with coverage
npm run test:coverage

# Frontend unit tests
cd client && npm test

# Frontend tests with coverage
cd client && npm run test:coverage

# E2E tests (Playwright)
npm run test:e2e
```

## Test Directory Structure

```
COECheck/
├── tests/                        # Backend tests (Jest)
│   ├── config/                   # Test setup & helpers
│   │   └── setup.js
│   ├── unit/                     # Unit tests
│   └── integration/              # Integration tests
├── app/
│   ├── jest.config.js            # Backend Jest configuration
│   └── client/
│       ├── tests/                # Frontend tests
│       │   ├── unit/             # Vitest unit tests
│       │   ├── e2e/              # Playwright E2E tests
│       │   └── setup.ts          # Vitest setup
│       ├── vite.config.ts        # Vitest configuration (test section)
│       └── playwright.config.ts  # Playwright configuration
└── test-results/                 # Generated coverage & reports
    ├── backend-coverage/         # Jest coverage output
    └── frontend-coverage/        # Vitest coverage output
```

## File Naming Conventions

| Layer    | Pattern                    | Example                        |
|----------|----------------------------|--------------------------------|
| Backend  | `*.test.js`                | `auth.test.js`                 |
| Frontend | `*.test.ts` / `*.test.tsx` | `Dashboard.test.tsx`           |
| E2E      | `*.spec.ts`                | `navigation.spec.ts`           |

## Coverage Reporting

Coverage is **off by default** and enabled via CLI flags to keep local test runs fast.

### Backend (Jest)

```bash
cd app
npx jest --coverage
```

Reports are written to `test-results/backend-coverage/` in `text`, `text-summary`, and `lcov` formats.

### Frontend (Vitest)

```bash
cd app/client
npx vitest run --coverage
```

Reports are written to `test-results/frontend-coverage/` in `text`, `text-summary`, and `lcov` formats.

## Coverage Targets

Frontend Vitest thresholds (`app/client/config/coverage-thresholds.json`):

| Metric     | Target |
|------------|--------|
| Statements | 50%    |
| Branches   | 40%    |
| Functions  | 45%    |
| Lines      | 50%    |

Backend Jest currently reports coverage without hard thresholds in `app/jest.config.js`.

## Coverage Ratchet Policy (Issue #737)

`01-ci.yml` now runs `scripts/ci/check-coverage-threshold-ratchet.js` to block risky threshold jumps.

- **Cadence**: once per sprint
- **Default limit**: max `+2` points per metric per ratchet step
- **Baseline source**: `app/config/testing/coverage-threshold-ratchet-policy.json`
- **PR protection**: baseline values are loaded from the PR base branch (`origin/<base-ref>`), so changing baseline + thresholds together is blocked
- **Baseline edits**: modifying policy baseline/target mapping in the same PR fails unless explicitly approved
- **Explicit override**: add PR label `coverage-ratchet-override` (or set `COVERAGE_RATCHET_OVERRIDE_APPROVED=true` for controlled automation)
- **Label is read live**: the CI job queries current PR labels via `gh`, so applying the label and re-running the failed job takes effect without an extra commit
- **First adoption**: the initial PR that introduces the baseline policy file fails by design, because no baseline exists on the base branch yet. Apply the override label once to approve that bootstrap, then re-run.

This keeps threshold updates incremental so CI/test/deploy lanes stay stable while coverage ramps up.

## CI Integration

The CI workflow chain runs:

1. **`01-ci.yml`** — coverage ratchet policy check, dependency/security checks, React build, secret scan
2. **`02-test.yml`** — backend + frontend unit tests with coverage artifacts
3. **`05-e2e.yml`** — Playwright E2E against a local dev server

Coverage artifacts are uploaded and retained for 7 days.

## E2E Tests (Playwright)

```bash
# Run all E2E tests
cd app && npm run test:e2e

# Run with UI mode
npm run test:e2e:ui

# Run headed (visible browser)
npm run test:e2e:headed
```

E2E tests run against a local Node.js server in development mode with mock authentication.
