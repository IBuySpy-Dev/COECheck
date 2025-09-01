# COECheck Terraform Configuration

This directory contains Terraform configuration for deploying COECheck infrastructure to Azure.

## Configuration Setup

### 1. Environment Variables

The Terraform configuration is now fully configurable for different environments. All resource names must be provided via `terraform.tfvars` or environment variables.

### 2. Creating Your Configuration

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

### 3. Required Variables

The following variables **must** be provided in `terraform.tfvars`:

| Variable | Description | Example |
|----------|-------------|---------|
| `resource_group_name` | Azure Resource Group name | `rg-coecheck-dev` |
| `app_insights_name` | Application Insights name | `appi-coecheck-dev` |
| `search_name` | Azure Search Service name | `srch-coecheck-dev` |
| `storage_account_name` | Storage account name | `stcoecheckdev` |
| `cdn_profile_name` | CDN Profile name | `cdnp-coecheck-dev` |
| `cdn_endpoint_name` | CDN Endpoint name | `cdne-coecheck-dev` |
| `app_service_plan_name` | App Service Plan name | `asp-coecheck-dev` |
| `app_service_name` | App Service name | `app-coecheck-dev` |
| `cosmos_db_account_name` | Cosmos DB account name | `cosmos-coecheck-dev` |
| `apim_name` | API Management service name | `apim-coecheck-dev` |
| `managed_storage_account_name` | Managed storage account name | `stcoecheckdevmi` |
| `acr_name` | Container Registry name | `acrcoecheckdev` |
| `aca_environment_name` | Container Apps Environment name | `acae-coecheck-dev` |
| `aca_app_name` | Container App name | `aca-coecheck-dev` |

### 4. GitHub Actions Integration

GitHub Actions workflows use the `AZURE_RESOURCE_GROUP` secret to reference the resource group. Ensure this secret matches your `resource_group_name` value in `terraform.tfvars`.

## Usage

1. **Initialize Terraform:**
   ```bash
   terraform init
   ```

2. **Plan deployment:**
   ```bash
   terraform plan
   ```

3. **Apply configuration:**
   ```bash
   terraform apply
   ```

## Backend Configuration

For production use, configure remote state storage by (do not commit backend.hcl):

1. Copy `backend.hcl.example` to `backend.hcl` (backend.hcl is gitignored)
2. Update values in `backend.hcl` for your state storage
3. Initialize with backend:
   ```bash
   terraform init -reconfigure -backend-config=backend.hcl
   ```

## Environment-Specific Naming

This configuration supports multiple environments by using configurable resource names. Consider this naming pattern:

- **Development:** `rg-coecheck-dev`, `app-coecheck-dev`, etc.
- **Staging:** `rg-coecheck-staging`, `app-coecheck-staging`, etc.
- **Production:** `rg-coecheck-prod`, `app-coecheck-prod`, etc.

**Note:** Azure resource names have specific requirements (length, character restrictions). Ensure your naming follows Azure conventions.