# OIDC Federation — Guardrail

## Rule

All GitHub Actions workflows authenticating to Azure **must** use OIDC federated credentials via `azure/login@v2`. Storing service principal client secrets (`AZURE_CLIENT_SECRET`) as GitHub Secrets is **forbidden**.

## Required Pattern

```yaml
permissions:
  id-token: write  # Required for OIDC token issuance

steps:
  - uses: azure/login@v2
    with:
      client-id: ${{ secrets.AZURE_CLIENT_ID }}
      tenant-id: ${{ secrets.AZURE_TENANT_ID }}
      subscription-id: ${{ secrets.AZURE_SUBSCRIPTION_ID }}
```

## Why

- Client secrets expire and require rotation — OIDC tokens are short-lived and auto-issued
- Stored secrets can be exfiltrated from CI logs or environment dumps
- OIDC provides cryptographic proof of workflow identity without long-lived credentials
- Azure AD federated credentials scope access to specific repos, branches, and environments

## Bootstrap

1. Create an Azure AD App Registration (or use existing)
2. Add a federated credential:
   - Issuer: `https://token.actions.githubusercontent.com`
   - Subject: `repo:<org>/<repo>:ref:refs/heads/master` (or environment/branch pattern)
   - Audience: `api://AzureADTokenExchange`
3. Grant the app registration appropriate Azure RBAC roles
4. Store only `AZURE_CLIENT_ID`, `AZURE_TENANT_ID`, `AZURE_SUBSCRIPTION_ID` as GitHub Secrets

## Violations

- Any workflow using `client-secret` parameter in `azure/login`
- Any GitHub Secret named `AZURE_CLIENT_SECRET` or `ARM_CLIENT_SECRET`
- Any workflow setting `ARM_CLIENT_SECRET` as an environment variable

## References

- [Azure OIDC with GitHub Actions](https://learn.microsoft.com/en-us/azure/developer/github/connect-from-azure)
- Governance instructions §11
