# Fix Authentication - Set Container App to Production Mode
# This enables real Entra ID authentication instead of development mock auth
# Usage: .\fix-auth-production.ps1 -AppName <your-aca-name> -ResourceGroup <your-rg> -AppUrl <your-aca-url>

param(
    [Parameter(Mandatory=$true)][string]$AppName,
    [Parameter(Mandatory=$true)][string]$ResourceGroup,
    [Parameter(Mandatory=$true)][string]$AppUrl
)

Write-Host "🔧 Fixing Authentication - Enabling Production Mode" -ForegroundColor Green

# Set NODE_ENV to production for Container App
Write-Host "1. Setting NODE_ENV=production for Container App..." -ForegroundColor Yellow
az containerapp update `
    --name $AppName `
    --resource-group $ResourceGroup `
    --set-env-vars NODE_ENV=production

if ($LASTEXITCODE -eq 0) {
    Write-Host "✅ Container App updated successfully" -ForegroundColor Green
    
    # Wait for revision to deploy
    Write-Host "2. Waiting for new revision to deploy (60 seconds)..." -ForegroundColor Yellow
    Start-Sleep 60
    
    # Test the change
    Write-Host "3. Testing environment configuration..." -ForegroundColor Yellow
    try {
        $response = Invoke-RestMethod -Uri "$AppUrl/api/environment" -Method Get
        Write-Host "✅ Current environment mode: $($response.env)" -ForegroundColor Green
        
        if ($response.env -eq "production") {
            Write-Host "🎉 SUCCESS! App is now in production mode with Entra ID authentication enabled" -ForegroundColor Green
            Write-Host "📝 Next steps:" -ForegroundColor Cyan
            Write-Host "   1. Go to: $AppUrl" -ForegroundColor White
            Write-Host "   2. You should see a 'Sign In' button instead of mock user" -ForegroundColor White
            Write-Host "   3. Click 'Sign In' to authenticate with your Microsoft account" -ForegroundColor White
            Write-Host "   4. Sign-out will now properly redirect to Entra ID logout" -ForegroundColor White
        } else {
            Write-Host "⚠️  Environment is still: $($response.env). May need more time for revision to deploy." -ForegroundColor Yellow
        }
    } catch {
        Write-Host "⚠️  Could not test environment endpoint: $($_.Exception.Message)" -ForegroundColor Yellow
    }
} else {
    Write-Host "❌ Failed to update Container App" -ForegroundColor Red
}

Write-Host "`n🔗 Open the app: $AppUrl" -ForegroundColor Cyan
