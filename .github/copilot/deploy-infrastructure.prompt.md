---
description: Deploy Milepost infrastructure using Terraform bootstrap flow
---

# Infrastructure Deployment

Deploy or update Milepost Azure infrastructure using the Terraform bootstrap flow.

## Prerequisites

- Azure CLI authenticated (`az login`)
- Terraform >= 1.9.0 installed
- GitHub CLI authenticated (for secrets)
- Correct subscription set (`az account set --subscription <id>`)

## Bootstrap Flow (First Time)

```
1. scripts/bootstrap-permissions.ps1              → Grant RBAC for user/SP
2. iac/TF/scripts/run-bootstrap-remote-state.ps1  → Create state storage
3. Copy backend.hcl.example → backend.hcl         → Fill with state storage values
4. iac/TF/scripts/terraform-init.ps1              → Initialize with remote backend
5. terraform plan -var-file=terraform.tfvars       → Review changes
6. terraform apply -var-file=terraform.tfvars      → Deploy infrastructure
7. iac/TF/scripts/set-github-secrets-from-terraform.ps1  → Populate GH secrets
8. iac/TF/scripts/generate-env-from-terraform.ps1       → Generate app/.env
```

## Incremental Changes

```
cd iac/TF
terraform plan -var-file=terraform.tfvars
terraform apply -var-file=terraform.tfvars
```

## Security Rules

- NEVER output subscription IDs, tenant IDs, client secrets, or resource names
- NEVER read or display contents of `terraform.tfvars` or `backend.hcl`
- Always use `<placeholder>` values in examples
- Use `terraform.tfvars.example` as reference, not the real file
