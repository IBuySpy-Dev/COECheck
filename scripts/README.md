# NextRung Scripts Directory

This directory contains operational, maintenance, and infrastructure helper scripts for the NextRung project.

## 🔁 Recent Changes

All Azure AD / Entra ID update functionality is now handled solely by `fix-aad.ps1`. Former wrapper scripts have been removed to reduce clutter and avoid confusion.

## 🛠 Core Scripts Catalog

| Script | Purpose | Key Parameters | Safe (Idempotent) | Notes |
|--------|---------|---------------|-------------------|-------|
| `fix-aad.ps1` | Unified Entra ID app update (SPA redirect URIs, permissions) | `-AppId`, `-AppDisplayName`, `-ProdUrl`, `-DevUrl`, `-Method`, `-AssignUserReadScope`, `-ClearWebUris`, `-WhatIf`, `-SkipExternal` | Yes (updates only) | CLI & Graph modes; `-SkipExternal` for tests |
| `guard-deprecated-scripts.ps1` | CI guard to prevent reintroduction of removed scripts | (none) | Yes | Fails build if banned files exist |
### CI Guard
Add before build/test steps:
```powershell
pwsh -File scripts/guard-deprecated-scripts.ps1
```

### Test Harness (Local)
```powershell
pwsh -File scripts/tests/test-fix-aad.ps1
```
| `repo-cleanup.ps1` | Allowlisted generated-path cleanup (dry-run default) | `-Apply`, `-AllowDirty`, `-RepoRoot` | Yes (dry-run); apply is allowlist-only | Replaces retired quick/cleanup-* scripts (#624) |
| `bootstrap-permissions.ps1` | Assign RBAC roles for deployment | `-SubscriptionId`, `-ServicePrincipalId` | Partial | Directory roles still manual |
| `bootstrap-permissions.sh` | Linux/macOS variant of above | env vars | Partial | Same behavior |
| `setup-github-oidc.ps1` | Create Azure AD federated credentials for OIDC | `-SubscriptionId`, `-TenantId`, `-AppName`, `-GitHubRepo`, `-EnterpriseSlug`, `-GitHubOidcIssuer`, `-DryRun` | Yes | Idempotent; enterprise issuer auto-detect (#359) |
| `setup-github-oidc.sh` | Linux/macOS variant of above | `--subscription-id`, `--tenant-id`, `--app-name`, `--github-repo`, `--enterprise-slug`, `--github-oidc-issuer`, `--dry-run` | Yes | Same behavior |
| `configure-github-environments.ps1` | Create/update GitHub env lanes + enforce prod required reviewers / no-bypass policy | `-ProdReviewerLogins` (required), `-ProdWaitMinutes`, `-ProtectStagingBranches`, `-DryRun` | Yes | #442 deployment lanes, #742 prod approvals |
| `configure-github-actions-policy.ps1` | Flip Actions permissions from `all` to a trusted `selected` allowlist derived from `.github/github-configuration-baseline.yml` | `-Owner`, `-Repo`, `-BaselinePath`, `-Apply` | Preview-only by default; `-Apply` required to change live policy | **Human-approval-gated (#745)** — preview shows live vs. target policy; run `-Apply` only after explicit review, since it can immediately fail any workflow using a non-allowlisted action |

| `guard-public-ui-json.ps1` | CI guard for misplaced UI json | `-Quiet` | Yes | Fails build if legacy UI defs found |
| `purge-gh-artifacts.ps1` | Delete GitHub Actions artifacts by pattern | `-NamePattern`, `-KeepLatest`, `-PerPage` | Yes (deletes artifacts) | Requires gh auth |
| `check-workflow-status.ps1` | Quick local status & helpful links | (none) | Yes | Informational |
| `fix-auth-production.ps1` | Set Container App to production mode | (none) | Yes | Updates env var, waits & verifies |

## ✅ Unified Azure AD Script Usage (`fix-aad.ps1`)

Basic (app resolved by display name):
```powershell
pwsh -File scripts/fix-aad.ps1 -AppDisplayName COECheck -Force
```

Explicit AppId, add permission, clear legacy web URIs:
```powershell
pwsh -File scripts/fix-aad.ps1 -AppId <GUID> -AssignUserReadScope -ClearWebUris -Force
```

Graph SDK path (requires prior `Install-Module Microsoft.Graph`):
```powershell
pwsh -File scripts/fix-aad.ps1 -AppId <GUID> -Method Graph -Force
```

Dry run (see operations without applying):
```powershell
pwsh -File scripts/fix-aad.ps1 -AppDisplayName COECheck -WhatIf
```

## Scripts Available

### `repo-cleanup.ps1` — Allowlisted local cleanup (#624)

Dry-run by default. Deletes only generated paths from the #619 hygiene allowlist.
Full contract: [docs/operations/REPO_CLEANUP.md](../docs/operations/REPO_CLEANUP.md).

```powershell
# Plan only (default)
.\scripts\repo-cleanup.ps1

# Apply allowlisted deletions
.\scripts\repo-cleanup.ps1 -Apply

# Self-test
powershell -NoProfile -File .\scripts\tests\repo-cleanup.selftest.ps1
```

Retired (guarded by `guard-deprecated-scripts.ps1`): `quick-cleanup.ps1`, `cleanup-codebase.ps1`, `cleanup-additional.ps1`.

## 🧪 CI Integration Suggestions

Add to workflow before build:
```powershell
pwsh -File scripts/guard-public-ui-json.ps1
```

Prod environment protection self-test:
```powershell
pwsh -File scripts/tests/configure-github-environments.selftest.ps1
```

Nightly artifact purge example:
```powershell
pwsh -File scripts/purge-gh-artifacts.ps1 -NamePattern '*' -KeepLatest 5
```

## 🔐 Security Notes

- No client secrets are stored or manipulated here (SPA uses public auth flow)
- Always review `git diff` after running cleanup scripts
- Role assignment scripts require elevated privileges

## 🔑 OIDC Setup for GitHub Actions

The `setup-github-oidc` scripts automate Azure AD federated credential setup so GitHub Actions
can authenticate to Azure without long-lived secrets.

### What it does

1. Creates (or reuses) an Azure AD app registration
2. Ensures a service principal exists
3. Resolves OIDC **issuer** (public vs GHEC `…/<enterprise-slug>`) — mismatch causes `AADSTS700211`
4. Configures federated identity credentials for:
   - **Environments**: `dev`, `staging`, `prod` (lowercase; match GitHub Environments)
   - **Branches**: `master`
   - **Pull requests**
5. Audience always `api://AzureADTokenExchange`
6. Outputs the `AZURE_CLIENT_ID` needed for workflows

Issuer resolution: `-GitHubOidcIssuer` / `GITHUB_OIDC_ISSUER` → `-EnterpriseSlug` / `GITHUB_ENTERPRISE_SLUG` → owner heuristic (`IBuySpy-Dev` → `ibuyspy`) → `gh` org enterprise field → public default (warn).

### PowerShell

```powershell
# Dry run first (enterprise slug when GHEC custom issuer is enabled)
pwsh -File scripts/setup-github-oidc.ps1 `
  -SubscriptionId "<YOUR_SUBSCRIPTION_ID>" `
  -TenantId "<YOUR_TENANT_ID>" `
  -AppName "COECheck" `
  -GitHubRepo "your-org/COECheck" `
  -EnterpriseSlug "<enterprise-slug>" `
  -DryRun

# Apply (IBuySpy-Dev auto-resolves issuer …/ibuyspy)
pwsh -File scripts/setup-github-oidc.ps1 `
  -SubscriptionId "<YOUR_SUBSCRIPTION_ID>" `
  -TenantId "<YOUR_TENANT_ID>" `
  -AppName "COECheck" `
  -GitHubRepo "IBuySpy-Dev/COECheck"
```

### Bash

```bash
# Dry run first
./scripts/setup-github-oidc.sh \
  --subscription-id "<YOUR_SUBSCRIPTION_ID>" \
  --tenant-id "<YOUR_TENANT_ID>" \
  --app-name "COECheck" \
  --github-repo "your-org/COECheck" \
  --enterprise-slug "<enterprise-slug>" \
  --dry-run

# Apply
./scripts/setup-github-oidc.sh \
  --subscription-id "<YOUR_SUBSCRIPTION_ID>" \
  --tenant-id "<YOUR_TENANT_ID>" \
  --app-name "COECheck" \
  --github-repo "IBuySpy-Dev/COECheck"
```

### After OIDC setup

Populate the remaining GitHub secrets from Terraform outputs:

```powershell
pwsh -File iac/TF/scripts/set-github-secrets-from-terraform.ps1
```

> **Note:** The `set-github-secrets-from-terraform.ps1` script now reads the TF state storage
> account from `backend.hcl` instead of using a hardcoded value. You can also pass it explicitly
> via `-TfStateStorageAccount <name>`.

## 📦 Common Module

`_common.ps1` provides shared helpers (logging, confirmation, app resolution). Import automatically by relative path inside this directory.

---

For questions or improvements, open an issue with label `scripts`.
