#!/usr/bin/env pwsh
<#
.SYNOPSIS
Configure App Service environment variables from Terraform outputs.

.DESCRIPTION
This script retrieves Terraform output values and sets them as Application settings
in the App Service. Required for proper app startup in production.

.EXAMPLE
./scripts/configure-app-service-env.ps1 -ResourceGroup rg-nextrung-dev -AppServiceName app-nextrung-dev
#>

param(
    [Parameter(Mandatory=$true)]
    [string]$ResourceGroup,

    [Parameter(Mandatory=$true)]
    [string]$AppServiceName,

    [Parameter(Mandatory=$false)]
    [string]$TerraformDir = "iac/TF"
)

Write-Host "🔧 Configuring App Service environment variables..." -ForegroundColor Cyan

# Get Terraform outputs
Write-Host "`n1. Retrieving Terraform outputs..." -ForegroundColor Yellow
Push-Location $TerraformDir

# Capture outputs as JSON
$outputs = terraform output -json | ConvertFrom-Json

$cosmosEndpoint = $outputs.cosmos_db_endpoint.value
$appInsightsKey = $outputs.app_insights_instrumentation_key.value
$aadClientId = $outputs.aad_client_id.value
$tenantId = $outputs.aad_tenant_id.value

Pop-Location

if (-not $cosmosEndpoint -or -not $appInsightsKey) {
    Write-Host "❌ Missing Terraform outputs. Did you run 'terraform apply'?" -ForegroundColor Red
    exit 1
}

Write-Host "✅ Retrieved Terraform outputs:" -ForegroundColor Green
Write-Host "   • COSMOS_DB_ENDPOINT: $cosmosEndpoint" -ForegroundColor Gray
Write-Host "   • APPINSIGHTS_INSTRUMENTATIONKEY: (set)" -ForegroundColor Gray
Write-Host "   • AAD_CLIENT_ID: $aadClientId" -ForegroundColor Gray
Write-Host "   • TENANT_ID: $tenantId" -ForegroundColor Gray

# Set App Service environment variables
Write-Host "`n2. Setting App Service configuration..." -ForegroundColor Yellow

# This would need Az CLI login first. For now, document the required settings.
Write-Host "`n3. Required App Service settings (Azure Portal → Configuration → Application settings):" -ForegroundColor Cyan
$settings = @(
    @{ name = "NODE_ENV"; value = "production" },
    @{ name = "PORT"; value = "8080" },
    @{ name = "COSMOS_DB_ENDPOINT"; value = $cosmosEndpoint },
    @{ name = "COSMOS_DB_DATABASE"; value = "coecheck" },
    @{ name = "USE_MANAGED_IDENTITY"; value = "true" },
    @{ name = "AAD_CLIENT_ID"; value = $aadClientId },
    @{ name = "AAD_TENANT_ID"; value = $tenantId },
    @{ name = "TENANT_ID"; value = $tenantId },
    @{ name = "APPINSIGHTS_INSTRUMENTATIONKEY"; value = $appInsightsKey },
    @{ name = "DOCUMENTATION_URL"; value = "https://raw.githubusercontent.com/IBuySpy-Dev/COECheck/master/README.md" }
)

$settings | ForEach-Object {
    Write-Host "   $($_.name) = $($_.value)" -ForegroundColor Gray
}

# Try to set via az cli if logged in
Write-Host "`n4. Attempting to set via Azure CLI..." -ForegroundColor Yellow
try {
    $settings | ForEach-Object {
        az webapp config appsettings set `
            --resource-group $ResourceGroup `
            --name $AppServiceName `
            --settings "$($_.name)=$($_.value)" `
            --output none 2>&1 | Select-String -Pattern "error|ERROR" | ForEach-Object {
                Write-Host "⚠️ $_" -ForegroundColor Yellow
            }
    }
    Write-Host "✅ App Service configuration updated" -ForegroundColor Green
} catch {
    Write-Host "⚠️ Could not set via CLI. Manual configuration required:" -ForegroundColor Yellow
    Write-Host "   1. Go to Azure Portal: https://portal.azure.com" -ForegroundColor Gray
    Write-Host "   2. Search for App Service: $AppServiceName" -ForegroundColor Gray
    Write-Host "   3. Click 'Configuration' in left sidebar" -ForegroundColor Gray
    Write-Host "   4. Click 'New application setting' for each setting above" -ForegroundColor Gray
    Write-Host "   5. Click 'Save' at the top" -ForegroundColor Gray
}

Write-Host "`n✅ Complete. App should start after configuration is applied." -ForegroundColor Green
