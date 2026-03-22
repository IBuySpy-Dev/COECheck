# Cosmos DB Managed Identity Configuration Guide

This guide explains how to configure Azure Managed Identity for Cosmos DB access in the NextRung application, eliminating the need to store connection strings in your application configuration.

## Overview

Managed Identity provides a secure way for your Azure App Service to access Cosmos DB without storing sensitive connection strings. The application uses managed identity in production. Key-based authentication is supported only for explicit local development fallback.

## Architecture Changes

### New Components Added

1. **Azure Identity Package**: `@azure/identity` for managed identity authentication
2. **CosmosConnectionManager**: Enhanced connection management with fallback support
3. **Environment Configuration**: Support for both development and production scenarios

### Authentication Flow

```
Local Development:
USE_MANAGED_IDENTITY=false → Key-based Authentication → Cosmos DB

Azure Production:
USE_MANAGED_IDENTITY=true → Managed Identity → AAD Token → Cosmos DB
```

## Configuration Steps

### 1. Local Development Setup

For local development, continue using the existing configuration:

```bash
# .env file
USE_MANAGED_IDENTITY=false
COSMOS_DB_ENDPOINT=https://your-cosmos-account.documents.azure.com:443/
# COSMOS_DB_KEY is only for explicit local development fallback
COSMOS_DB_DATABASE=coecheck
```

### 2. Azure Production Setup

#### Option A: Use the PowerShell Script (Recommended)

Run the provided PowerShell script to automatically configure everything:

```powershell
.\scripts\configure-managed-identity.ps1 -ResourceGroupName "your-rg" -AppServiceName "your-app" -CosmosAccountName "your-cosmos"
```

#### Option B: Manual Configuration

1. **Enable System-Assigned Managed Identity for App Service**:
   ```bash
   az webapp identity assign --resource-group your-rg --name your-app-service
   ```

2. **Assign Cosmos DB Roles**:
   ```bash
   # Get the principal ID from step 1
   PRINCIPAL_ID=$(az webapp identity show --resource-group your-rg --name your-app-service --query principalId -o tsv)
   
   # Assign Cosmos DB Account Reader Role
   az role assignment create \
     --assignee $PRINCIPAL_ID \
     --role "Cosmos DB Account Reader Role" \
     --scope /subscriptions/your-sub/resourceGroups/your-rg/providers/Microsoft.DocumentDB/databaseAccounts/your-cosmos
   
   # Assign Cosmos DB Built-in Data Contributor Role
   az cosmosdb sql role assignment create \
     --account-name your-cosmos \
     --resource-group your-rg \
     --scope /subscriptions/your-sub/resourceGroups/your-rg/providers/Microsoft.DocumentDB/databaseAccounts/your-cosmos \
     --principal-id $PRINCIPAL_ID \
     --role-definition-id "00000000-0000-0000-0000-000000000002"
   ```

3. **Configure App Service Environment Variables**:
   ```bash
   az webapp config appsettings set \
     --resource-group your-rg \
     --name your-app-service \
     --settings \
     "USE_MANAGED_IDENTITY=true" \
     "NODE_ENV=production" \
     "COSMOS_DB_ENDPOINT=https://your-cosmos-account.documents.azure.com:443/" \
     "COSMOS_DB_DATABASE=coecheck"
   ```

4. **Do NOT use Cosmos DB keys in production** (for security):
   ```bash
   az webapp config appsettings delete \
     --resource-group your-rg \
     --name your-app-service \
   --setting-names "COSMOS_DB_KEY"
   ```

## Environment Variables Reference

### Development (.env)
```bash
NODE_ENV=development
USE_MANAGED_IDENTITY=false
COSMOS_DB_ENDPOINT=https://your-cosmos-account.documents.azure.com:443/
# COSMOS_DB_KEY should not be present in production
COSMOS_DB_DATABASE=coecheck
```

### Production (Azure App Service Configuration)
```bash
NODE_ENV=production
USE_MANAGED_IDENTITY=true
COSMOS_DB_ENDPOINT=https://your-cosmos-account.documents.azure.com:443/
COSMOS_DB_DATABASE=coecheck
# COSMOS_DB_KEY should NOT be set for security
```

## Troubleshooting

### Common Issues

1. **"Access is denied" errors**:
   - Verify that managed identity is enabled for your App Service
   - Check that the correct roles are assigned to the managed identity
   - Ensure the Cosmos DB firewall allows your App Service

2. **"Failed to get AAD token" errors**:
   - Verify that `USE_MANAGED_IDENTITY=true` is set correctly
   - Check that the App Service has system-assigned managed identity enabled
   - Ensure your App Service is running in Azure (not locally)

3. **Connection timeouts**:
   - Check Cosmos DB firewall settings
   - Verify the COSMOS_DB_ENDPOINT is correct
   - Ensure your App Service region has access to Cosmos DB

### Debugging Steps

1. **Check App Service Managed Identity**:
   ```bash
   az webapp identity show --resource-group your-rg --name your-app-service
   ```

2. **Verify Role Assignments**:
   ```bash
   az role assignment list --assignee your-principal-id --scope your-cosmos-resource-id
   ```

3. **Check Application Logs**:
   - Look for "Using Managed Identity for Cosmos DB authentication" in logs
   - Check for any authentication error messages
   - Verify fallback behavior if configured

## Security Benefits

### Before (Key-based Authentication)
- ❌ Connection strings stored in application configuration
- ❌ Keys can be accidentally exposed in logs or source code
- ❌ Manual key rotation required
- ❌ Keys have full access scope

### After (Managed Identity)
- ✅ No secrets stored in application configuration
- ✅ Azure manages authentication automatically
- ✅ Automatic token rotation
- ✅ Granular permissions through RBAC
- ✅ Audit trail through Azure AD logs

## Code Changes Summary

### New Files
- `config/cosmos-connection-manager.js`: Enhanced connection management
- `.env.production`: Production environment template
- `scripts/configure-managed-identity.ps1`: Azure configuration script

### Modified Files
- `config/data.js`: Updated to use new connection manager
- `.env`: Added managed identity configuration options
- `package.json`: Added `@azure/identity` dependency

## Testing

### Local Development
1. Ensure `USE_MANAGED_IDENTITY=false` in `.env`
2. Start the application: `npm start`
3. Verify connection using existing Cosmos DB key

### Azure Production
1. Deploy code with managed identity support
2. Configure Azure resources using the PowerShell script
3. Verify application logs show "Using Managed Identity for Cosmos DB authentication"
4. Test application functionality

## Best Practices

1. **Never commit production secrets**: Use managed identity in production
2. **Use specific roles**: Assign minimum required permissions
3. **Monitor access**: Enable Azure AD audit logs
4. **Test fallback**: Ensure graceful degradation when authentication fails
5. **Document changes**: Keep track of role assignments and configurations

## Support

For additional help:
1. Check Azure App Service logs for authentication errors
2. Verify Cosmos DB metrics for connection attempts
3. Review Azure AD sign-in logs for managed identity authentication
4. Test connection using Azure CLI with the same managed identity
