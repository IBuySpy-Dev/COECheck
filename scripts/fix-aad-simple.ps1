# Simple Azure AD App Registration Fix
# Run this in Azure Cloud Shell or with Azure PowerShell module

$appId = "REDACTED-CLIENT-ID"
$productionUrl = "https://aca-REDACTED.REDACTED-ACA-ENV.swedencentral.azurecontainerapps.io"
$devUrl = "http://localhost:3004"

Write-Host "🔧 Fixing Azure AD App Registration..." -ForegroundColor Yellow

# Get access token
$token = (az account get-access-token --resource "https://graph.microsoft.com/" | ConvertFrom-Json).accessToken

# Prepare the update body
$body = @{
    spa = @{
        redirectUris = @($productionUrl, $devUrl)
    }
    web = @{
        redirectUris = @()
    }
} | ConvertTo-Json -Depth 3

# Create the REST call
$headers = @{
    'Authorization' = "Bearer $token"
    'Content-Type' = 'application/json'
}

$uri = "https://graph.microsoft.com/v1.0/applications(appId='$appId')"

try {
    $response = Invoke-RestMethod -Uri $uri -Method PATCH -Body $body -Headers $headers
    Write-Host "✅ Successfully updated Azure AD App Registration!" -ForegroundColor Green
    Write-Host "🌐 Production site should now authenticate correctly." -ForegroundColor Cyan
} catch {
    Write-Host "❌ Error: $_" -ForegroundColor Red
    Write-Host "Please use the manual Azure Portal method instead." -ForegroundColor Yellow
}
