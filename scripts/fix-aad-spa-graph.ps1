# Fix Azure AD App Registration using Microsoft Graph PowerShell
# Install-Module Microsoft.Graph -Scope CurrentUser -Force

param(
    [string]$AppId = "REDACTED-CLIENT-ID",
    [string]$ProductionUrl = "https://aca-REDACTED.REDACTED-ACA-ENV.swedencentral.azurecontainerapps.io",
    [string]$DevUrl = "http://localhost:3004"
)

Write-Host "🔧 Fixing Azure AD App Registration for MSAL.js SPA using Graph API..." -ForegroundColor Yellow

# Check if we're connected to Microsoft Graph
try {
    $context = Get-MgContext
    if (-not $context) {
        Write-Host "🔑 Connecting to Microsoft Graph..." -ForegroundColor Cyan
        Connect-MgGraph -Scopes "Application.ReadWrite.All"
    }
    Write-Host "✅ Connected to Microsoft Graph" -ForegroundColor Green
} catch {
    Write-Host "❌ Failed to connect to Microsoft Graph: $_" -ForegroundColor Red
    Write-Host "Please run: Install-Module Microsoft.Graph -Scope CurrentUser -Force" -ForegroundColor Yellow
    exit 1
}

try {
    # Get current app configuration
    Write-Host "📋 Getting current app configuration..." -ForegroundColor Cyan
    $app = Get-MgApplication -Filter "appId eq '$AppId'"
    
    if (-not $app) {
        Write-Host "❌ App registration with ID '$AppId' not found!" -ForegroundColor Red
        exit 1
    }
    
    Write-Host "✅ Found app: $($app.DisplayName)" -ForegroundColor Green
    Write-Host "Current Web Redirect URIs: $($app.Web.RedirectUris -join ', ')" -ForegroundColor White
    Write-Host "Current SPA Redirect URIs: $($app.Spa.RedirectUris -join ', ')" -ForegroundColor White

    # Prepare the update
    $spaRedirectUris = @($ProductionUrl, $DevUrl)
    
    # Update the application to SPA configuration
    Write-Host "🔄 Updating to Single-Page Application configuration..." -ForegroundColor Yellow
    
    $updateParams = @{
        ApplicationId = $app.Id
        Spa = @{
            RedirectUris = $spaRedirectUris
        }
        Web = @{
            RedirectUris = @()  # Clear web redirect URIs
        }
    }
    
    Update-MgApplication @updateParams
    
    Write-Host "✅ Successfully updated app registration!" -ForegroundColor Green
    Write-Host "SPA Redirect URIs:" -ForegroundColor White
    foreach ($uri in $spaRedirectUris) {
        Write-Host "   - $uri" -ForegroundColor White
    }
    
    # Verify the update
    Write-Host "📋 Verifying configuration..." -ForegroundColor Cyan
    $updatedApp = Get-MgApplication -Filter "appId eq '$AppId'"
    Write-Host "Updated SPA Redirect URIs: $($updatedApp.Spa.RedirectUris -join ', ')" -ForegroundColor Green
    Write-Host "Updated Web Redirect URIs: $($updatedApp.Web.RedirectUris -join ', ')" -ForegroundColor Green
    
    Write-Host ""
    Write-Host "🎉 Azure AD App Registration fixed!" -ForegroundColor Green
    Write-Host "🔄 The production site should now authenticate correctly." -ForegroundColor Yellow
    Write-Host "🌐 Test at: $ProductionUrl" -ForegroundColor Cyan

} catch {
    Write-Host "❌ Error updating Azure AD App Registration: $_" -ForegroundColor Red
    Write-Host "You may need to update manually in the Azure Portal:" -ForegroundColor Yellow
    Write-Host "1. Go to Azure Portal → Azure Active Directory → App Registrations" -ForegroundColor White
    Write-Host "2. Find app ID: $AppId" -ForegroundColor White
    Write-Host "3. Go to Authentication → Add platform → Single-page application" -ForegroundColor White
    Write-Host "4. Add redirect URI: $ProductionUrl" -ForegroundColor White
    Write-Host "5. Add redirect URI: $DevUrl" -ForegroundColor White
    exit 1
}
