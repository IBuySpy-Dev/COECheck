# 🔐 Secret Protection & Pre-Commit Checklist

Use this list **before every commit** to ensure no secrets are accidentally committed.

## ⚡ Quick Start (2 minutes)

**Before committing:**
```powershell
# Run security scanner
.\scripts\pre-commit-quick-check.ps1

# Or full check
.\scripts\pre-commit-secrets-check.ps1

# Then commit if ✅ passes
git commit -m "your message"
```

## 📋 Pre-Commit Manual Checklist

**Copy-paste this before committing:**

```powershell
# 1. Check for forbidden files
Write-Host "Checking for .env, terraform.tfvars, backend.hcl..."
git diff --cached --name-only | Select-String -Pattern '\.env|terraform\.tfvars|backend\.hcl|\.tfstate|\.key|\.pem'
# OUTPUT: (should be empty or only .example files)

# 2. Check for secret-like content in diffs
Write-Host "Checking for secret patterns in staged content..."
git diff --cached | Select-String -Pattern 'password|secret|key|token|endpoint=https|COSMOS_|SUBSCRIPTION'
# OUTPUT: (should be empty or only placeholder comments)

# 3. Review all staged changes
Write-Host "Review all changes before commit..."
git diff --cached | less

# 4. If all ✅, commit safely
git commit -m "meaningful message"
```

## 🚫 Things That Should NEVER Be Staged

| Category | Examples | Visible in .gitignore? |
|----------|----------|----------------------|
| Environment files | `.env`, `.env.local`, `.env.production` | ✅ Yes |
| Terraform secrets | `terraform.tfvars`, `backend.hcl` | ✅ Yes |
| Database states | `*.tfstate`, `*.tfstate.backup` | ✅ Yes |
| Keys & Certs | `*.key`, `*.pem`, `*.pfx`, `*.p12` | ✅ Yes |
| Cloud credential files | `.azure/config`, `.aws/*` | ✅ Yes |
| App settings | `appsettings.Development.json`, `local.settings.json` | ✅ Yes |
| API keys | Any file with real API keys | ⚠️ Manual review |
| Connection strings | Real database connection strings | ⚠️ Manual review |

## ✅ What TO Commit Instead

| Want to commit | Use this instead |
|----------------|------------------|
| Real `.env` with secrets | `.env.example` with placeholders |
| Real `terraform.tfvars` | `terraform.tfvars.example` with placeholders |
| Real `backend.hcl` | `backend.hcl.example` with placeholders |
| Real API keys in code | Configuration service (Azure Key Vault, AWS Secrets Manager) |
| Database password | Environment variable referencing secrets store |

## 📝 Example: Proper Configuration Pattern

**❌ WRONG — Do NOT Commit:**
```bash
# app/.env (WRONG - contains real secrets)
COSMOS_DB_KEY=abc123xyz789secretkey456
AAD_CLIENT_SECRET=def456ghi789clientsecret123
```

**✅ CORRECT — Commit This:**
```bash
# app/.env.example (COMMIT THIS)
COSMOS_DB_KEY=<your-cosmos-db-key-from-azure-portal>
AAD_CLIENT_SECRET=<your-client-secret-from-azure-ad>
```

**⚙️ ACTUAL — Use Locally (NOT in git):**
```bash
# app/.env (in .gitignore - NOT committed)
COSMOS_DB_KEY=abc123xyz789secretkey456
AAD_CLIENT_SECRET=def456ghi789clientsecret123
```

## 🔗 Quick Links

- **Full security guide:** [SECURITY_SECRETS.md](SECURITY_SECRETS.md)
- **Copilot security rules:** [copilot-instructions.md](../../../.github/copilot-instructions.md)
- **Pre-commit scripts:** [scripts/](../scripts/)
  - `pre-commit-quick-check.ps1` — Fast check
  - `pre-commit-secrets-check.ps1` — Thorough scan

## 🚨 Emergency (Secret Was Committed)

If you accidentally committed a secret:

1. **STOP** — Do not push
2. **ROTATE** the secret immediately (regenerate API keys, change passwords, etc.)
3. **REMOVE** from git history:
   ```powershell
   git reset --soft HEAD~1
   git rm --cached <file>
   git commit -m "fix: remove secrets"
   ```
4. **NOTIFY** your team and security lead
5. **FORCE PUSH** only if not yet pushed to remote

## 💡 Tips

- **Every commit:** Run `pre-commit-quick-check.ps1` before `git commit`
- **Always review:** Use `git diff --cached` to review what you're committing
- **When in doubt:** Add to `.gitignore` and use `.example` files
- **Automated:** Git hook setup prevents accidental commits (see [SECURITY_SECRETS.md](SECURITY_SECRETS.md#5-git-pre-commit-hook-automatic))

---

**Questions?** Check [SECURITY_SECRETS.md](SECURITY_SECRETS.md) or ask your team lead.
