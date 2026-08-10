# Post-deployment validation chain (#453 / AUDIT-011)

## Goal

Deployments are not "done" until the target environment passes functional health checks. Promotion to the next lane requires a green validation job.

## Chain

```text
Deploy (21a zip | 32 ACA | 31 App Service container)
  → inline post-health probe (deploy-observability, fail_on_unhealthy=true)
  → job: validate → workflow_call 36-health-check
       → HTTP readiness poll
       → critical endpoints (/ , /api/environment, /api/assessment-types/available or /health)
       → performance smoke
```

## Workflows

| Workflow | Deploy job | Validation |
|----------|------------|------------|
| `32-release-aca-container.yml` | `deploy` | `validate` calls `36-health-check.yml` |
| `21a-deploy-appservice-zip.yml` | `deploy` | `validate` calls `36-health-check.yml` |
| `36-health-check.yml` | n/a | `workflow_call` + `workflow_dispatch` |

## Required environment secrets/vars

| Name | Used for URL resolution (first match) |
|------|----------------------------------------|
| `DEPLOYMENT_URL` | Preferred full URL |
| `ACA_APP_HOSTNAME` | Prefixed with `https://` when needed |
| `APP_SERVICE_URL` | App Service base URL |

## Manual re-check

```bash
gh workflow run "36 - Post-Deployment Health Check" -f environment=dev
```

## Optional load test

`40-run-load-test.yml` remains scheduled/manual. Run before prod promotion when capacity risk is material; not blocking every deploy.

## Definition of ready for promotion

- [ ] Deploy job succeeded
- [ ] `validate` / 36-health-check succeeded
- [ ] No open Sev1/Sev2 for the lane
- [ ] (prod) environment protection + reviewers satisfied

## Optional load test (#462)

See [LOAD_TEST_PROMOTION.md](./LOAD_TEST_PROMOTION.md). Workflow `40-run-load-test` supports `workflow_call` for staging smoke/load before prod.
