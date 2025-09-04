param(
  [string]$Root = "f:\Git\COECheck\app\public",
  [switch]$AlsoCleanAppRoot
)

Write-Host "Cleaning temp debug/test files in $Root"
if (-not (Test-Path -LiteralPath $Root)) { throw "Path not found: $Root" }

$patterns = @(
  '*debug*.html',
  '*test*.html',
  'diagnostic.html','diagnostics.html',
  'index-with-fallback.html',
  'main-app-*.html',
  'rbac-test.html','route-test.html','simple-angular-test.html'
)

$excluded = @('index.html','offline-fallback.html')

$deleted = @()
foreach ($pat in $patterns) {
  Get-ChildItem -LiteralPath $Root -File -Filter $pat -ErrorAction SilentlyContinue | ForEach-Object {
    if ($excluded -contains $_.Name) { return }
    try {
      Remove-Item -LiteralPath $_.FullName -Force -ErrorAction Stop
      $deleted += $_.Name
    } catch {}
  }
}

Write-Host "Deleted files:" ($deleted -join ', ')
Write-Host "Remaining HTML files:" (Get-ChildItem -LiteralPath $Root -File -Filter '*.html' | Select-Object -ExpandProperty Name | Sort-Object | Out-String)

if ($AlsoCleanAppRoot) {
  $appRoot = "f:\Git\COECheck\app"
  Write-Host "\nAlso cleaning app root: $appRoot"
  if (Test-Path -LiteralPath $appRoot) {
    $appDeleted = @()
    $appPatterns = @('debug-*.html','*debug*.html','*test*.html','main-app-*.html','bootstrap-test.html')
    foreach ($pat in $appPatterns) {
      Get-ChildItem -LiteralPath $appRoot -File -Filter $pat -ErrorAction SilentlyContinue | ForEach-Object {
        try {
          Remove-Item -LiteralPath $_.FullName -Force -ErrorAction Stop
          $appDeleted += $_.Name
        } catch {}
      }
    }
    if ($appDeleted.Count -gt 0) {
      Write-Host "Deleted from app root:" ($appDeleted -join ', ')
    } else {
      Write-Host "No matching files found in app root."
    }
  }
}
