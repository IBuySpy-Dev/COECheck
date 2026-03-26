# AI Foundry — Standalone Terraform Deployment

This directory contains an **independent** Terraform deployment for Azure AI Foundry,
separated from the main `iac/TF/` infrastructure to solve two problems:

1. **Chicken-egg dependency** — AI Foundry previously depended on Application Insights
   and a storage account from the main deployment, forcing sequential deploys. This
   deployment creates its own companion storage + App Insights.
2. **Region flexibility** — GPT-4o model availability varies by region. The main
   deployment uses Sweden Central, but AI models may need East US 2, West US 2, or
   another region. This deployment defaults to `eastus2`.

## Prerequisites

- The **main infrastructure** (`iac/TF/`) must be deployed first — this deployment
  references the existing resource group and (optionally) the app's managed identity.
- Terraform >= 1.9.0
- Azure CLI authenticated (`az login`)

## Quick Start

```powershell
# 1. Get values from main deployment
cd ../TF
terraform output resource_group_name
terraform output user_assigned_identity_principal_id

# 2. Configure this deployment
cd ../TF-ai
Copy-Item backend.hcl.example backend.hcl     # fill in state storage values
Copy-Item terraform.tfvars.example terraform.tfvars  # fill in variable values

# 3. Deploy
./scripts/deploy-ai.ps1 -Action plan    # review changes
./scripts/deploy-ai.ps1 -Action apply   # apply changes
```

## Variables

| Variable | Required | Default | Description |
|----------|----------|---------|-------------|
| `subscription_id` | ✅ | — | Azure Subscription ID |
| `resource_group_name` | ✅ | — | Existing RG from main deployment |
| `location` | | `eastus2` | Region with GPT model availability |
| `ai_foundry_name` | ✅ | — | Name for AI Foundry resources |
| `ai_model_name` | | `gpt-4o` | OpenAI model to deploy |
| `ai_model_version` | | `2024-08-06` | Model version |
| `ai_model_sku` | | `GlobalStandard` | Deployment SKU |
| `ai_model_capacity` | | `10` | TPM capacity (thousands) |
| `app_managed_identity_principal_id` | | `""` | App MI principal ID for RBAC |
| `tags` | | see example | Resource tags |

## Region Notes

Default region is `eastus2`. Common regions with GPT-4o availability:
- `eastus`, `eastus2`, `westus2`, `southcentralus`
- `swedencentral`, `westeurope`, `uksouth`
- `japaneast`, `australiaeast`

Check [Azure OpenAI model availability](https://learn.microsoft.com/en-us/azure/ai-services/openai/concepts/models#model-summary-table-and-region-availability) for the latest.

## Outputs

After `terraform apply`, these outputs are available:

| Output | Description |
|--------|-------------|
| `ai_services_endpoint` | Endpoint URL for the AI Services resource |
| `gpt_deployment_name` | Name of the deployed GPT model |
| `ai_foundry_workspace_name` | Name of the AI Foundry workspace |
| `ai_foundry_project_name` | Name of the AI Foundry project |

Use these values in the app's `.env` file:

```env
AZURE_AI_ENDPOINT=<ai_services_endpoint>
AZURE_AI_DEPLOYMENT=<gpt_deployment_name>
```

## Generating .env Values

The main `iac/TF/scripts/generate-env-from-terraform.ps1` script supports reading
AI variables from this deployment. Pass the `-AITerraformDir` parameter:

```powershell
cd iac/TF/scripts
./generate-env-from-terraform.ps1 -AITerraformDir ../../TF-ai
```
