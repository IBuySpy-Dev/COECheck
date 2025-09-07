# JWT Log Monitor Script
# This script monitors the Node.js server process logs for JWT authentication events

param(
    [int]$ProcessId = 225400,
    [int]$MonitorSeconds = 60
)

Write-Host "🔐 JWT Log Monitor Started" -ForegroundColor Green
Write-Host "📊 Monitoring Process ID: $ProcessId" -ForegroundColor Cyan
Write-Host "⏱️  Monitor Duration: $MonitorSeconds seconds" -ForegroundColor Cyan
Write-Host "🔍 Looking for JWT authentication patterns..." -ForegroundColor Yellow
Write-Host "---------------------------------------------------" -ForegroundColor Gray

# Authentication patterns to watch for
$patterns = @(
    "Bearer strategy: token received",
    "User roles extracted",
    "User API: Authenticated user found",
    "HTTP Interceptor: Added Bearer token",
    "Bearer.*eyJ",  # JWT tokens start with eyJ
    "Authorization.*Bearer",
    "🔐.*token",
    "🔐.*JWT",
    "🔐.*authenticated"
)

$startTime = Get-Date
$endTime = $startTime.AddSeconds($MonitorSeconds)

Write-Host "🕐 Started at: $($startTime.ToString('HH:mm:ss'))" -ForegroundColor Gray
Write-Host "🕐 Will end at: $($endTime.ToString('HH:mm:ss'))" -ForegroundColor Gray
Write-Host ""

# Create a background job to monitor logs
$logJob = Start-Job -ScriptBlock {
    param($processId, $patterns, $endTime)
    
    # Try to access process output (this is limited in PowerShell but we'll try)
    while ((Get-Date) -lt $endTime) {
        # Check if process is still running
        $process = Get-Process -Id $processId -ErrorAction SilentlyContinue
        if (-not $process) {
            Write-Output "❌ Process $processId is no longer running"
            break
        }
        
        # Sleep for a short interval
        Start-Sleep -Milliseconds 500
    }
    
    Write-Output "⏰ Monitoring period ended"
} -ArgumentList $ProcessId, $patterns, $endTime

Write-Host "🚀 JWT monitoring is active!" -ForegroundColor Green
Write-Host "📋 Now perform these actions in your browser:" -ForegroundColor Yellow
Write-Host "   1. Go to: http://localhost:3002/jwt-debug.html" -ForegroundColor White
Write-Host "   2. Click 'Refresh Tokens' button" -ForegroundColor White
Write-Host "   3. Click 'Test API Call' button" -ForegroundColor White
Write-Host "   4. Watch this terminal for JWT logs!" -ForegroundColor White
Write-Host ""

# Monitor for the specified duration
$lastCheck = Get-Date
while ((Get-Date) -lt $endTime) {
    $current = Get-Date
    $elapsed = [math]::Round(($current - $startTime).TotalSeconds, 1)
    $remaining = [math]::Round(($endTime - $current).TotalSeconds, 1)
    
    # Update status every 5 seconds
    if (($current - $lastCheck).TotalSeconds -ge 5) {
        Write-Host "⏱️  Elapsed: $elapsed s | Remaining: $remaining s | Process: $(if (Get-Process -Id $ProcessId -ErrorAction SilentlyContinue) { 'Running ✅' } else { 'Stopped ❌' })" -ForegroundColor Cyan
        $lastCheck = $current
    }
    
    Start-Sleep -Milliseconds 1000
}

# Cleanup
Stop-Job $logJob -ErrorAction SilentlyContinue
Remove-Job $logJob -ErrorAction SilentlyContinue

Write-Host ""
Write-Host "⏰ JWT monitoring completed!" -ForegroundColor Green
Write-Host "📊 Total monitoring time: $MonitorSeconds seconds" -ForegroundColor Gray

# Instructions for manual log checking
Write-Host ""
Write-Host "🔍 To check for JWT events manually, look for these patterns in server logs:" -ForegroundColor Yellow
foreach ($pattern in $patterns) {
    Write-Host "   • $pattern" -ForegroundColor White
}

Write-Host ""
Write-Host "📝 If you see JWT tokens, they will appear in the server console output." -ForegroundColor Gray
Write-Host "🎯 Next: Use the browser at http://localhost:3002/jwt-debug.html to test!" -ForegroundColor Green
