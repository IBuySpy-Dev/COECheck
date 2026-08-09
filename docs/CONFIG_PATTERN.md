# Local Configuration Pattern

This guide defines how NextRung keeps secrets, personal identifiers, and
environment-specific values out of source control while providing committed
templates for developer onboarding.

## File Roles

| Committed template | Ignored local file | Purpose |
|---|---|---|
| `app/.env.example` | `app/.env` or `app/.env.<environment>` | Application environment variables |
| `iac/TF/terraform.tfvars.example` | `iac/TF/terraform.tfvars` | Terraform input variables |
| `iac/TF/backend.hcl.example` | `iac/TF/backend.hcl` | Terraform backend settings |
| `<name>.template.json` | `<name>.json` or `<name>.local.json` | Component-specific local configuration |

Commit only templates and examples. A live file that contains a value specific
to a person, environment, identity, subscription, or deployed resource must be
ignored.

## JSON Template Companions

When code requires a local JSON configuration file, add a companion named
`<name>.template.json`. Use descriptive angle-bracket placeholders for every
sensitive or environment-specific value.

```json
{
  "tenantId": "<AZURE_TENANT_ID>",
  "clientId": "<AZURE_CLIENT_ID>",
  "serviceEndpoint": "<SERVICE_ENDPOINT>",
  "featureEnabled": false
}
```

Non-sensitive defaults such as booleans, timeouts, and documented feature flags
may use real values. Do not place credentials, real identifiers, personal
aliases, or deployed resource names in a template.

Document where each placeholder comes from without including its value. If the
format supports no comments, use a nearby README or this guide.

## Required Ignore Coverage

At minimum, ignore live environment files, Terraform inputs and state, backend
settings, and local JSON overrides. Preserve explicit exceptions for safe
example files.

```gitignore
.env
.env.*
!.env.example
!.env.docker.example
terraform.tfvars
backend.hcl
*.tfstate
*.tfstate.backup
*.tfplan
*.local.json
```

Add the exact live path when a broad rule would hide a file that should remain
tracked. Verify a new local file before populating it:

```powershell
git check-ignore -v app/.env
git check-ignore -v path/to/settings.local.json
```

If either command produces no matching rule, update `.gitignore` before adding
local values.

## Application Setup

Create the ignored application file from the committed example.

```powershell
Copy-Item app/.env.example app/.env
Set-Location app
```

```bash
cp app/.env.example app/.env
cd app
```

Replace placeholders only in the ignored copy. Development uses `app/.env`.
For another `NODE_ENV`, the server first checks `app/.env.<NODE_ENV>` and falls
back to `app/.env` when the environment-specific file is absent. Existing shell
or hosting-platform variables take precedence because dotenv does not overwrite
them by default.

The example documents the supported variable names and identity-based access
model. Local developers authenticate with their own Azure CLI session when a
cloud dependency is needed. Deployed workloads use managed identity and RBAC.
Do not add a shared credential merely to make local setup resemble production.

## Infrastructure Setup

Create ignored Terraform files from their committed examples, then fill only
the local copies.

```powershell
Copy-Item iac/TF/terraform.tfvars.example iac/TF/terraform.tfvars
Copy-Item iac/TF/backend.hcl.example iac/TF/backend.hcl
git check-ignore -v iac/TF/terraform.tfvars
git check-ignore -v iac/TF/backend.hcl
```

Do not print, attach, or paste populated Terraform input, backend, plan, or state
files into issues, pull requests, logs, or agent conversations.

## CI/CD and Azure

GitHub Actions authenticates to Azure through OIDC federation. Keep deployment
configuration in protected GitHub environments and use repository or environment
variables only for non-secret settings. Never commit populated environment files
for CI/CD and never introduce a long-lived Azure credential when federation or
managed identity is available.

## Before Staging

1. Stage only the template, documentation, and any required `.gitignore` change.
2. Confirm live files are ignored with `git check-ignore -v`.
3. Review `git diff --cached --name-only` for unexpected config files.
4. Review the staged diff for identifiers, credentials, connection strings,
   personal data, and resource-specific endpoints.
5. Stop and unstage the file if any sensitive value appears.

## Related Guidance

- [Environment example guardrail](guardrails/env-example.md)
- [Config safety instruction](../.github/instructions/basecoat-10-core-config.instructions.md)
- [Security instruction](../.github/instructions/basecoat-50-security-security.instructions.md)
