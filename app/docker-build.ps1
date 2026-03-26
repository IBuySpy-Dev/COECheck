# NextRung Docker Build Script (PowerShell)
Write-Host "Building NextRung Docker image..." -ForegroundColor Green

# Configurable image name (default: nextrung)
$ImageName = $env:DOCKER_IMAGE_NAME
if (-Not $ImageName) { $ImageName = "nextrung" }

# Set build arguments
$BUILD_DATE = Get-Date -Format "yyyy-MM-ddTHH:mm:ssZ" -AsUTC
$VERSION = (Get-Content package.json | ConvertFrom-Json).version

# Build the Docker image
Write-Host "Building image with version: $VERSION" -ForegroundColor Cyan

docker build `
  --build-arg BUILD_DATE="$BUILD_DATE" `
  --build-arg VERSION="$VERSION" `
  --tag "${ImageName}:latest" `
  --tag "${ImageName}:$VERSION" `
  .

if ($LASTEXITCODE -eq 0) {
    Write-Host "✅ Docker image built successfully!" -ForegroundColor Green
    Write-Host "Image tags: ${ImageName}:latest, ${ImageName}:$VERSION" -ForegroundColor Yellow
    
    # Show image details
    docker images $ImageName
} else {
    Write-Host "❌ Docker build failed!" -ForegroundColor Red
    exit 1
}
