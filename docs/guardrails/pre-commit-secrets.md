# Pre-Commit Secret Detection — Guardrail

## Rule

Every developer must verify no secrets are staged before committing. This applies to all file types — not just `.env` and `.tfvars`.

## Quick Check (Required Before Every Commit)

```powershell
# One-liner safety check
git diff --cached --name-only | Select-String '\.env|terraform\.tfvars|backend\.hcl|\.tfstate|\.key|\.pem'
# Expected: no output (empty = safe)

# Content pattern check
git diff --cached | Select-String -Pattern 'password|secret|key|token|connectionstring' -CaseSensitive:$false
# Expected: no output, or only placeholder/variable references
```

## Forbidden File Patterns

These must **never** be staged or committed:

| Pattern | Type |
|---------|------|
| `.env`, `.env.*` (except `.env.example`) | Environment files |
| `terraform.tfvars`, `backend.hcl` | Terraform secrets |
| `*.tfstate`, `*.tfstate.backup` | Terraform state |
| `*.key`, `*.pem`, `*.pfx`, `*.p12` | Certificates/keys |
| `.azure/`, `.aws/` | Cloud CLI credentials |
| `local.settings.json` | Azure Functions local config |
| `secrets/` | Any secrets directory |

All are covered by `.gitignore`. If a new pattern appears, add it.

## Forbidden Content Patterns

These patterns in staged content require review:

- UUIDs in config value positions (potential subscription/tenant/client IDs)
- Base64 strings > 20 chars adjacent to key/secret/token field names
- Connection strings with embedded credentials
- `@microsoft.com` email addresses or UPNs in config files

## Safe Alternatives

| Instead of | Use |
|-----------|-----|
| Real `.env` with secrets | `.env.example` with `<PLACEHOLDER>` tokens |
| Real `terraform.tfvars` | `terraform.tfvars.example` with placeholder values |
| Hardcoded API keys | Environment variables referencing Azure Key Vault |
| Inline connection strings | Managed identity (no credentials needed) |

## Emergency: Secret Was Committed

1. **STOP** — do not push
2. **ROTATE** the credential immediately
3. **Remove from history:**
   ```powershell
   git reset --soft HEAD~1
   git rm --cached <file-with-secret>
   git commit -m "fix: remove accidentally staged secrets"
   ```
4. **Notify** team and security lead
5. **Force-push** only if commit hasn't reached remote

## Git Hook (Automated Enforcement)

The repository includes `scripts/pre-commit-secrets-check.ps1` which can be installed as a git pre-commit hook. See `scripts/README.md` for setup.

## References

- [GitHub: Removing sensitive data](https://docs.github.com/en/authentication/keeping-your-account-and-data-secure/removing-sensitive-data-from-a-repository)
- Governance instructions §2: "No Secrets — Ever"
- Config file safety instructions (`.github/instructions/`)
