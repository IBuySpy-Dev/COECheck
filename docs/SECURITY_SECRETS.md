# 🔐 SECURITY GUARDRAILS — NextRung Repository

This document outlines security practices to prevent secrets from being committed to version control.

## ⛔ CRITICAL: Never Commit These

### Azure Secrets
- Subscription IDs: `00000000-0000-0000-0000-000000000000` (UUIDs)
- Tenant IDs, Client IDs, Object IDs
- Cosmos DB keys and connection strings
- Azure Storage account keys
- API Management subscription keys
- App Insights instrumentation keys

### Cloud Credentials
- `.env`, `.env.*` files with real values
- `terraform.tfvars` (use `terraform.tfvars.example`)
- `backend.hcl` (use `backend.hcl.example`)
- AWS credentials, Azure credentials
- SSH/TLS private keys (`.key`, `.pem`, `.pfx`)

### Application Secrets
- Database passwords and connection strings
- API keys and tokens (JWT, Bearer, etc.)
- OAuth2 client secrets
- Webhook signing secrets
- Encryption keys

### Configuration Files
- `.env` files (all variants)
- `local.settings.json`
- `appsettings.Development.json`, `appsettings.Production.json`
- `secrets.json`
- Cloud-specific config files from auth CLIs (`.azure/`, `.aws/`)

## ✅ How to Prevent Leaks

### 1. Use .gitignore (Already Configured)

The repository has a comprehensive `.gitignore`:
```gitignore
# Environment files
.env
.env.*
!.env.example

# Terraform secrets
terraform.tfvars
backend.hcl
*.tfstate
*.tfstate.backup

# Keys and certificates
*.key
*.pem
*.pfx
*.p12
secrets/
```

**Key file patterns are already ignored.** Before committing, verify:
```powershell
# Check if any .env or tfvars are accidentally staged
git diff --cached --name-only | Select-String '\.env|terraform\.tfvars|backend\.hcl'

# NO OUTPUT = Safe to commit ✅
```

### 2. Create .example Files

For every file with secrets, create a sanitized `.example` version:

**Example: .env → .env.example**
```bash
# ❌ WRONG - Real values
COSMOS_DB_KEY=xyzabc123secret456
COSMOS_DB_ENDPOINT=https://cosmos-prod.documents.azure.com/
AAD_CLIENT_ID=f3b5c8a1-1234-5678-90ab-cdef12345678

# ✅ CORRECT - .env.example with placeholders
COSMOS_DB_KEY=<your-cosmos-db-key-from-azure-portal>
COSMOS_DB_ENDPOINT=https://<your-cosmos-account>.documents.azure.com:443/
AAD_CLIENT_ID=<your-client-id-from-azure-ad>
```

### 3. Use Template Files for Terraform

**terraform.tfvars.example** (committed):
```hcl
# Copy this file to terraform.tfvars and fill in your values
subscription_id       = "YOUR_SUBSCRIPTION_ID"
tenant_id             = "YOUR_TENANT_ID"
resource_group_name   = "rg-NextRung-YOUR_ENV_ID"
cosmos_db_account_name = "cosmos-NextRung-YOUR_ENV_ID"
```

**terraform.tfvars** (NOT committed, in .gitignore):
```hcl
subscription_id       = "12345678-1234-1234-1234-123456789012"
tenant_id             = "87654321-4321-4321-4321-210987654321"
resource_group_name   = "rg-NextRung-prod"
cosmos_db_account_name = "cosmos-NextRung-PLACEHOLDER"
```

### 4. Pre-Commit Security Check

Before committing, run the security scanner:
```powershell
.\scripts\pre-commit-secrets-check.ps1
```

Output:
```
✅ Security check passed! No secrets detected.

or

⛔ SECURITY CHECK FAILED ⛔
⚠️  Potential Cosmos DB key in config/auth.js:42
   Content: COSMOS_DB_KEY=xyz...

🚫 ABORT COMMIT 🚫
```

### 5. Git Pre-Commit Hook (Automatic)

To run the security check automatically before every commit:

**Setup:**
```powershell
# Copy script to git hooks
Copy-Item .\scripts\pre-commit-secrets-check.ps1 -Destination .git\hooks\

# On Windows, create a wrapper batch file
@echo off
powershell -ExecutionPolicy Bypass -File "%~dp0pre-commit-secrets-check.ps1" %*
exit /b %ERRORLEVEL%
```

Save as `.git/hooks/pre-commit` (no extension). Then commits will fail if secrets are detected:
```
$ git commit -m "fix: bug"
🔐 Running pre-commit secrets detector...
Checking staged files...
⛔ SECURITY CHECK FAILED ⛔
```

## 🚨 If a Secret Was Already Committed

If you accidentally committed a secret:

1. **DO NOT rely on removal from history** — secrets in git history are still accessible
2. **Immediately rotate the credentials** (regenerate API keys, change passwords, etc.)
3. **Force-push to rewrite history** (only if not yet pushed to remote):
   ```powershell
   # Revert the commit
   git reset --soft HEAD~1
   
   # Remove the secret file
   git rm --cached .env
   
   # Re-commit without the secret
   git commit -m "fix: remove .env (was accidentally staged)"
   ```
4. **Notify your team**
5. **Report to Azure** if subscription IDs or client secrets were exposed

## 📋 Pre-Commit Checklist

Before running `git commit`:

- [ ] No `.env` files staged (`git diff --cached --name-only | Select-String '\.env'`)
- [ ] No `terraform.tfvars` or `backend.hcl` staged
- [ ] No GUIDs matching Azure ID patterns in your changes
- [ ] No connection strings or API keys in code changes
- [ ] Run security check: `.\scripts\pre-commit-secrets-check.ps1`
- [ ] Commit message does not contain secrets

PowerShell check:
```powershell
# All-in-one safety check before commit
$staged = git diff --cached | Out-String
$dangerous = $staged | Select-String -Pattern 'password|secret|key|token|connectionstring|cosmos|subscription|tenant' -CaseSensitive:$false

if ($dangerous) {
    Write-Host "⛔ Dangerous patterns detected in staged changes!" -ForegroundColor Red
    $dangerous
} else {
    Write-Host "✅ Safe to commit" -ForegroundColor Green
}
```

## 🔄 Commit Message Safety

Even commit messages should not contain:
- Real Azure subscription IDs
- Client secrets or API keys
- Resource names that reveal data
- GitHub tokens or personal access tokens

❌ **BAD:**
```
fix: update COSMOS_DB_KEY to xyzabc123secret456 for prod
deployment: subscription 12345678-1234-1234-1234-123456789012
```

✅ **GOOD:**
```
fix: update Cosmos DB configuration for production environment
deployment: use Terraform-managed secrets via Azure Key Vault
```

## 📚 References

- [GitHub: Removing sensitive data](https://docs.github.com/en/authentication/keeping-your-account-and-data-secure/removing-sensitive-data-from-a-repository)
- [git-secrets: Prevent committing secrets](https://github.com/awslabs/git-secrets)
- [Azure: Detect and remove secrets](https://learn.microsoft.com/en-us/azure/security/fundamentals/secret-management)
- [NextRung Copilot Instructions: Security Guardrails](../../.github/copilot-instructions.md#-security-guardrails-mandatory)

## 🤝 Questions?

See copilot-instructions.md for security policies, or ask your team lead.

---

**Last updated:** 2026-03-22 | **Owner:** Security Team
