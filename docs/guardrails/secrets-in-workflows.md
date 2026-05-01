# Secrets in Workflows — Guardrail

## Rule

GitHub Actions workflow files (`*.yml` / `*.yaml` in `.github/workflows/`) must **never** contain hardcoded secrets, tokens, passwords, or connection strings — not in `env` blocks, `with` parameters, or `run` scripts.

## Required Pattern

All sensitive values must be referenced via `${{ secrets.SECRET_NAME }}`:

```yaml
# ✅ CORRECT
env:
  COSMOS_DB_KEY: ${{ secrets.COSMOS_DB_KEY }}
  AAD_CLIENT_SECRET: ${{ secrets.AAD_CLIENT_SECRET }}

# ❌ WRONG — literal credential in workflow
env:
  COSMOS_DB_KEY: "xyzabc123secret456"
```

## Allowed Non-Secret Values

These may appear as literals in workflows because they are public identifiers:

- `AZURE_CLIENT_ID` (app registration client ID — public)
- `AZURE_TENANT_ID` (directory ID — public)
- `AZURE_SUBSCRIPTION_ID` (subscription ID — public but should use secrets for consistency)

Even these are recommended to use `${{ secrets.* }}` or `${{ vars.* }}` for consistency.

## Audit Steps

```powershell
# Check for potential secrets in workflow files
Get-ChildItem .github/workflows/*.yml | ForEach-Object {
    $content = Get-Content $_.FullName -Raw
    if ($content -match '(?i)(password|secret|key|token|connection_string)\s*[:=]\s*[''"]?[A-Za-z0-9+/=]{16,}') {
        Write-Warning "Potential secret in: $($_.Name)"
    }
}
```

## Remediation

If a secret is found in a workflow file:

1. Rotate the exposed credential immediately
2. Remove the literal value from the workflow file
3. Add the value as a GitHub Secret (`Settings → Secrets and variables → Actions`)
4. Reference it as `${{ secrets.SECRET_NAME }}`
5. Force-push to remove from git history if not yet on remote

## References

- [GitHub Docs: Using secrets in workflows](https://docs.github.com/en/actions/security-guides/using-secrets-in-github-actions)
- Governance instructions §2: "No Secrets — Ever"
