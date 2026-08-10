# NextRung Terraform Configuration

This directory contains Terraform configuration for deploying NextRung infrastructure to Azure.

## Private networking + Service Connector (#552)

| Flag | Default | Role |
|------|---------|------|
| `enable_private_networking` | `true` | VNet, PE subnet, ACA infra subnet, Private DNS, PE (Cosmos Sql, Storage blob+web, ACR if Premium) |
| `enable_service_connector` | `true` | `Microsoft.ServiceLinker` ACA→Cosmos and ACA→Storage with **user-assigned MI** (auth/env only; no double PE) |

- Storage origin stays private (`public_network_access_enabled = false`). Cosmos public access is disabled when PE is on.
- **Do not** add durable storage/Cosmos firewall IP allowlists for app traffic — PE + ACA VNet only.
- Edge Front Door private origin (Premium) consumes platform PE outputs after platform apply (ADR-003/004).
- Outputs → GitHub secrets/vars via `scripts/set-github-secrets-from-terraform.ps1` (no hand-authored CI tfvars).

## Quick Start (Recommended)

The bootstrap script handles remote state storage, configuration files, and Terraform initialization in a single command.

**Prerequisites:** [Azure CLI](https://learn.microsoft.com/cli/azure/install-azure-cli), [Terraform ≥ 1.9](https://developer.hashicorp.com/terraform/downloads), [jq](https://jqlang.github.io/jq/download/) (Bash only)

### Bash (Linux / macOS / WSL)

```bash
# Preview what will happen (no changes made)
./scripts/bootstrap-infra.sh --dry-run

# Run the bootstrap — prompts for subscription ID and environment
./scripts/bootstrap-infra.sh

# Fully non-interactive
./scripts/bootstrap-infra.sh \
  --subscription YOUR_SUBSCRIPTION_ID \
  --env dev \
  --location "Sweden Central"
```

### PowerShell (Windows)

```powershell
# Preview what will happen (no changes made)
.\scripts\bootstrap-infra.ps1 -DryRun

# Run the bootstrap — prompts for subscription ID and environment
.\scripts\bootstrap-infra.ps1

# Fully non-interactive
.\scripts\bootstrap-infra.ps1 `
  -SubscriptionId "YOUR_SUBSCRIPTION_ID" `
  -EnvSuffix "dev" `
  -Location "Sweden Central"
```

The script will:
1. Verify prerequisites (az CLI, Terraform, jq)
2. Log in to Azure (if needed)
3. Create the state resource group and storage account
4. Assign RBAC roles for state access
5. Generate `backend.hcl` and `terraform.tfvars` from templates
6. Run `terraform init`

After bootstrap completes, review `terraform.tfvars`, then run `terraform plan` and `terraform apply`.

---

## Manual Setup (Alternative)

If you prefer to set up each component manually, follow the steps below.

### 1. Remote State Storage

See [STATE_SETUP.md](STATE_SETUP.md) for detailed instructions, or use the existing script:

```powershell
.\iac\TF\scripts\bootstrap-remote-state.ps1 `
  -SubscriptionId "YOUR_SUBSCRIPTION_ID" `
  -TenantId "YOUR_TENANT_ID" `
  -ResourceGroupName "rg-NextRung-STATE" `
  -Location "Sweden Central" `
  -StorageAccountNames @("stNextRungstatedev") `
  -AssignRole
```

### 2. Configuration Files

1. Copy the example configuration (do not edit the example directly and do not commit your real tfvars):
   ```bash
   cp terraform.tfvars.example terraform.tfvars
   ```

2. Edit `terraform.tfvars` with your environment-specific values (this file is gitignored):
   - Replace `YOUR_ENV_ID` with your environment identifier (e.g., `dev`, `prod`, `staging`)
   - Replace `YOUR_SUBSCRIPTION_ID` with your Azure subscription ID
   - Replace `YOUR_TENANT_ID` with your Azure tenant ID
   - Replace `YOUR_ORG/YOUR_REPO` with your GitHub organization and repository
   - Update IP addresses and hostnames as needed

3. Copy and edit `backend.hcl.example` → `backend.hcl` (gitignored):
   ```bash
   cp backend.hcl.example backend.hcl
   # Edit backend.hcl with your state storage values
   ```

### 3. Initialize and Deploy

```bash
terraform init -reconfigure -backend-config=backend.hcl
terraform plan
terraform apply
```

### 4. Permissions

Grant deployment RBAC roles (requires admin privileges):

```bash
./scripts/bootstrap-permissions.sh        # Bash
.\scripts\bootstrap-permissions.ps1       # PowerShell
```

## Required Variables

| Variable | Description | Example |
|----------|-------------|---------|
| `resource_group_name` | Azure Resource Group name | `rg-NextRung-dev` |
| `app_insights_name` | Application Insights name | `appi-NextRung-dev` |
| `search_name` | Azure Search Service name | `srch-NextRung-dev` |
| `storage_account_name` | Storage account name | `stNextRungdev` |
| `cdn_profile_name` | CDN Profile name | `cdnp-NextRung-dev` |
| `cdn_endpoint_name` | CDN Endpoint name | `cdne-NextRung-dev` |
| `app_service_plan_name` | App Service Plan name | `asp-NextRung-dev` |
| `app_service_name` | App Service name | `app-NextRung-dev` |
| `cosmos_db_account_name` | Cosmos DB account name | `cosmos-NextRung-dev` |
| `apim_name` | API Management service name | `apim-NextRung-dev` |
| `managed_storage_account_name` | Managed storage account name | `stNextRungdevmi` |
| `acr_name` | Container Registry name | `acrNextRungdev` |
| `aca_environment_name` | Container Apps Environment name | `acae-NextRung-dev` |
| `aca_app_name` | Container App name | `aca-NextRung-dev` |

## Application Insights (all app hosts)

Platform owns **one** Application Insights component (`module.app_insights`). It is wired to every supported runtime host:

| Host | Env vars (IaC) | Cloud role |
|------|----------------|------------|
| **App Service** | `APPLICATIONINSIGHTS_CONNECTION_STRING`, `APPINSIGHTS_INSTRUMENTATIONKEY`, `APPINSIGHTS_CLOUD_ROLE_NAME` | `var.app_service_name` |
| **ACA** | same trio on container `env` | `var.aca_app_name` |
| **Local `.env`** | via `scripts/generate-env-from-terraform.ps1` | `nextrung-local` |

Outputs: `app_insights_name`, `app_insights_id`, `app_insights_connection_string` (sensitive), `app_insights_instrumentation_key` (sensitive), `app_insights_app_id`.

App code (`app/config/appInsights.js`) also derives cloud role from `CONTAINER_APP_NAME` / `WEBSITE_SITE_NAME` when the explicit role env is missing, and can parse instrumentation key from the connection string (ACA historically had CS only).

> ACA `lifecycle.ignore_changes` on `template` means new AI env keys land on greenfield or when the **release** pipeline updates the revision — not on PE/SC platform applies. App Service `app_settings` update on platform apply.

## GitHub Actions Integration

GitHub Actions workflows use the `AZURE_RESOURCE_GROUP` secret to reference the resource group. Ensure this secret matches your `resource_group_name` value in `terraform.tfvars`.

## Environment-Specific Naming

This configuration supports multiple environments by using configurable resource names. Consider this naming pattern:

- **Development:** `rg-NextRung-dev`, `app-NextRung-dev`, etc.
- **Staging:** `rg-NextRung-staging`, `app-NextRung-staging`, etc.
- **Production:** `rg-NextRung-prod`, `app-NextRung-prod`, etc.

**Note:** Azure resource names have specific requirements (length, character restrictions). Ensure your naming follows Azure conventions.