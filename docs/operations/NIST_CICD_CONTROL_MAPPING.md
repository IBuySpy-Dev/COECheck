# NIST control mapping — CI/CD & platform (#465 / AUDIT-023)

Lightweight mapping of NextRung controls to NIST SP 800-53 family intent (not a formal ATO package).

| NIST family | Control intent | Evidence in this repo |
|-------------|----------------|------------------------|
| **AC** Access Control | Least privilege identities | OIDC deploy SP + MI; no deploy client secrets ([oidc-federation](../guardrails/oidc-federation.md), #445) |
| **AC** | Environment separation | GitHub Environments dev/staging/prod ([DEPLOYMENT_LANES](./DEPLOYMENT_LANES.md)) |
| **AU** Audit & Accountability | Deploy correlation | `deploy-observability` + App Insights ([OBSERVABILITY](./OBSERVABILITY.md)) |
| **CM** Configuration Mgmt | IaC + config-as-code | Terraform `iac/TF`; GitHub baseline (#449) |
| **CM** | Naming standards | CAF generator + checks (#459) |
| **IA** Identification & Auth | Workload identity | Managed identity Cosmos/Storage; Entra MSAL users |
| **RA** Risk Assessment | Image vulns | Trivy CRITICAL gate (#456) |
| **SA** System & Services Acq | Supply chain | Pinned Actions SHAs; OIDC |
| **SI** System Integrity | Secret scanning | Secret Scan required check; no keys in TF for data plane |
| **SI** | Artifact integrity | SHA image tags; fail-closed zip artifact (#448) |
| **CP** Contingency | Rollback | Prior SHA/image redeploy ([RUNBOOKS](./RUNBOOKS.md)) |
| **IR** Incident Response | Procedures | [INCIDENT_RESPONSE.md](./INCIDENT_RESPONSE.md), [ON_CALL.md](./ON_CALL.md) |

## Gaps / residual

- Formal continuous monitoring dashboards-as-code (optional)
- Secretless Entra OBO (cert/FIC) — [APP_IDENTITY_SECRETS.md](./APP_IDENTITY_SECRETS.md)
- Org shared runners cutover — #358 open

## Maintenance

Update this table when closing audit issues or changing required checks.
