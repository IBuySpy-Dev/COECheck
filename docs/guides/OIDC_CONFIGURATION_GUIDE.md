# GitHub OIDC Service Principal Configuration

## Overview

Terraform provisions a **dedicated per-lane deploy identity** for GitHub Actions OIDC
(`iac/TF/github_oidc.tf`, issue **#445** / AUDIT-003). This identity is **not** the
user-facing MSAL app registration from `module.security`.

Each environment stack (`environment = dev|staging|prod`) creates:

| Resource | Name pattern | Purpose |
|----------|--------------|---------|
| Entra app + SP | `gha-{workload}-{env}` | Deploy-only OIDC principal |
| Federated credentials | lane subjects | Trust GitHub env / master / PR |
| RBAC | **RG Owner** on env RG only | Apply infra + role assignments in-stack |
| Directory role | Application Developer (default) | Manage owned app registrations |

## Least privilege (#445)

| Before (audit gap) | After |
|--------------------|--------|
| Single SP = user MSAL app | Dedicated `gha-*` deploy app per lane |
| Subscription Contributor | Resource group Owner only |
| Application Administrator | Application Developer (opt-in App Admin) |
| All env subjects on one app | Lane-scoped subjects by default |
| `AZURE_CLIENT_ID` = app client | `AZURE_CLIENT_ID` = `github_oidc_client_id` env secret |

Legacy break-glass flags (default **false** / developer):

```hcl
github_oidc_subscription_contributor = false
github_oidc_directory_role           = "application_developer" # or none | application_administrator
```

## Federated subjects

Empty `github_oidc_subjects` (default) expands to:

```text
repo:<github_repository>:environment:<environment>
repo:<github_repository>:ref:refs/heads/master
repo:<github_repository>:pull_request
```

Override only when you need extra subjects on **this** lane's app. Do not attach
dev+staging+prod environment subjects to a single application.

**AADSTS700211:** FIC issuer must equal workflow token `iss`. GHEC custom issuer:
`https://token.actions.githubusercontent.com/<enterprise-slug>` (repo default `…/ibuyspy`).

## Permissions

| Permission | Scope | Purpose |
|------------|-------|---------|
| Owner | Environment resource group | Terraform apply + nested role assignments |
| AcrPush | ACR | Container push |
| Storage Blob Data Contributor | Static storage | Static site upload |
| Contributor | Web App (explicit) | App Service deploy (covered by RG Owner) |
| Application Developer | Directory (default) | Create/own Entra apps during apply |

## Key outputs

| Output | Use |
|--------|-----|
| `github_oidc_client_id` | GitHub Environment secret `AZURE_CLIENT_ID` |
| `github_oidc_principal_id` | Audit / RBAC diagnostics |
| `github_oidc_federated_credential_ids` | FIC inventory |

```powershell
# After apply for a lane:
pwsh ./iac/TF/scripts/set-github-secrets-from-terraform.ps1 -Environment dev
```

## Resources

- `iac/TF/github_oidc.tf` — deploy app, FICs, RG Owner, optional sub Contributor + directory role
- `iac/TF/main.tf` — AcrPush / storage / webapp assignments to deploy SP
- `docs/guardrails/oidc-federation.md` — workflow login pattern
- `scripts/setup-github-oidc.ps1` — optional bootstrap outside Terraform

