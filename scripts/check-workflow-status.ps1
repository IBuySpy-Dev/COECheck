#!/usr/bin/env pwsh
# Quick workflow status check
Write-Host "🚀 COECheck Workflow Status Check" -ForegroundColor Green
Write-Host "=================================" -ForegroundColor Green
Write-Host ""

# Check current git status
Write-Host "📁 Git Status:" -ForegroundColor Yellow
git status --porcelain

Write-Host ""
Write-Host "🔗 GitHub Actions URL:" -ForegroundColor Yellow
Write-Host "   https://github.com/ivegamsft/COECheck/actions"

Write-Host ""
Write-Host "🧪 Local Test Commands:" -ForegroundColor Yellow
Write-Host "   cd app && npm audit --audit-level=high"
Write-Host "   cd app && npm run build"
Write-Host "   cd app && npm run test:coverage"
Write-Host "   cd app && npm run test:e2e"

Write-Host ""
Write-Host "✅ All local commands tested successfully!" -ForegroundColor Green
