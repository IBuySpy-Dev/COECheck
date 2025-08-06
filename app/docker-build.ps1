# COECheck Docker Build Script (PowerShell)
Write-Host "Building COECheck Docker image..." -ForegroundColor Green

# Set build arguments
$BUILD_DATE = Get-Date -Format "yyyy-MM-ddTHH:mm:ssZ" -AsUTC
$VERSION = (Get-Content package.json | ConvertFrom-Json).version

# Build the Docker image
Write-Host "Building image with version: $VERSION" -ForegroundColor Cyan

docker build `
  --build-arg BUILD_DATE="$BUILD_DATE" `
  --build-arg VERSION="$VERSION" `
  --tag coecheck:latest `
  --tag coecheck:$VERSION `
  .

if ($LASTEXITCODE -eq 0) {
    Write-Host "✅ Docker image built successfully!" -ForegroundColor Green
    Write-Host "Image tags: coecheck:latest, coecheck:$VERSION" -ForegroundColor Yellow
    
    # Show image details
    docker images coecheck
} else {
    Write-Host "❌ Docker build failed!" -ForegroundColor Red
    exit 1
}
