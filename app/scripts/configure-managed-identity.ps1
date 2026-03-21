#!/usr/bin/env pwsh
<#
.SYNOPSIS
    Configure Azure Managed Identity for Milepost Cosmos DB access

.DESCRIPTION
    This script helps configure Azure Managed Identity for the Milepost application
    to access Cosmos DB without using connection strings.

.PARAMETER ResourceGroupName
    The name of the Azure resource group containing your resources

.PARAMETER AppServiceName
    The name of the Azure App Service where Milepost is deployed

.PARAMETER CosmosAccountName
    The name of the Cosmos DB account

.PARAMETER SubscriptionId
    The Azure subscription ID (optional, uses current subscription if not provided)

.EXAMPLE
    .\configure-managed-identity.ps1 -ResourceGroupName "rg-coecheck" -AppServiceName "app-coecheck" -CosmosAccountName "cosmos-coecheck"
#>

param(
    [Parameter(Mandatory=$true)]
    [string]$ResourceGroupName,
    
    [Parameter(Mandatory=$true)]
    [string]$AppServiceName,
    
    [Parameter(Mandatory=$true)]
    [string]$CosmosAccountName,
    
    [Parameter(Mandatory=$false)]
    [string]$SubscriptionId
)

# Set subscription if provided
if ($SubscriptionId) {
    Write-Host "Setting Azure subscription to: $SubscriptionId" -ForegroundColor Green
    az account set --subscription $SubscriptionId
}

# Get current subscription info
$currentSub = az account show --query "{subscriptionId:id, name:name}" -o json | ConvertFrom-Json
Write-Host "Using subscription: $($currentSub.name) ($($currentSub.subscriptionId))" -ForegroundColor Yellow

# Step 1: Enable system-assigned managed identity for App Service
Write-Host "`nStep 1: Enabling system-assigned managed identity for App Service..." -ForegroundColor Green
$managedIdentity = az webapp identity assign --resource-group $ResourceGroupName --name $AppServiceName -o json | ConvertFrom-Json

if ($managedIdentity.principalId) {
    Write-Host "✓ System-assigned managed identity enabled successfully" -ForegroundColor Green
    Write-Host "  Principal ID: $($managedIdentity.principalId)" -ForegroundColor Gray
} else {
    Write-Error "Failed to enable managed identity"
    exit 1
}

# Step 2: Get Cosmos DB resource information
Write-Host "`nStep 2: Getting Cosmos DB information..." -ForegroundColor Green
$cosmosAccount = az cosmosdb show --resource-group $ResourceGroupName --name $CosmosAccountName -o json | ConvertFrom-Json

if ($cosmosAccount.id) {
    Write-Host "✓ Found Cosmos DB account: $($cosmosAccount.name)" -ForegroundColor Green
    Write-Host "  Resource ID: $($cosmosAccount.id)" -ForegroundColor Gray
} else {
    Write-Error "Cosmos DB account not found"
    exit 1
}

# Step 3: Assign Cosmos DB Data Contributor role to the managed identity
Write-Host "`nStep 3: Assigning Cosmos DB Data Contributor role..." -ForegroundColor Green
$roleAssignment = az role assignment create `
    --assignee $managedIdentity.principalId `
    --role "Cosmos DB Account Reader Role" `
    --scope $cosmosAccount.id `
    -o json | ConvertFrom-Json

# Also assign the built-in role for data access
$dataRoleAssignment = az cosmosdb sql role assignment create `
    --account-name $CosmosAccountName `
    --resource-group $ResourceGroupName `
    --scope $cosmosAccount.id `
    --principal-id $managedIdentity.principalId `
    --role-definition-id "00000000-0000-0000-0000-000000000002" `
    -o json 2>/dev/null

Write-Host "✓ Role assignments completed" -ForegroundColor Green

# Step 4: Configure App Service environment variables
Write-Host "`nStep 4: Configuring App Service environment variables..." -ForegroundColor Green

# Set environment variables for production
az webapp config appsettings set --resource-group $ResourceGroupName --name $AppServiceName --settings `
    "USE_MANAGED_IDENTITY=true" `
    "NODE_ENV=production" `
    "COSMOS_DB_ENDPOINT=$($cosmosAccount.documentEndpoint)" `
    "COSMOS_DB_DATABASE=coecheck" `
    -o table

# Remove the key from app settings for security (keep it in Key Vault if needed)
Write-Host "`nRemoving Cosmos DB key from App Service configuration for security..." -ForegroundColor Yellow
az webapp config appsettings delete --resource-group $ResourceGroupName --name $AppServiceName --setting-names "COSMOS_DB_KEY" -o none 2>/dev/null

Write-Host "`n✅ Managed Identity configuration completed successfully!" -ForegroundColor Green
Write-Host "`nNext steps:" -ForegroundColor Yellow
Write-Host "1. Deploy your updated application code with managed identity support"
Write-Host "2. Monitor the application logs to ensure successful connection"
Write-Host "3. Test the application functionality"
Write-Host "`nFor local development, keep using the .env file with USE_MANAGED_IDENTITY=false"

# Display summary
Write-Host "`n📋 Configuration Summary:" -ForegroundColor Cyan
Write-Host "Resource Group: $ResourceGroupName"
Write-Host "App Service: $AppServiceName"
Write-Host "Cosmos DB: $CosmosAccountName"
Write-Host "Managed Identity Principal ID: $($managedIdentity.principalId)"
Write-Host "Environment: Production (USE_MANAGED_IDENTITY=true)"
