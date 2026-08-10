# CI quality workflow map (#461 / AUDIT-019)

## Intentional split (not pure duplication)

| Workflow | Role | Triggers |
|----------|------|----------|
| `01-ci.yml` | PR **required** fast path: ESLint, typecheck, dependency/security, React build, secret scan | pull_request / push |
| `04-lint.yml` | Deeper/extra lint lane (optional/scheduled or path filters) | as configured |
| `02-test.yml` | Unit/integration tests + coverage artifacts | CI chain / dispatch |
| `05-e2e.yml` | Playwright e2e | after app up |

Shared composites/actions under `.github/actions/` should be preferred for identical steps.

## Consolidation rule

1. **Required PR gate stays in `01-ci`** — branch protection names must remain stable.
2. Do **not** copy ESLint/typecheck config into other workflows; invoke the same npm scripts (`npm run lint`, `npm run typecheck`) from `app/` / `app/client`.
3. New quality checks: add to `01-ci` if required for merge; otherwise optional workflow.
4. Avoid a third copy of the same step without extracting a composite action.

## Follow-up (optional)

- Extract `eslint-typecheck` composite if `04-lint` and `01-ci` drift.
- Keep artifact retention per [ARTIFACT_RETENTION.md](./ARTIFACT_RETENTION.md).
