# Operator runbooks index (#458 / AUDIT-016)

Single entry point for platform operators. Product UX runbooks are out of scope.

## Start here

| Situation | Runbook |
|-----------|---------|
| Deploy / promote environments | [DEPLOYMENT_LANES.md](./DEPLOYMENT_LANES.md) |
| Full platform ops (architecture, seed, empty-state) | [PLATFORM_RUNBOOK.md](./PLATFORM_RUNBOOK.md) |
| Post-deploy health / promotion gate | [POST_DEPLOY_VALIDATION.md](./POST_DEPLOY_VALIDATION.md) |
| Login / auth failures | [LOGIN_FAILURE_RUNBOOK.md](./LOGIN_FAILURE_RUNBOOK.md) |
| Observability / App Insights | [OBSERVABILITY.md](./OBSERVABILITY.md) |
| Artifact storage growth | [ARTIFACT_RETENTION.md](./ARTIFACT_RETENTION.md) |
| Container CVE gate | [CONTAINER_IMAGE_SCANNING.md](./CONTAINER_IMAGE_SCANNING.md) |
| Credential rotation | [CREDENTIAL_ROTATION.md](./CREDENTIAL_ROTATION.md) |
| CI merge lane rescue | [REPO_RESCUE_PLAN.md](./REPO_RESCUE_PLAN.md) |
| Env platform plan | [ENVIRONMENT_PLATFORM_PLAN.md](./ENVIRONMENT_PLATFORM_PLAN.md) |

## Deploy procedures (summary)

1. **Platform infra:** `10-infra-plan` → `11-infra-apply` (OIDC).
2. **Edge (if used):** `14-edge-plan` → `15-edge-apply` after platform outputs exist.
3. **API container (primary):** `03`/`30` build → `32-release-aca-container` → validate job (`36-health-check`).
4. **Zip legacy:** `20-build-zip` → `21a-deploy-appservice-zip` → validate.
5. **Cosmos seed:** `33-seed-cosmos` (ACA Job + MI) — never laptop/keys.

## Rollback procedures (summary)

| Path | Rollback |
|------|----------|
| ACA | Redeploy previous **git SHA** image tag via `32` (`image_tag=<prior sha>`). Front Door/traffic stay on hostname. |
| App Service zip | Redeploy prior artifact from known `BUILD_RUN_ID` / zip SHA via `21a` (fail-closed artifact). |
| Terraform | `terraform plan` toward last known good commit; avoid state rm without backup. |
| Bad secret | Follow [CREDENTIAL_ROTATION.md](./CREDENTIAL_ROTATION.md) dual-publish then revoke. |

## Health check interpretation

| Probe | Expect | On failure |
|-------|--------|------------|
| `GET /health` | HTTP 200 | Check ACA revision / App Service logs; App Insights failures |
| Post-deploy validate job | green | See workflow summary + `deploy.observe` correlationId |
| Login | token + home | [LOGIN_FAILURE_RUNBOOK.md](./LOGIN_FAILURE_RUNBOOK.md) |

## Common failure modes

| Symptom | Likely cause | Action |
|---------|--------------|--------|
| OIDC login failed | Wrong `AZURE_CLIENT_ID` / FIC subject | Re-sync secrets from TF; check federated credential subjects |
| ACR push denied | Missing AcrPush on deploy SP | TF role assignment; no admin user |
| Health 000/timeout | Cold start / wrong hostname | Confirm `ACA_APP_HOSTNAME` / `DEPLOYMENT_URL`; retry probe |
| TF empty-state guard | Wrong `TF_STATE_KEY` | Align state key; do not greenfield apply |
| Required checks "expected" | Branch protection check name drift | Align names in baseline; do not leave protection cleared |
| Runner queued forever | `RUNNER_DEPLOY` set but repo not in runner group | Unset var or authorize repo (#358) |
| Trivy CRITICAL fail | Base/app CVE | Patch Dockerfile/deps; rebuild (#456) |

## On-call / escalation (stub)

Formal on-call rotation is tracked separately (#463). Until then: repo admins own prod break-glass via GitHub Environment `prod` required reviewers + platform runbook.

## Related ADRs / architecture

- `docs/architecture/PLATFORM_EDGE_LAYERS.md`
- Guardrails under `docs/guardrails/`

## Governance / audit docs

| Doc | Issue |
|-----|-------|
| [CI_QUALITY_WORKFLOWS.md](./CI_QUALITY_WORKFLOWS.md) | #461 |
| [LOAD_TEST_PROMOTION.md](./LOAD_TEST_PROMOTION.md) | #462 |
| [ON_CALL.md](./ON_CALL.md) | #463 |
| [INCIDENT_RESPONSE.md](./INCIDENT_RESPONSE.md) | #464 |
| [NIST_CICD_CONTROL_MAPPING.md](./NIST_CICD_CONTROL_MAPPING.md) | #465 |
