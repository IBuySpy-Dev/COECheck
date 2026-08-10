# Artifact retention policy (#455 / AUDIT-013)

## GitHub Actions artifacts

| Artifact class | Workflows | Retention |
|----------------|-----------|-----------|
| Deploy zip packages | `03-build-artifact`, `20-build-zip` | **30 days** |
| Terraform plans | `10-infra-plan`, `12-infra-plan-ai`, `14-edge-plan` | **14 days** |
| Test / coverage / e2e | `02-test`, `05-e2e` | **7 days** |
| Load-test results | `40-run-load-test` | **14 days** |

Rules:

1. Every `actions/upload-artifact` step **must** set `retention-days` (no repo-default unbounded).
2. Deploy packages: 30 days covers multi-week promotion and rollback windows.
3. Ephemeral CI evidence (coverage, playwright): 7 days.
4. Do not store secrets in artifacts.

## Weekly prune (safety net)

Workflow: `.github/workflows/37-artifact-retention-prune.yml`

- Schedule: weekly (Sunday 06:00 UTC) + `workflow_dispatch`
- Deletes Actions artifacts older than **90 days** via GitHub API (org storage hygiene)
- Soft cap: keeps recent artifacts even if count is high (API age filter)
- Requires `actions: write` on `GITHUB_TOKEN` (default for same-repo workflow)

## Container images (ACR)

- Images are content-addressed by git SHA (no `:latest`-only policy).
- Prefer ACR purge task / lifecycle policy in Terraform when registry cost grows (follow-up).
- Do not rely on Actions artifact retention for images.

## Cost / SLA notes

- Target: unbounded growth closed; GitHub Actions storage stays within free/pro quotas.
- Incident evidence older than retention must be exported to long-term store before expiry if needed for compliance.
