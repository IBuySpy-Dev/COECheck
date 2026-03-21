#!/usr/bin/env pwsh
Write-Host "Starting SCSS compilation..." -ForegroundColor Green
Set-Location "f:\Git\COECheck\app"
Write-Host "Changed to directory: $(Get-Location)" -ForegroundColor Yellow

try {
    Write-Host "Running npx gulp sass..." -ForegroundColor Cyan
    & npx gulp sass
    Write-Host "SCSS compilation completed successfully!" -ForegroundColor Green
} catch {
    Write-Host "Error during compilation: $($_.Exception.Message)" -ForegroundColor Red
    exit 1
}
