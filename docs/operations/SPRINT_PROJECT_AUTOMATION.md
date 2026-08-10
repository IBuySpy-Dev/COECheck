# Sprint project automation (`sprint-ready`)

Workflow: `.github/workflows/issue-transitions.yml`  
Trigger: issue labeled `sprint-ready`  
Issue: #487

## Behavior

1. `gh project item-add` the issue to the configured Projects V2 board.
2. Set single-select **Status** to the configured Ready option (default name `Ready`).
3. Comment on the issue with success or skip reason.

If `SPRINT_PROJECT_NUMBER` is unset, the job **does not fail** — it comments with setup instructions.

## Required configuration

| Name | Type | Purpose |
|------|------|---------|
| `SPRINT_PROJECT_NUMBER` | repo variable | Project number (e.g. `12`) |
| `SPRINT_PROJECT_OWNER` | repo variable (optional) | Org/user owning the project (default: repo owner) |
| `SPRINT_PROJECT_STATUS_READY` | repo variable (optional) | Status option name (default: `Ready`) |
| `GH_PROJECT_TOKEN` | repo secret | Token with **Projects write** for org boards |

`GITHUB_TOKEN` is used when `GH_PROJECT_TOKEN` is absent (works for some repo-owned projects only).

## Operator setup

```powershell
gh variable set SPRINT_PROJECT_NUMBER --body "<number>" --repo IBuySpy-Dev/COECheck
# optional:
# gh variable set SPRINT_PROJECT_OWNER --body "IBuySpy-Dev"
# gh variable set SPRINT_PROJECT_STATUS_READY --body "Ready"
# gh secret set GH_PROJECT_TOKEN --repo IBuySpy-Dev/COECheck
```

Do not commit tokens. Rotate `GH_PROJECT_TOKEN` per `docs/operations/CREDENTIAL_ROTATION.md`.
