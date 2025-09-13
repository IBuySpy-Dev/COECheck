# PowerShell script to start COECheck server from correct directory
# This prevents the "Cannot find module" error

Write-Host "🚀 Starting COECheck server..." -ForegroundColor Green

# Change to the app directory (critical!)
Set-Location "F:\Git\COECheck\app"

# Verify we're in the right place
Write-Host "📁 Current directory: $(Get-Location)" -ForegroundColor Cyan

# Set environment variables for production-local mode
$env:NODE_ENV = "production-local"
$env:PORT = "3001"

Write-Host "🔧 Environment: $env:NODE_ENV" -ForegroundColor Yellow
Write-Host "🌐 Port: $env:PORT" -ForegroundColor Yellow

# Start the server
Write-Host "▶️ Starting Node.js server..." -ForegroundColor Green
node server.js
