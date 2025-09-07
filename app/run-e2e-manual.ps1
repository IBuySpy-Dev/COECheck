# PowerShell script to run E2E tests with manual server
# This script sets environment variables to prevent Playwright from starting its own server

Write-Host "Setting environment variables for manual server mode..."
$env:MANUAL_SERVER = "true"
$env:BASE_URL = "http://localhost:3004"

Write-Host "Environment variables set:"
Write-Host "MANUAL_SERVER = $env:MANUAL_SERVER"
Write-Host "BASE_URL = $env:BASE_URL"

Write-Host "Running Playwright E2E tests..."
npx playwright test
