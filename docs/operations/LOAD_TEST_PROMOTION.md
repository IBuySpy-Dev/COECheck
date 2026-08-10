# Load testing in the promotion chain (#462 / AUDIT-020)

## Policy

Load testing is **optional** before prod promotion for perf-sensitive changes. It is **not** a hard required status check (solo-dev velocity + Azure Load Testing cost).

## How to run

| Mode | How |
|------|-----|
| Manual | Actions → **40 - Run Azure Load Test** → environment + profile |
| Callable | `workflow_call` inputs: `environment`, `profile` (default `smoke`), `target_url` |
| Profiles | `smoke` (~30s), `load`, `stress`, `soak` |

Workflow: `.github/workflows/40-run-load-test.yml`  
Job uses `continue-on-error: true` so advisory results do not block the caller unless the caller adds a hard gate.

## Recommended promotion usage

1. Deploy to **staging/dev** via normal ACA/zip path.
2. Post-deploy health ([POST_DEPLOY_VALIDATION.md](./POST_DEPLOY_VALIDATION.md)).
3. For perf-sensitive PRs: run **40** with `profile=smoke` or `load` against the staging URL.
4. Attach run URL on the release PR / issue before prod.
5. Prod deploy remains environment-protected (`prod` reviewers).

## Hard gate (optional later)

Set `continue-on-error: false` and add a required job on a `release/*` workflow when the team wants fail-closed perf SLOs.
