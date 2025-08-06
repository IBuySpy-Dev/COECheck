# Docker Test Script (PowerShell)
Write-Host "🧪 Testing COECheck Docker setup..." -ForegroundColor Green

# Test 1: Check if all required files exist
Write-Host "1. Checking required files..." -ForegroundColor Cyan
$RequiredFiles = @("package.json", "server.js", "Dockerfile", ".dockerignore", "docker-compose.yml")
foreach ($file in $RequiredFiles) {
    if (Test-Path $file) {
        Write-Host "✅ $file exists" -ForegroundColor Green
    } else {
        Write-Host "❌ $file missing" -ForegroundColor Red
    }
}

# Test 2: Check Node.js version compatibility
Write-Host "2. Checking Node.js compatibility..." -ForegroundColor Cyan
try {
    $NodeVersion = node -p "process.version" 2>$null
    Write-Host "📋 Local Node.js version: $NodeVersion" -ForegroundColor Yellow
} catch {
    Write-Host "📋 Local Node.js version: Not found" -ForegroundColor Yellow
}
Write-Host "📋 Dockerfile uses: node:18-alpine" -ForegroundColor Yellow

# Test 3: Validate docker-compose
Write-Host "3. Testing docker-compose configuration..." -ForegroundColor Cyan
try {
    docker-compose config > $null 2>&1
    if ($LASTEXITCODE -eq 0) {
        Write-Host "✅ docker-compose.yml is valid" -ForegroundColor Green
    } else {
        Write-Host "❌ docker-compose.yml has errors" -ForegroundColor Red
    }
} catch {
    Write-Host "❌ docker-compose validation failed" -ForegroundColor Red
}

# Test 4: Check Docker daemon
Write-Host "4. Checking Docker daemon..." -ForegroundColor Cyan
try {
    docker version > $null 2>&1
    if ($LASTEXITCODE -eq 0) {
        Write-Host "✅ Docker daemon is running" -ForegroundColor Green
    } else {
        Write-Host "❌ Docker daemon is not running" -ForegroundColor Red
    }
} catch {
    Write-Host "❌ Docker is not available" -ForegroundColor Red
}

Write-Host "🎯 Docker setup validation complete!" -ForegroundColor Green
