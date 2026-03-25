# Terraform Deployment Guide for NextRung with Managed Identity

This guide explains how to deploy the NextRung application using Terraform with enhanced security through Azure Managed Identity for Cosmos DB access.

## Overview of Changes

The Terraform configuration has been updated to:

1. **Enable AAD-only authentication** for Cosmos DB (disable local authentication)
2. **Create custom Cosmos DB role definitions** for granular permissions
3. **Assign proper roles** to both the app's managed identity and current user
4. **Configure App Service** with managed identity environment variables
5. **Remove connection strings** from application configuration

## Prerequisites

1. **Azure CLI** installed and authenticated
2. **Terraform** installed (v1.0+ recommended)
3. **Proper Azure permissions**:
   - Contributor or Owner on the subscription/resource group
   - Azure AD Global Administrator or Application Administrator (for AAD app registration)

## Directory Structure

```
iac/TF/
├── main.tf                     # Main configuration with managed identity setup
├── appservice.tf              # App Service configuration with Cosmos DB settings
├── variables.tf               # Input variables
├── outputs.tf                 # Output values including managed identity info
├── provider.tf                # Azure provider configuration
├── terraform.tfvars          # Variable values
└── modules/
    ├── cosmos_db/
    │   ├── main.tf            # Cosmos DB with AAD auth and role assignments
    │   ├── variables.tf       # Cosmos DB module variables
    │   └── outputs.tf         # Cosmos DB outputs
    ├── security/
    │   ├── main.tf            # Managed identity and AAD app registration
    │   ├── variables.tf       # Security module variables
    │   └── outputs.tf         # Identity and app outputs
    └── [other modules...]
```

## Key Configuration Changes

### Cosmos DB Module Updates

**Enhanced Security:**
```terraform
# AAD-only authentication enabled
local_authentication_disabled = true

# Custom role definition for data operations
resource "azurerm_cosmosdb_sql_role_definition" "cosmos_data_contributor" {
  permissions {
    data_actions = [
      "Microsoft.DocumentDB/databaseAccounts/readMetadata",
      "Microsoft.DocumentDB/databaseAccounts/sqlDatabases/containers/items/*",
      "Microsoft.DocumentDB/databaseAccounts/sqlDatabases/containers/*"
    ]
  }
}
```

**Role Assignments:**
- App's managed identity gets Cosmos DB data contributor access
- Current user gets development access for local testing
- Both get account reader role for metadata operations

### App Service Configuration

**Environment Variables:**
```terraform
app_settings = {
  "USE_MANAGED_IDENTITY" = "true"
  "COSMOS_DB_ENDPOINT"   = module.cosmos_db.cosmos_db_endpoint
  "COSMOS_DB_DATABASE"   = module.cosmos_db.cosmos_database_name
  "NODE_ENV"             = "production"
  # No COSMOS_DB_KEY for security
}
```

## Deployment Steps

### 1. Initialize Terraform

```bash
# Navigate to the Terraform directory
cd iac/TF

# Initialize Terraform
terraform init
```

### 2. Review and Update Variables

Check `terraform.tfvars` and update as needed:

```hcl
resource_group_name      = "rg-NextRung-YOUR_ENV_ID"
location                 = "East US"
app_service_name         = "app-NextRung-YOUR_ENV_ID"
cosmos_db_account_name   = "cosmos-NextRung-YOUR_ENV_ID"
cosmos_db_database_name  = "NextRung"
tenant_id                = "your-azure-ad-tenant-id"
```

### 3. Plan the Deployment

```bash
# Review what will be created
terraform plan -out=tfplan

# Review the plan output carefully, especially:
# - Managed identity creation
# - Cosmos DB role assignments
# - App Service configuration
```

### 4. Apply the Configuration

```bash
# Deploy the infrastructure
terraform apply tfplan
```

### 5. Verify the Deployment

```bash
# Check the outputs
terraform output

# Key outputs to verify:
# - cosmos_db_endpoint
# - user_assigned_identity_client_id
# - current_user_object_id
# - deployment_summary
```

## Post-Deployment Configuration

### 1. Deploy Application Code

Deploy your updated application code that includes the managed identity changes:

```bash
# Example using Azure CLI
az webapp deployment source config-zip \
  --resource-group rg-NextRung-YOUR_ENV_ID \
  --name app-NextRung-YOUR_ENV_ID \
  --src path/to/your/app.zip
```

### 2. Verify Cosmos DB Access

Check that the managed identity can access Cosmos DB:

```bash
# Check role assignments
az cosmosdb sql role assignment list \
  --account-name cosmos-NextRung-YOUR_ENV_ID \
  --resource-group rg-NextRung-YOUR_ENV_ID

# Check App Service logs
az webapp log tail \
  --resource-group rg-NextRung-YOUR_ENV_ID \
  --name app-NextRung-YOUR_ENV_ID
```

## Local Development Setup

For local development, you'll need to authenticate with Azure CLI:

```bash
# Authenticate with Azure CLI
az login

# Set the subscription
az account set --subscription your-subscription-id

# Update local .env file
USE_MANAGED_IDENTITY=true
COSMOS_DB_ENDPOINT=https://cosmos-NextRung-YOUR_ENV_ID.documents.azure.com:443/
COSMOS_DB_DATABASE=NextRung
# No COSMOS_DB_KEY needed
```

## Troubleshooting

### Common Issues

1. **"Access is denied" for Cosmos DB:**
   ```bash
   # Check role assignments
   az role assignment list --assignee $(az account show --query user.name -o tsv) --scope /subscriptions/your-sub/resourceGroups/your-rg/providers/Microsoft.DocumentDB/databaseAccounts/your-cosmos
   ```

2. **Managed Identity not working:**
   ```bash
   # Verify managed identity is assigned
   az webapp identity show --resource-group your-rg --name your-app
   
   # Check role assignments for the managed identity
   az role assignment list --assignee managed-identity-principal-id
   ```

3. **App Service environment variables not set:**
   ```bash
   # Check app settings
   az webapp config appsettings list --resource-group your-rg --name your-app
   ```

### Debugging Steps

1. **Check Terraform state:**
   ```bash
   terraform state list | grep cosmos
   terraform state list | grep security
   ```

2. **Verify resource creation:**
   ```bash
   # Check Cosmos DB
   az cosmosdb show --resource-group your-rg --name your-cosmos
   
   # Check managed identity
   az identity show --resource-group your-rg --name id-your-app
   ```

3. **Review logs:**
   ```bash
   # App Service logs
   az webapp log tail --resource-group your-rg --name your-app
   
   # Cosmos DB metrics
   az monitor metrics list --resource /subscriptions/your-sub/resourceGroups/your-rg/providers/Microsoft.DocumentDB/databaseAccounts/your-cosmos
   ```

## Security Benefits

### Before (Key-based Authentication)
- ❌ Connection strings in configuration
- ❌ Keys can be exposed in logs
- ❌ Manual key rotation
- ❌ Full access permissions

### After (Managed Identity with Terraform)
- ✅ No secrets in configuration
- ✅ Infrastructure as Code security
- ✅ Automatic credential management
- ✅ Granular permissions via custom roles
- ✅ Audit trail through Azure AD
- ✅ Both production and development access managed

## Cleanup

To remove all resources created by Terraform:

```bash
# Destroy all resources
terraform destroy

# Confirm by typing 'yes' when prompted
```

**⚠️ Warning:** This will delete all resources including the Cosmos DB database and all data.

## Support and Best Practices

1. **Version Control:** Always commit your Terraform state to a secure backend
2. **Secrets Management:** Use Azure Key Vault for additional secrets
3. **Environment Separation:** Use separate Terraform workspaces for dev/staging/prod
4. **Monitoring:** Enable Azure Monitor and Application Insights
5. **Backup:** Ensure Cosmos DB backup policies are configured

For additional help, refer to:
- Azure Cosmos DB documentation
- Azure Managed Identity documentation  
- Terraform Azure Provider documentation
