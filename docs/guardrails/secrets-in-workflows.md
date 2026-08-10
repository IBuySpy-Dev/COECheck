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

## Automated scan (`validate-workflows.yml`) — #480

Job **Secret Pattern Detection** greps workflow YAML for high-risk keys
(`password|secret|api.?key|token|connectionstring|client.?secret|subscription.?id|tenant.?id`)
followed by `=` or `:`.

### Safe exclusions (do not treat as findings)

| Exclusion | Why safe |
|-----------|----------|
| `id-token: write/read/none` | OIDC permission, not a credential |
| `secrets.*` / `${{ secrets.X }}` | GitHub Secrets reference |
| `github.token` / `github.event` | Built-in Actions context |
| `mock-` values | Test fixtures |
| `token=$VAR` / `= $NAME` shell assigns | Runtime env vars (e.g. ACR OIDC token → `GITHUB_OUTPUT`) |
| `${TOKEN}` / `${GH_TOKEN}` / `${GITHUB_TOKEN}` | Shell expansion of runner env |
| `env.GH_TOKEN` / `env.GITHUB_TOKEN` | Env binding to token from secrets |
| Lines with `# example` comments | Documentation samples |

### Authoring guidance

```bash
# ✅ OK — shell assigns from az CLI / OIDC (excluded)
TOKEN=$(az acr login -n "$ACR" --expose-token -o tsv --query accessToken)
echo "token=$TOKEN" >> "$GITHUB_OUTPUT"

# ✅ OK — secrets context
client-id: ${{ secrets.AZURE_CLIENT_ID }}

# ❌ FAIL — literal
token: "eyJhbGciOi..."
password: "SuperSecret123"
```

When adding a **new legitimate pattern** that trips the scan, extend the
`grep -vE` exclusion list in `.github/workflows/validate-workflows.yml` **and**
document it in this table. Prefer tightening the match over broad excludes.

Local parity: `scripts/validate-workflows-local.sh` / `.py` when present.