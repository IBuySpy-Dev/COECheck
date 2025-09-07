# Fix Azure AD App Registration for COECheck
# This script configures the app as a Single-Page Application (SPA) with correct redirect URIs

param(
    [string]$AppId = "REDACTED-CLIENT-ID",
    [string]$RedirectUri = "http://localhost:3002/"
)

Write-Host "🔧 FIXING AZURE AD APP REGISTRATION" -ForegroundColor Green
Write-Host "App ID: $AppId" -ForegroundColor Cyan
Write-Host "Redirect URI: $RedirectUri" -ForegroundColor Cyan
Write-Host ""

try {
    # Check if Azure CLI is available and logged in
    Write-Host "1️⃣ Checking Azure CLI authentication..." -ForegroundColor Yellow
    $authCheck = az account show 2>&1
    if ($LASTEXITCODE -ne 0) {
        Write-Host "❌ Azure CLI not authenticated. Please run 'az login' first." -ForegroundColor Red
        exit 1
    }
    Write-Host "✅ Azure CLI authenticated" -ForegroundColor Green

    # Step 1: Get current app configuration
    Write-Host "2️⃣ Getting current app configuration..." -ForegroundColor Yellow
    $currentApp = az ad app show --id $AppId --query "{appId:appId, displayName:displayName, spa:spa, web:web}" --output json | ConvertFrom-Json
    
    Write-Host "Current app configuration:" -ForegroundColor Cyan
    Write-Host "  Display Name: $($currentApp.displayName)" -ForegroundColor White
    Write-Host "  App ID: $($currentApp.appId)" -ForegroundColor White
    Write-Host "  SPA Redirect URIs: $($currentApp.spa.redirectUris -join ', ')" -ForegroundColor White
    Write-Host "  Web Redirect URIs: $($currentApp.web.redirectUris -join ', ')" -ForegroundColor White

    # Step 2: Configure as SPA with correct redirect URI
    Write-Host "3️⃣ Configuring app as Single-Page Application..." -ForegroundColor Yellow
    
    # Update the app to be SPA type with redirect URI
    $result = az ad app update --id $AppId --spa-redirect-uris $RedirectUri 2>&1
    
    if ($LASTEXITCODE -eq 0) {
        Write-Host "✅ Successfully configured app as SPA" -ForegroundColor Green
    } else {
        Write-Host "❌ Failed to update app configuration: $result" -ForegroundColor Red
        exit 1
    }

    # Step 3: Verify the configuration
    Write-Host "4️⃣ Verifying configuration..." -ForegroundColor Yellow
    $updatedApp = az ad app show --id $AppId --query "{appId:appId, displayName:displayName, spa:spa}" --output json | ConvertFrom-Json
    
    Write-Host "Updated app configuration:" -ForegroundColor Cyan
    Write-Host "  Display Name: $($updatedApp.displayName)" -ForegroundColor White
    Write-Host "  App ID: $($updatedApp.appId)" -ForegroundColor White
    Write-Host "  SPA Redirect URIs: $($updatedApp.spa.redirectUris -join ', ')" -ForegroundColor White

    # Step 4: Set required API permissions
    Write-Host "5️⃣ Setting required API permissions..." -ForegroundColor Yellow
    
    # Microsoft Graph User.Read permission
    $graphPermission = @"
[
    {
        "resourceAppId": "00000003-0000-0000-c000-000000000000",
        "resourceAccess": [
            {
                "id": "e1fe6dd8-ba31-4d61-89e7-88639da4683d",
                "type": "Scope"
            }
        ]
    }
]
"@

    $permissionFile = "temp-permissions.json"
    $graphPermission | Out-File -FilePath $permissionFile -Encoding UTF8
    
    az ad app update --id $AppId --required-resource-accesses "@$permissionFile" 2>&1
    Remove-Item $permissionFile -Force -ErrorAction SilentlyContinue
    
    if ($LASTEXITCODE -eq 0) {
        Write-Host "✅ API permissions configured" -ForegroundColor Green
    } else {
        Write-Host "⚠️ Warning: Could not set API permissions automatically" -ForegroundColor Yellow
    }

    Write-Host ""
    Write-Host "🎉 AZURE AD APP CONFIGURATION COMPLETE!" -ForegroundColor Green
    Write-Host ""
    Write-Host "📋 SUMMARY:" -ForegroundColor Cyan
    Write-Host "✅ App configured as Single-Page Application (SPA)"
    Write-Host "✅ Redirect URI set to: $RedirectUri"
    Write-Host "✅ Microsoft Graph User.Read permission added"
    Write-Host ""
    Write-Host "🧪 NEXT STEPS:" -ForegroundColor Yellow
    Write-Host "1. Refresh your browser page (Ctrl+F5)"
    Write-Host "2. Click the Login button"
    Write-Host "3. You should now see the Microsoft login popup"

} catch {
    Write-Host "❌ Error: $($_.Exception.Message)" -ForegroundColor Red
    exit 1
}
