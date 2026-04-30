# Local Config Pattern

This document defines the standard pattern for managing local configuration files. The goal is to keep secrets, personal identifiers, and environment-specific values **out of source control**, while ensuring every developer can onboard quickly from a committed template.

---

## File Roles

| File | Committed | Purpose |
|------|-----------|---------|
| `app/.env.example` | ✅ Yes | Template with placeholder values for all app environment variables |
| `app/.env` | ❌ No (gitignored) | Developer's local copy with real values |
| `app/.env.local` | ❌ No (gitignored) | Local override layer |
| `iac/TF/terraform.tfvars.example` | ✅ Yes | Template for Terraform variables |
| `iac/TF/terraform.tfvars` | ❌ No (gitignored) | Developer's local Terraform variables |
| `iac/TF/backend.hcl.example` | ✅ Yes | Template for Terraform remote state backend config |
| `iac/TF/backend.hcl` | ❌ No (gitignored) | Developer's local backend config |

---

## What NEVER Goes in Source Control

The following categories of values must **never** appear in a committed file:

- **Tenant IDs** — Azure AD tenant GUIDs
- **Client IDs / App IDs** — service principal GUIDs
- **API keys and tokens** — any bearer token, subscription key, SAS token, or shared secret
- **Connection strings** — Cosmos DB URIs, storage account connection strings
- **Personal aliases** — developer email addresses or UPNs
- **Subscription IDs** — Azure subscription GUIDs tied to real environments
- **Passwords and secrets of any kind**

> **Rule:** If the value is specific to a person, environment, or subscription, it is a secret — gitignore it.

---

## Onboarding Pattern

### Application (Express/Node.js)

```bash
# 1. Copy the example file
cp app/.env.example app/.env

# 2. Fill in your real values (or use development defaults)
# Edit app/.env with your editor

# 3. Start the development server
cd app && NODE_ENV=development PORT=3001 node server.js
```

### Infrastructure (Terraform)

```bash
# 1. Copy templates
cp iac/TF/terraform.tfvars.example iac/TF/terraform.tfvars
cp iac/TF/backend.hcl.example iac/TF/backend.hcl

# 2. Fill in real values from your Azure subscription

# 3. Initialize Terraform
cd iac/TF && terraform init -backend-config=backend.hcl
```

---

## Placeholder Format

Use angle-bracket placeholders that clearly describe the expected value:

```env
# Good — descriptive placeholders
COSMOS_DB_ENDPOINT=https://<your-cosmos-account>.documents.azure.com:443/
AAD_CLIENT_ID=<your-client-id>
AZURE_SUBSCRIPTION_ID=<your-subscription-id>

# Bad — empty or ambiguous
COSMOS_DB_ENDPOINT=
AAD_CLIENT_ID=changeme
```

---

## Application Loading Order

The Express server loads configuration in this priority order:

1. Environment variables (set in shell or by hosting platform)
2. `.env.local` (if present, via dotenv)
3. `.env` (via dotenv)
4. Defaults in code (non-secret values only)

---

## CI/CD

In GitHub Actions, inject secrets via the `secrets` context. **Never** commit a populated `.env` for CI purposes.

```yaml
# GitHub Actions example
- name: Run tests
  env:
    NODE_ENV: test
    COSMOS_DB_ENDPOINT: ${{ secrets.COSMOS_DB_ENDPOINT }}
    AAD_CLIENT_ID: ${{ secrets.AAD_CLIENT_ID }}
```

---

## Required .gitignore Coverage

The repository `.gitignore` must include:

```gitignore
# Environment files
.env
.env.*
!.env.example
!.env.docker.example

# Terraform secrets
terraform.tfvars
backend.hcl
*.tfstate
*.tfstate.backup
*.tfplan
```

---

## Enforcement

- The `config-auditor` agent can scan the repo for violations
- The `.githooks/commit-msg` hook blocks common secret patterns in commit messages
- PR reviews must verify no secret values are introduced
- See also: [`docs/guardrails/env-example.md`](guardrails/env-example.md)

---

## Related

- [`.github/instructions/config.instructions.md`](/.github/instructions/config.instructions.md) — agent instructions for config file handling
- [`docs/guardrails/env-example.md`](guardrails/env-example.md) — .env.example guardrail
- [`.github/instructions/security.instructions.md`](/.github/instructions/security.instructions.md) — broader security standards
