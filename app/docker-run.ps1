# NextRung Docker Run Script (PowerShell)
Write-Host "Starting NextRung application..." -ForegroundColor Green

# Check if .env file exists
if (-Not (Test-Path .env)) {
    Write-Host "⚠️  No .env file found. Copying from .env.docker template..." -ForegroundColor Yellow
    Copy-Item .env.docker .env
    Write-Host "📝 Please edit .env file with your configuration before running again." -ForegroundColor Cyan
    exit 1
}

# Create logs directory if it doesn't exist
if (-Not (Test-Path logs)) {
    New-Item -ItemType Directory -Path logs | Out-Null
}

# Load environment variables
$PORT = $env:PORT
if (-Not $PORT) { $PORT = "3001" }

# Run the application with docker-compose
Write-Host "Starting containers..." -ForegroundColor Cyan
docker-compose up -d

if ($LASTEXITCODE -eq 0) {
    Write-Host "✅ NextRung application started successfully!" -ForegroundColor Green
    Write-Host "🌐 Application running at: http://localhost:$PORT" -ForegroundColor Cyan
    Write-Host "📊 Health check: http://localhost:$PORT/health" -ForegroundColor Cyan
    Write-Host ""
    Write-Host "Commands:" -ForegroundColor Yellow
    Write-Host "  View logs: docker-compose logs -f" -ForegroundColor White
    Write-Host "  Stop app:  docker-compose down" -ForegroundColor White
    Write-Host "  Restart:   docker-compose restart" -ForegroundColor White
} else {
    Write-Host "❌ Failed to start NextRung application!" -ForegroundColor Red
    exit 1
}
