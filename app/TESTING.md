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

Both backend and frontend share the same thresholds:

| Metric     | Target |
|------------|--------|
| Statements | 60%    |
| Branches   | 50%    |
| Functions  | 60%    |
| Lines      | 60%    |

These thresholds are **enforced locally** when running with `--coverage` but are **report-only in CI** to avoid blocking PRs while coverage ramps up.

## CI Integration

The GitHub Actions workflow (`.github/workflows/01-ci.yml`) runs:

1. **Backend unit tests** — `npm run test:coverage` (with coverage reporting)
2. **Frontend unit tests** — `npm run test` + `npm run test:coverage` (report only)
3. **E2E tests** — Playwright against a local dev server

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
