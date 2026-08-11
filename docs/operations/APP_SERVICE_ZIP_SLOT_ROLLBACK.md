# App Service ZIP slot deploy and retain-on-fail (#670)

## Problem

ZIP deploy mutated production, then `/health` returned HTTP 503 for six probes. The workflow failed after mutation with no automatic traffic isolation or rollback evidence. Production could serve an unhealthy revision.

## Root cause classes (sanitized)

| Class | Signal | Notes |
|-------|--------|--------|
| Missing App Service app settings | Health 503 at startup | Historical finding: AAD/Cosmos/App Insights settings not applied on the Linux web app (see older diagnostic). Slot create from production config copies settings when the slot is first created. |
| Package/startup failure | Slot 503 after zip | Candidate confined to staging; production unchanged until swap. |
| Slow cold start | Transient non-200 then 200 | Slot probe uses 8 attempts × 15s before refusing swap. |

Application-level 503 body may include readiness reasons (config/DB). Do not log secret values.

## Target flow

```text
admission (#669) → ensure staging slot → deploy zip to staging
       → probe staging /health
       → HTTP 200? swap staging→production → probe production
       → else refuse swap; production stays last known-good
       → mutation-evidence job if staging mutated without success
```

## Workflow

`21a-deploy-appservice-zip.yml`

- Slot name: `staging`
- Swap only when `slot_health.healthy=true`
- `validate` (36-health-check) runs only after successful production swap
- `mutation-evidence` runs when `azure_mutated=true` and deploy did not succeed

## Infrastructure

`iac/TF/modules/app_service`: `azurerm_linux_web_app_slot.staging` with production app_settings and user-assigned identity.

Workflow also creates the slot on-demand (`az webapp deployment slot create --configuration-source`) if Terraform has not yet applied the slot, so CI remains safe during IaC lag.

## Operator recovery

1. Leave production alone if swap was refused — traffic is still previous revision.
2. Inspect staging logs: `az webapp log tail --slot staging` (requires RBAC).
3. Fix config/package; re-run `20` → `21a` for a new candidate SHA.
4. Optional: stop staging to save cost after investigation.

## Verification

- Unhealthy staging: deploy job fails at slot health; production hostname remains prior healthy response; `mutation-evidence` posts notice/error.
- Healthy staging: swap runs; production `/health` 200; `validate` job executes.
