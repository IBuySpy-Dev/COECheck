# Fix Azure AD Application API Exposure for MSAL.js + OBO Flow
# This script configures the Azure AD app to expose an API with the required scope

param(
    [Parameter(Mandatory=$true)][string]$AppId,
    [string]$ScopeName = "access_as_user",
    [string]$ScopeDisplayName = "Access application as user",
    [string]$ScopeDescription = "Allow the application to access COECheck on behalf of the signed-in user"
)

Write-Host "Fixing Azure AD Application API Exposure for MSAL.js + OBO Flow" -ForegroundColor Yellow
Write-Host "App ID: $AppId" -ForegroundColor Cyan

try {
    # Check if Azure CLI is logged in
    $authCheck = az account show 2>$null
    if (-not $authCheck) {
        Write-Host "❌ Please log in to Azure CLI first: az login" -ForegroundColor Red
        exit 1
    }

    Write-Host "✅ Azure CLI authenticated" -ForegroundColor Green

    # Get current app details
    Write-Host "Getting current application configuration..." -ForegroundColor Yellow
    $app = az ad app show --id $AppId | ConvertFrom-Json
    if (-not $app) {
        Write-Host "❌ Application not found: $AppId" -ForegroundColor Red
        exit 1
    }

    Write-Host "✅ Found application: $($app.displayName)" -ForegroundColor Green

    # Check if API is already exposed
    $currentApi = $app.api
    if ($currentApi -and $currentApi.oauth2PermissionScopes -and $currentApi.oauth2PermissionScopes.Count -gt 0) {
        Write-Host "⚠️ API already exposed with scopes:" -ForegroundColor Yellow
        $currentApi.oauth2PermissionScopes | ForEach-Object {
            Write-Host "  - $($_.value): $($_.userConsentDisplayName)" -ForegroundColor White
        }
        
        # Check if our scope exists
        $existingScope = $currentApi.oauth2PermissionScopes | Where-Object { $_.value -eq $ScopeName }
        if ($existingScope) {
            Write-Host "✅ Required scope '$ScopeName' already exists" -ForegroundColor Green
            Write-Host "🎯 Application URI: api://$AppId" -ForegroundColor Cyan
            exit 0
        }
    }

    # Generate a new GUID for the scope
    $scopeId = [System.Guid]::NewGuid().ToString()
    Write-Host "Generated scope ID: $scopeId" -ForegroundColor Cyan

    # Create the API configuration
    $apiConfig = @{
        identifierUris = @("api://$AppId")
        oauth2PermissionScopes = @(
            @{
                id = $scopeId
                value = $ScopeName
                type = "User"
                adminConsentDescription = $ScopeDescription
                adminConsentDisplayName = $ScopeDisplayName
                userConsentDescription = $ScopeDescription
                userConsentDisplayName = $ScopeDisplayName
                isEnabled = $true
            }
        )
    }

    # Convert to JSON
    $apiConfigJson = $apiConfig | ConvertTo-Json -Depth 10 -Compress

    Write-Host "Configuring API exposure..." -ForegroundColor Yellow
    Write-Host "API Configuration:" -ForegroundColor Cyan
    Write-Host $apiConfigJson -ForegroundColor White

    # Update the application
    az ad app update --id $AppId --set api="$apiConfigJson"
    if ($LASTEXITCODE -ne 0) {
        Write-Host "❌ Failed to update application API configuration" -ForegroundColor Red
        exit 1
    }

    Write-Host "✅ Successfully exposed API for application!" -ForegroundColor Green
    Write-Host "" -ForegroundColor White
    Write-Host "Configuration Summary:" -ForegroundColor Yellow
    Write-Host "  Application URI: api://$AppId" -ForegroundColor Cyan
    Write-Host "  Scope Name: $ScopeName" -ForegroundColor Cyan
    Write-Host "  Scope ID: $scopeId" -ForegroundColor Cyan
    Write-Host "" -ForegroundColor White
    Write-Host "Your MSAL.js app can now request tokens for: api://$AppId/$ScopeName" -ForegroundColor Green

} catch {
    Write-Host "❌ Error: $($_.Exception.Message)" -ForegroundColor Red
    exit 1
}
