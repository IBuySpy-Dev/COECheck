# Guardrail: CAF Naming Conventions for Azure Resources

**Status:** Active
**Applies to:** All Azure resources provisioned by this repository or any repo that inherits from it.

---

## Rule

All Azure resources **MUST** follow [Microsoft Cloud Adoption Framework (CAF) naming conventions](https://learn.microsoft.com/azure/cloud-adoption-framework/ready/azure-best-practices/resource-naming).

Non-compliant resource names will be rejected during code review and should be caught by validation tooling before deployment.

---

## NextRung implementation

- **Generator:** `iac/TF/naming.tf` → `local.generated` / `local.names`
- **Base tokens only:** `application_name` (workload), `environment`, `location`, optional `name_instance`
- **Do not** hardcode env-specific resource names as Terraform variable defaults
- **Brownfield lock-in:** optional overrides (`default = null`) + CI secrets/vars from `set-github-secrets-from-terraform.ps1`
- **App Cosmos container IDs** (Assessments, Users, …) are data-plane schema names in `local.app_cosmos_containers` — not Azure CAF resource names

### Repo naming table (platform `iac/TF`)

| Resource | Pattern | Example (`nextrung` / `dev`) |
|----------|---------|------------------------------|
| Resource Group | `rg-{workload}-{env}` | `rg-nextrung-dev` |
| App Insights | `appi-{workload}-{env}` | `appi-nextrung-dev` |
| App Service | `app-{workload}-{env}` | `app-nextrung-dev` |
| App Service Plan | `asp-{workload}-{env}` | `asp-nextrung-dev` |
| Cosmos account | `cosmos-{workload}-{env}` | `cosmos-nextrung-dev` |
| Cosmos database | `{workload}` | `nextrung` |
| Container Apps env | `acae-{workload}-{env}` | `acae-nextrung-dev` |
| Container App | `aca-{workload}-{env}` | `aca-nextrung-dev` |
| Log Analytics | `log-{workload}-{env}` | `log-nextrung-dev` |
| VNet | `vnet-{workload}-{env}` | `vnet-nextrung-dev` |
| PE / network suffix | `{workload}-{env}` | `pe-cosmos-nextrung-dev` |
| Load Test | `alt-{workload}-{env}` | `alt-nextrung-dev` |
| Search | `srch-{workload}-{env}` | `srch-nextrung-dev` |
| APIM | `apim-{workload}-{env}` | `apim-nextrung-dev` |
| Storage (static origin) | `st{workload}{env}{instance}` ≤24 | `stnextrungdev` + 4-char instance |
| ACR | `acr{workload}{env}{instance}` ≤50 | `acrnextrungdev` + 4-char instance |

`{instance}` defaults to `md5(subscription_id\|workload\|env)[:4]` for stable uniqueness. Override only to preserve legacy global names (e.g. ACR suffix).

### Placeholder Definitions

| Placeholder | Description | Example values |
|-------------|-------------|----------------|
| `{workload}` | `var.application_name` (lowercase) | `nextrung` |
| `{env}` | `var.environment` | `dev`, `test`, `stage`, `prod` |
| `{location}` | Azure region (normalized) | `eastus2` |
| `{instance}` | Stable uniqueness token | md5-derived 4 chars |

---

## Validation Rules

### Character Limits and Constraints

| Resource | Max Length | Allowed Characters |
|----------|-----------|-------------------|
| Resource Group | 90 | Alphanumerics, hyphens, underscores, periods, parentheses |
| Container App | 32 | Lowercase alphanumerics and hyphens |
| Container Registry | 50 | Alphanumerics only (no hyphens or special characters) |
| Storage Account | 24 | Lowercase alphanumerics only |
| Key Vault | 24 | Alphanumerics and hyphens; must start with a letter |

### How to Validate

1. **Manual review** — Check resource names in Bicep/Terraform files against the naming table above before opening a PR.
2. **Azure Policy** — Deploy `Require tag and its value on resources` or custom naming policies to enforce conventions at the subscription level.
3. **CI linting** — Use tools like [PSRule for Azure](https://azure.github.io/PSRule.Rules.Azure/) to validate naming conventions in pull request checks.

---

## References

- [CAF — Define your naming convention](https://learn.microsoft.com/azure/cloud-adoption-framework/ready/azure-best-practices/resource-naming)
- [CAF — Abbreviations for Azure resource types](https://learn.microsoft.com/azure/cloud-adoption-framework/ready/azure-best-practices/resource-abbreviations)
- [Azure naming rules and restrictions](https://learn.microsoft.com/azure/azure-resource-manager/management/resource-name-rules)

### Automated enforcement (#459)

- `iac/TF/caf_checks.tf` — `check` blocks on effective `local.names` (fails plan on drift).
- `scripts/validate-caf-naming.sh` — static generator prefix gate in `10-infra-plan`.

Brownfield overrides in `local.names` may differ from generated CAF names; `caf_checks.tf` validates **generated** names so greenfield stays compliant while lock-in overrides remain allowed.
