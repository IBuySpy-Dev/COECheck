# Create optimized deployment package for Azure App Service
# This script creates a minimal package containing only necessary files

param(
  [string]$OutputPath = "../app-service-deployment.zip"
)

Write-Host "Creating optimized App Service deployment package..." -ForegroundColor Green

# Ensure we're in the app directory
Set-Location -Path (Split-Path $PSScriptRoot -Parent) -ErrorAction Stop
Set-Location -Path "app" -ErrorAction Stop

# Define files and directories to include
$IncludeItems = @(
    "server.js",
    "package.json",
    "package-lock.json",
    "public/*",
    "config/*",
    "routes/*", 
    "middleware/*",
    "utility/*",
    "web.config"  # If it exists
)

# Define items to explicitly exclude (even if matched by include patterns)
$ExcludePatterns = @(
    "test-results",
    "tests",
    "playwright-report", 
    "*.log",
    "*.md",
    ".env*",
    "docker*",
    "Dockerfile*",
    "*.ps1",
    "*.sh",
    "gulpfile.js",
    "jest.config.js",
    "playwright*.config.js",
    "*.png",
    "*.jpg",
    "*.jpeg",
    "diagnostic.js",
    "deploy.cmd"
)

# Create temporary directory for staging
$TempDir = "temp-deployment"
if (Test-Path $TempDir) {
    Remove-Item $TempDir -Recurse -Force
}
New-Item -ItemType Directory -Path $TempDir | Out-Null

Write-Host "Copying essential files..." -ForegroundColor Yellow

# Copy server.js and package files
Copy-Item "server.js" -Destination $TempDir
Copy-Item "package.json" -Destination $TempDir
if (Test-Path "package-lock.json") {
    Copy-Item "package-lock.json" -Destination $TempDir
}

# Copy web.config if it exists
if (Test-Path "web.config") {
    Write-Host "  Copying web.config..." -ForegroundColor Cyan
    Copy-Item "web.config" -Destination $TempDir
}

# Copy directories with exclusions (EXCLUDE node_modules; App Service will build with Oryx)
$Directories = @("public", "config", "routes", "middleware", "utility")
foreach ($dir in $Directories) {
    if (Test-Path $dir) {
        Write-Host "  Copying $dir..." -ForegroundColor Cyan
  $destDir = Join-Path $TempDir $dir
  # Exclude any node_modules directories anywhere in the tree
  robocopy $dir $destDir /E /XD test-results tests playwright-report node_modules /XF *.log *.md docker* Dockerfile* *.ps1 *.sh *.png *.jpg *.jpeg | Out-Null
    }
}

# Include React frontend build
if (Test-Path "client\dist") {
    $clientDistDest = Join-Path $TempDir "client\dist"
    New-Item -ItemType Directory -Path $clientDistDest -Force | Out-Null
    Copy-Item -Path "client\dist\*" -Destination $clientDistDest -Recurse -Force
    Write-Host "  Included React frontend build (client/dist/)" -ForegroundColor Cyan
}

# Create web.config if it doesn't exist (needed for App Service)
$webConfigPath = Join-Path $TempDir "web.config"
if (-not (Test-Path $webConfigPath)) {
    Write-Host "Creating web.config for App Service..." -ForegroundColor Cyan
    @"
<?xml version="1.0" encoding="utf-8"?>
<configuration>
  <system.webServer>
    <handlers>
      <add name="iisnode" path="server.js" verb="*" modules="iisnode"/>
    </handlers>
    <rewrite>
      <rules>
        <rule name="StaticContent">
          <action type="Rewrite" url="public{REQUEST_URI}"/>
        </rule>
        <rule name="DynamicContent">
          <conditions>
            <add input="{REQUEST_FILENAME}" matchType="IsFile" negate="True"/>
          </conditions>
          <action type="Rewrite" url="server.js"/>
        </rule>
      </rules>
    </rewrite>
    <iisnode watchedFiles="web.config;*.js"/>
  </system.webServer>
</configuration>
"@ | Out-File -FilePath $webConfigPath -Encoding UTF8
}

# Show what we're including
Write-Host "Package contents:" -ForegroundColor Green
Get-ChildItem $TempDir -Recurse | ForEach-Object {
    $relativePath = $_.FullName.Substring((Resolve-Path $TempDir).Path.Length + 1)
    Write-Host "  $relativePath" -ForegroundColor Gray
}

# Calculate size
$size = (Get-ChildItem $TempDir -Recurse -File | Measure-Object -Property Length -Sum).Sum / 1MB
Write-Host "Total package size: $([math]::Round($size, 2)) MB" -ForegroundColor Green

# Create the zip file
Write-Host "Creating zip package..." -ForegroundColor Yellow
$fullOutputPath = Join-Path (Get-Location) $OutputPath
if (Test-Path $fullOutputPath) {
    Remove-Item $fullOutputPath -Force
}
else {
  # Ensure destination directory exists
  $destDir = Split-Path -Path $fullOutputPath -Parent
  if (-not (Test-Path $destDir)) {
    New-Item -ItemType Directory -Path $destDir | Out-Null
  }
}

# Use System.IO.Compression for better control
Add-Type -AssemblyName System.IO.Compression.FileSystem
$fullTempPath = Join-Path (Get-Location) $TempDir
[System.IO.Compression.ZipFile]::CreateFromDirectory($fullTempPath, $fullOutputPath)

# Cleanup
Remove-Item $TempDir -Recurse -Force

Write-Host "Deployment package created: $fullOutputPath" -ForegroundColor Green
Write-Host "Package size: $([math]::Round((Get-Item $fullOutputPath).Length / 1MB, 2)) MB" -ForegroundColor Green
