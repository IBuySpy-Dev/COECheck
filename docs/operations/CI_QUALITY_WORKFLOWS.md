# CI quality workflow map (#461 / AUDIT-019)

## Intentional split (not pure duplication)

| Workflow | Role | Triggers |
|----------|------|----------|
| `01-ci.yml` | Required fast path: coverage-ratchet policy, dependency/security, React build, secret scan | push / merge_group / workflow_dispatch |
| `04-lint.yml` | Extra lint lane for internal branch validation | push / merge_group / workflow_dispatch |
| `02-test.yml` | Unit/integration tests + coverage artifacts | CI chain / dispatch |
| `05-e2e.yml` | Playwright e2e | after app up |

Shared composites/actions under `.github/actions/` should be preferred for identical steps.

## Consolidation rule

1. **Required merge gate stays in `01-ci`** — branch protection names must remain stable.
2. Do **not** copy ESLint/typecheck config into other workflows; invoke the same npm scripts (`npm run lint`, `npm run typecheck`) from `app/` / `app/client`.
3. New quality checks: add to `01-ci` if required for merge; otherwise optional workflow.
4. Avoid a third copy of the same step without extracting a composite action.

## Trusted workflow approval matrix (#743)

| Lane | Workflows | Approval model |
|------|-----------|----------------|
| Low-risk CI on internal branches | `01-ci.yml`, `04-lint.yml` | Auto-run on branch `push`/`merge_group` so trusted Copilot branches validate the head SHA without a PR approval deadlock |
| Metadata-only PR automation | `00-auto-merge-queue.yml`, `agent-code-review.yml`, `agent-security-review.yml` | Auto-run on `pull_request_target`; these workflows operate on PR metadata only and must not check out PR code |
| High-risk deploy/apply | `11-infra-apply.yml`, `13-infra-apply-ai.yml`, `15-edge-apply.yml`, `21a-deploy-appservice-zip.yml`, `21b-start-swap-appservice.yml`, `22-release-static-site.yml`, `31-release-appservice-container.yml`, `32-release-aca-container.yml`, `33-seed-cosmos.yml`, `40-run-load-test.yml`, `45-chaos-lite-restart-app.yml` | Keep human/environment approval gates per `docs/operations/DEPLOYMENT_LANES.md`; do not relax for Copilot PRs |

## Follow-up (optional)

- Extract `eslint-typecheck` composite if `04-lint` and `01-ci` drift.
- Keep artifact retention per [ARTIFACT_RETENTION.md](./ARTIFACT_RETENTION.md).
