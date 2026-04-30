# Guardrail: No Hardcoded Secrets in Workflow Files

> **Rule:** Never place secrets, tokens, passwords, connection strings, or credentials as literal values in any GitHub Actions workflow `env` block, `with` parameter, or `run` script. Always reference them through the `secrets` context.

---

## Why This Matters

Workflow files are committed to source control and visible to anyone with read access to the repository. A hardcoded secret in a workflow file is a leaked secret — it persists in Git history even after removal and can be harvested by automated scanners.

---

## Bad Examples

```yaml
# ❌ BAD — password as a literal value in env
env:
  DB_PASSWORD: "my-password-123"
  API_KEY: "sk-abc123def456"
```

```yaml
# ❌ BAD — secret passed inline to an action input
- uses: azure/login@v2
  with:
    client-secret: "s3cret-value-here"
```

```yaml
# ❌ BAD — connection string embedded in a run step
- run: |
    az cosmosdb list-keys --name mycosmosdb
```

---

## Good Examples

```yaml
# ✅ GOOD — reference secrets context
env:
  COSMOS_DB_ENDPOINT: ${{ secrets.COSMOS_DB_ENDPOINT }}
```

```yaml
# ✅ GOOD — OIDC login (no secrets at all)
- uses: azure/login@v2
  with:
    client-id: ${{ secrets.AZURE_CLIENT_ID }}
    tenant-id: ${{ secrets.AZURE_TENANT_ID }}
    subscription-id: ${{ secrets.AZURE_SUBSCRIPTION_ID }}
```

---

## How to Audit Existing Workflows

```bash
# Search for literal strings in env blocks
grep -rn 'env:' .github/workflows/ -A 10 | grep -vE '\$\{\{.*secrets\.' | grep -E ':\s*".+"'

# Look for with: parameters that don't use secrets context
grep -rn 'with:' .github/workflows/ -A 10 | grep -vE '\$\{\{.*secrets\.' | grep -iE '(password|secret|token|key|credential|connection).*:\s*".+"'

# Review run: blocks for inline credentials
grep -rn 'run:' .github/workflows/ -A 5 | grep -iE '(password|secret|token|api.key)='
```

---

## Remediation

If a hardcoded secret is found in a workflow file:

1. **Rotate the credential immediately** — assume it is compromised.
2. Add the value as a [GitHub encrypted secret](https://docs.github.com/en/actions/security-for-github-actions/security-guides/using-secrets-in-github-actions).
3. Update the workflow to reference `${{ secrets.SECRET_NAME }}`.
4. Rewrite Git history to remove the secret from prior commits if feasible, or contact your security team.

---

## References

- [Using secrets in GitHub Actions](https://docs.github.com/en/actions/security-for-github-actions/security-guides/using-secrets-in-github-actions)
- Governance policy: [governance.instructions.md](/.github/instructions/governance.instructions.md) § 2
- Security standards: [security.instructions.md](/.github/instructions/security.instructions.md)
