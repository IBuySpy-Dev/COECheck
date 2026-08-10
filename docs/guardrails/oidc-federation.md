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

1. Prefer Terraform (`iac/TF/github_oidc.tf`, #445): each env stack creates **dedicated** deploy app `gha-{workload}-{env}` (not the user MSAL app)
2. Federated credentials with **matching issuer** (see Enterprise issuer below):
   - Issuer (public): `https://token.actions.githubusercontent.com`
   - Issuer (GHEC custom policy): `https://token.actions.githubusercontent.com/<enterprise-slug>`
   - Subject: lane-scoped `repo:<org>/<repo>:environment:<lane>` (plus master/PR as needed)
   - Audience: `api://AzureADTokenExchange` (no exceptions in this repo)
3. RBAC: **RG Owner** on that environment's resource group only — not subscription Contributor
4. Directory role: **Application Developer** by default (not Application Administrator)
5. Store `AZURE_CLIENT_ID` as a **GitHub Environment secret** for that lane (`set-github-secrets-from-terraform.ps1 -Environment dev|staging|prod`); tenant/subscription may remain repo-level
6. Scripts: `scripts/setup-github-oidc.ps1` / `.sh` (bootstrap) or Terraform apply + secrets sync

## Enterprise issuer (#359 / AADSTS700211)

GitHub Enterprise Cloud can customize the Actions OIDC issuer to include the enterprise slug.
Entra federated identity credentials must use the **exact** `iss` claim from the workflow token.

| Symptom | Cause | Fix |
|---------|-------|-----|
| `AADSTS700211` / issuer invalid | FIC issuer is public default but tokens use `…/<slug>` (or reverse) | Re-run bootstrap with `-EnterpriseSlug` / `--enterprise-slug`, or set `github_oidc_issuer` in tfvars |
| Subject mismatch | Wrong case (`Production` vs `prod`) or wrong repo path | Subjects are case-sensitive; use lowercase GitHub Environment names |

**This repo:** Terraform default is `https://token.actions.githubusercontent.com/ibuyspy`. Bootstrap scripts resolve the same for `IBuySpy-Dev/*` owners.

## Violations

- Any workflow using `client-secret` parameter in `azure/login`
- Any GitHub Secret named `AZURE_CLIENT_SECRET` or `ARM_CLIENT_SECRET`
- Any workflow setting `ARM_CLIENT_SECRET` as an environment variable

## References

- [Azure OIDC with GitHub Actions](https://learn.microsoft.com/en-us/azure/developer/github/connect-from-azure)
- Governance instructions §11

## ACR authentication (#446)

Container Registry **admin account must stay disabled** (cr_admin_enabled = false, TF-validated).

| Action | Identity | Role |
|--------|----------|------|
| docker push / build workflow | GitHub OIDC deploy SP | **AcrPush** |
| Runtime pull (ACA / App Service) | App user-assigned MI | **AcrPull** |

Workflows use z acr login --expose-token after zure/login@v2 — never admin username/password secrets.
