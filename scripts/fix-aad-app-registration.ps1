# Fix Azure AD App Registration for MSAL.js SPA
# This script converts a Web Application to Single-Page Application configuration

param(
    [string]$AppName = "COECheck",
    [string]$ProductionUrl = "https://aca-REDACTED.REDACTED-ACA-ENV.swedencentral.azurecontainerapps.io",
    [string]$DevUrl = "http://localhost:3004"
)

Write-Host "🔧 Fixing Azure AD App Registration for MSAL.js SPA..." -ForegroundColor Yellow

try {
    # Get the application ID
    Write-Host "📋 Finding Azure AD App Registration '$AppName'..." -ForegroundColor Cyan
    $appList = az ad app list --display-name $AppName | ConvertFrom-Json
    
    if ($appList.Count -eq 0) {
        Write-Host "❌ App registration '$AppName' not found!" -ForegroundColor Red
        Write-Host "Available apps:" -ForegroundColor Yellow
        az ad app list --query "[].{Name:displayName, AppId:appId}" -o table
        exit 1
    }
    
    $appId = $appList[0].appId
    Write-Host "✅ Found app registration: $appId" -ForegroundColor Green

    # Get current configuration
    Write-Host "📋 Current app registration configuration:" -ForegroundColor Cyan
    az ad app show --id $appId --query "{Name:displayName, AppId:appId, SignInAudience:signInAudience}" -o table

    # Update to SPA configuration
    Write-Host "🔄 Updating to Single-Page Application configuration..." -ForegroundColor Yellow

    # Update the app registration with SPA redirect URIs
    az ad app update --id $appId --spa-redirect-uris $ProductionUrl $DevUrl

    Write-Host "✅ Updated redirect URIs for SPA:" -ForegroundColor Green
    Write-Host "   - Production: $ProductionUrl" -ForegroundColor White
    Write-Host "   - Development: $DevUrl" -ForegroundColor White

    # Verify the update
    Write-Host "📋 Verifying configuration..." -ForegroundColor Cyan
    az ad app show --id $appId --query "{Name:displayName, AppId:appId, SpaRedirectUris:spa.redirectUris}" -o json

    Write-Host ""
    Write-Host "🎉 Azure AD App Registration fixed!" -ForegroundColor Green
    Write-Host "🔄 The production site should now authenticate correctly." -ForegroundColor Yellow
    Write-Host "🌐 Test at: $ProductionUrl" -ForegroundColor Cyan

} catch {
    Write-Host "❌ Error fixing Azure AD App Registration: $_" -ForegroundColor Red
    exit 1
}
