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
| `quick-cleanup.ps1` | Remove obvious test/debug artifacts | `-WhatIf` | Yes | Minimal subset; prompts by default |
| `cleanup-codebase.ps1` | Full cleanup of test/debug/temp files + .gitignore update | `-WhatIf`, `-Force`, `-Verbose` | Yes (destructive if forced) | Adds ignore patterns |
| `bootstrap-permissions.ps1` | Assign RBAC roles for deployment | `-SubscriptionId`, `-ServicePrincipalId` | Partial | Directory roles still manual |
| `bootstrap-permissions.sh` | Linux/macOS variant of above | env vars | Partial | Same behavior |
| `setup-github-oidc.ps1` | Create Azure AD federated credentials for OIDC | `-SubscriptionId`, `-TenantId`, `-AppName`, `-GitHubRepo`, `-EnterpriseSlug`, `-GitHubOidcIssuer`, `-DryRun` | Yes | Idempotent; enterprise issuer auto-detect (#359) |
| `setup-github-oidc.sh` | Linux/macOS variant of above | `--subscription-id`, `--tenant-id`, `--app-name`, `--github-repo`, `--enterprise-slug`, `--github-oidc-issuer`, `--dry-run` | Yes | Same behavior |
| `configure-github-environments.ps1` | Create/update GitHub env lanes + prod branch policy | `-ProdReviewerLogins`, `-ProdWaitMinutes`, `-ProtectStagingBranches`, `-DryRun` | Yes | #442 deployment lanes |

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

### 1. `quick-cleanup.ps1` - Safe, Conservative Cleanup

**Recommended for first-time cleanup**

Removes only the most obvious test and debug files with minimal risk:

- Basic test HTML files
- Debug pages
- Simple test scripts
- Temporary directories

```powershell
# Preview what would be removed
.\scripts\quick-cleanup.ps1 -WhatIf

# Perform safe cleanup
.\scripts\quick-cleanup.ps1
```

### 2. `cleanup-codebase.ps1` - Comprehensive Cleanup

**Use after reviewing what will be removed**

Performs thorough cleanup including:

- All test and debug files
- Redundant configuration files
- MSAL test pages
- Temporary artifacts
- Updates .gitignore

```powershell
# Preview all changes (recommended first)
.\scripts\cleanup-codebase.ps1 -WhatIf

# Perform cleanup with confirmation prompt
.\scripts\cleanup-codebase.ps1

# Skip confirmation (use with caution)
.\scripts\cleanup-codebase.ps1 -Force

# Verbose output
.\scripts\cleanup-codebase.ps1 -Verbose
```

## What Gets Removed

### Test & Debug Files (~35KB)

- `app/*test*.html` - Test pages
- `app/*debug*.html` - Debug pages
- `app/test-*.js` - Test scripts
- `public/msal-*.html` - MSAL test pages
- `public/debug-*.html` - Debug pages

### Configuration Files (~1.3KB)

- `jest.absolute.config.js` - Redundant Jest config
- `jest.simple.config.js` - Redundant Jest config
- Keeps main `jest.config.js`

### Temporary Directories (~1MB)

- `.temp/artifacts/` - Test artifacts
- `.temp/logs/` - Log files

## Safety Features

- **Dry-run mode** (`-WhatIf`) to preview changes
- **Confirmation prompts** before deletion
- **File size reporting** to see space freed
- **Error handling** with detailed logging
- **.gitignore updates** to prevent re-adding cleaned files

## Recommended Workflow

1. **Start with quick cleanup:**

   ```powershell
   .\scripts\quick-cleanup.ps1 -WhatIf
   .\scripts\quick-cleanup.ps1
   ```

2. **Review comprehensive cleanup:**

   ```powershell
   .\scripts\cleanup-codebase.ps1 -WhatIf
   ```

3. **Run full cleanup if satisfied:**

   ```powershell
   .\scripts\cleanup-codebase.ps1
   ```

4. **Commit the changes:**
   ```powershell
   git add .
   git commit -m "chore: cleanup test and debug files"
   ```

## Recovery

If you accidentally remove needed files:

- Use `git checkout HEAD -- <filename>` to restore individual files
- Use `git reset --hard HEAD` to restore everything (loses all uncommitted changes)

## File Sizes (Approximate)

- **Total cleanup**: ~1.2 MB
- **Quick cleanup**: ~35 KB
- **Full cleanup**: ~1.2 MB

Files are automatically excluded from future deployment packages via `app/zip-exclude.txt`.

## 🧪 CI Integration Suggestions

Add to workflow before build:
```powershell
pwsh -File scripts/guard-public-ui-json.ps1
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
