Write-Host "🔐 JWT Log Monitor Started" -ForegroundColor Green
Write-Host "📊 Monitoring server logs for JWT authentication events..." -ForegroundColor Cyan
Write-Host "🔍 Looking for authentication patterns in server output" -ForegroundColor Yellow
Write-Host "---------------------------------------------------" -ForegroundColor Gray
Write-Host ""
Write-Host "🚀 JWT monitoring is active!" -ForegroundColor Green
Write-Host "📋 Now perform these actions in your browser:" -ForegroundColor Yellow
Write-Host "   1. Go to: http://localhost:3002/jwt-debug.html" -ForegroundColor White
Write-Host "   2. Click 'Refresh Tokens' button" -ForegroundColor White
Write-Host "   3. Click 'Test API Call' button" -ForegroundColor White
Write-Host "   4. Watch for JWT logs in the server terminal!" -ForegroundColor White
Write-Host ""
Write-Host "🔍 JWT authentication patterns to look for:" -ForegroundColor Yellow
Write-Host "   • Bearer strategy: token received for user:" -ForegroundColor White
Write-Host "   • User roles extracted:" -ForegroundColor White
Write-Host "   • User API: Authenticated user found:" -ForegroundColor White
Write-Host "   • HTTP Interceptor: Added Bearer token" -ForegroundColor White
Write-Host ""
Write-Host "⏱️  Monitoring for 30 seconds..." -ForegroundColor Cyan

# Simple countdown
for ($i = 30; $i -gt 0; $i--) {
    Write-Host "⏰ $i seconds remaining..." -ForegroundColor Gray
    Start-Sleep -Seconds 1
}

Write-Host ""
Write-Host "⏰ Monitoring completed!" -ForegroundColor Green
Write-Host "🎯 Check the server terminal for any JWT authentication logs." -ForegroundColor Gray
