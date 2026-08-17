# Credential rotation procedures (#457 / AUDIT-015)

## Principles

1. **Prefer no secrets** — OIDC federated credentials + managed identity (no client secrets for deploy).
2. **Never commit** credentials; rotate via portal/CLI/scripts and GitHub Environments only.
3. **Record** rotation in the change log table below (date, actor, secret class — not values).
4. **Least privilege** — after rotate, re-verify deploy smoke + identity still works.

## Secret classes and cadence

| Class | Examples | Cadence | Rotation method | Owner |
|-------|----------|---------|-----------------|-------|
| OIDC app registration | `AZURE_CLIENT_ID` (non-secret id) | On identity rebuild | TF `github_oidc.tf` + FIC; re-run `set-github-secrets-from-terraform.ps1` | Platform |
| Azure tenant/sub ids | `AZURE_TENANT_ID`, `AZURE_SUBSCRIPTION_ID` | Rare (subscription move) | Update GH Environment secrets | Platform |
| ACR name / login server | `ACR_NAME`, `ACR_LOGIN_SERVER` | On registry recreate | TF outputs → secrets script | Platform |
| Deploy hostnames | `ACA_*`, `APP_SERVICE_*`, `DEPLOYMENT_URL` | On host recreate | TF outputs → secrets script | Platform |
| App Insights connection string | `APPINSIGHTS_CONNECTION_STRING` / `APPLICATIONINSIGHTS_CONNECTION_STRING` | On AI resource recreate or key rotate | TF output → app settings + GH env secret | Platform |
| Terraform state backend | `TF_STATE_*` | On state storage rotate | New backend + `terraform init -migrate-state` | Platform |
| Entra MSAL client secret (user app only if any) | App registration client secret | **90 days max** | TF `module.security` + `module.key_vault` apply, then re-run `set-github-secrets-from-terraform.ps1`; versionless KV reference picks up the new version without an app-settings change | Identity |
| App Configuration store | `AZURE_APPCONFIG_ENDPOINT` (non-secret URL) | On store recreate | TF output → app settings; `local_auth_enabled = false` means there is no connection string to rotate | Platform |
| Key Vault | `AZURE_KEY_VAULT_URI` (non-secret URL) | On vault recreate | TF output → app settings; RBAC only, no access policies or keys | Platform |
| Cosmos keys | **Should not exist** (keys disabled) | N/A | Managed identity SQL RBAC only | Platform |
| Personal access tokens | `COPILOT_GITHUB_TOKEN` etc. | **90 days** or on leaver | Regenerate PAT → repo/org secret; revoke old | Repo admin |
| Dependabot / fine-grained tokens | as configured | 90 days | GitHub settings | Repo admin |

## Standard rotation checklist

Copy into the PR or issue when rotating:

```text
[ ] Identify secret class and blast radius (which envs/workflows)
[ ] Create replacement credential (do not overwrite yet if dual-publish possible)
[ ] Update GitHub Environment secret(s) for affected lanes (dev → staging → prod)
[ ] Update Azure app settings / Key Vault references if applicable (via TF preferred)
[ ] Smoke: OIDC login workflow or health deploy path
[ ] Revoke/delete old credential
[ ] Log row in Rotation log (below)
[ ] Close tracking issue / note in sprint
```

## Automation (preferred)

| Action | Script / workflow |
|--------|-------------------|
| Seed / rotate Key Vault secret values | `terraform apply -target=module.key_vault` — never edit in the portal |
| Change a feature flag | `az appconfig kv set --auth-mode login` + sentinel bump ([runbook](./KEY_VAULT_AND_APP_CONFIG.md)) |
| Sync non-secret IDs and resource names from TF | `iac/TF/scripts/set-github-secrets-from-terraform.ps1 -Environment <lane>` |
| Edge lane secrets | `iac/edge/scripts/set-github-secrets-from-edge.ps1` |
| Configure env protection | `scripts/configure-github-environments.ps1` |

OIDC deploy identities **do not use client secrets** — rotation is FIC subject + app registration lifecycle via Terraform, not password rotation.

## Rotation log (append-only)

| Date (UTC) | Class | Envs | Actor | Evidence |
|------------|-------|------|-------|----------|
| _template_ | e.g. PAT | repo | @user | issue/PR link |

## Forbidden

- Storing Cosmos account keys or storage account keys in GitHub Secrets when MI is available
- Pasting live secret values into issues, PRs, or docs
- Sharing one client secret across prod and non-prod

## Related

- [ADR-007: configuration and secret layering](../adr/ADR-007-configuration-and-secret-layering.md)
- [KEY_VAULT_AND_APP_CONFIG](./KEY_VAULT_AND_APP_CONFIG.md)
- [configuration-layers](../reference/configuration-layers.md)
- [oidc-federation](../guardrails/oidc-federation.md)
- [GITHUB_SECRETS_UPDATE_GUIDE](../guides/GITHUB_SECRETS_UPDATE_GUIDE.md)
- [PLATFORM_RUNBOOK](./PLATFORM_RUNBOOK.md)
