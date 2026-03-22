<#
.SYNOPSIS
    Bootstrap local development environment for NextRung (COECheck).

.DESCRIPTION
    Single-command setup that installs all dependencies, configures environment,
    and verifies the dev server starts correctly.

.PARAMETER SkipInstall
    Skip npm install steps (useful for re-running after deps are already installed).

.PARAMETER Port
    Port for the development server (default: 3001).

.EXAMPLE
    .\scripts\bootstrap-dev.ps1
    .\scripts\bootstrap-dev.ps1 -SkipInstall -Port 3004
#>

param(
    [switch]$SkipInstall,
    [int]$Port = 3001
)

$ErrorActionPreference = "Stop"
$RepoRoot = Split-Path -Parent $PSScriptRoot
$AppDir = Join-Path $RepoRoot "app"
$ClientDir = Join-Path $AppDir "client"

function Write-Step($step, $message) {
    Write-Host "`n[$step] $message" -ForegroundColor Cyan
}

function Write-Ok($message) {
    Write-Host "  ✓ $message" -ForegroundColor Green
}

function Write-Warn($message) {
    Write-Host "  ⚠ $message" -ForegroundColor Yellow
}

function Write-Fail($message) {
    Write-Host "  ✗ $message" -ForegroundColor Red
}

$stopwatch = [System.Diagnostics.Stopwatch]::StartNew()
$errors = @()

Write-Host "`n╔══════════════════════════════════════════════╗" -ForegroundColor Magenta
Write-Host "║  NextRung — Local Development Bootstrap      ║" -ForegroundColor Magenta
Write-Host "╚══════════════════════════════════════════════╝`n" -ForegroundColor Magenta

# ─── Step 1: Prerequisites ───
Write-Step "1/7" "Checking prerequisites"

$nodeVersion = & node --version 2>$null
if ($LASTEXITCODE -ne 0) {
    Write-Fail "Node.js not found. Install from https://nodejs.org/"
    exit 1
}
$nodeMajor = [int]($nodeVersion -replace 'v(\d+)\..*', '$1')
if ($nodeMajor -lt 20) {
    Write-Fail "Node.js $nodeVersion found, but >=20 is required."
    exit 1
}
Write-Ok "Node.js $nodeVersion"

$npmVersion = & npm --version 2>$null
Write-Ok "npm $npmVersion"

$gitVersion = & git --version 2>$null
if ($LASTEXITCODE -eq 0) { Write-Ok $gitVersion } else { Write-Warn "git not found (optional)" }

# ─── Step 2: Environment file ───
Write-Step "2/7" "Checking environment configuration"

$envFile = Join-Path $AppDir ".env"
$envExample = Join-Path $AppDir ".env.example"

if (Test-Path $envFile) {
    Write-Ok ".env file exists"
} elseif (Test-Path $envExample) {
    Write-Warn ".env not found — creating from .env.example"
    Copy-Item $envExample $envFile
    # Set development defaults
    (Get-Content $envFile -Raw) `
        -replace 'NODE_ENV=production', 'NODE_ENV=development' `
        -replace 'PORT=1337', "PORT=$Port" |
        Set-Content $envFile -NoNewline
    Write-Ok "Created .env with development defaults (NODE_ENV=development, PORT=$Port)"
    Write-Warn "Edit app/.env to configure Azure services (optional for dev mode)"
} else {
    Write-Warn "No .env or .env.example found — server will use built-in defaults"
}

# ─── Step 3: Backend dependencies ───
Write-Step "3/7" "Installing backend dependencies (app/)"

if (-not $SkipInstall) {
    Push-Location $AppDir
    try {
        & npm ci --no-optional 2>&1 | Out-Null
        if ($LASTEXITCODE -ne 0) {
            Write-Warn "npm ci failed, trying npm install..."
            & npm install --no-optional 2>&1 | Out-Null
            if ($LASTEXITCODE -ne 0) {
                $errors += "Backend npm install failed"
                Write-Fail "Backend dependencies failed to install"
            } else {
                Write-Ok "Backend dependencies installed (npm install fallback)"
            }
        } else {
            Write-Ok "Backend dependencies installed"
        }
    } finally {
        Pop-Location
    }
} else {
    Write-Ok "Skipped (--SkipInstall)"
}

# ─── Step 4: Frontend dependencies ───
Write-Step "4/7" "Installing frontend dependencies (app/client/)"

if (-not $SkipInstall) {
    Push-Location $ClientDir
    try {
        & npm ci 2>&1 | Out-Null
        if ($LASTEXITCODE -ne 0) {
            Write-Warn "npm ci failed, trying npm install..."
            & npm install 2>&1 | Out-Null
            if ($LASTEXITCODE -ne 0) {
                $errors += "Frontend npm install failed"
                Write-Fail "Frontend dependencies failed to install"
            } else {
                Write-Ok "Frontend dependencies installed (npm install fallback)"
            }
        } else {
            Write-Ok "Frontend dependencies installed"
        }
    } finally {
        Pop-Location
    }
} else {
    Write-Ok "Skipped (--SkipInstall)"
}

# ─── Step 5: TypeScript check ───
Write-Step "5/7" "Verifying frontend builds"

Push-Location $ClientDir
try {
    & npx tsc --noEmit 2>&1 | Out-Null
    if ($LASTEXITCODE -eq 0) {
        Write-Ok "TypeScript compilation clean"
    } else {
        $errors += "TypeScript errors found"
        Write-Fail "TypeScript errors — run 'cd app/client && npx tsc --noEmit' for details"
    }
} finally {
    Pop-Location
}

# ─── Step 6: Run tests ───
Write-Step "6/7" "Running test suites"

# Frontend tests
Push-Location $ClientDir
try {
    $vitestOutput = & npx vitest run --reporter=dot 2>&1
    if ($LASTEXITCODE -eq 0) {
        $passCount = ($vitestOutput | Select-String '(\d+) passed' | ForEach-Object { $_.Matches.Groups[1].Value })
        Write-Ok "Frontend tests passed ($passCount tests)"
    } else {
        $errors += "Frontend tests failed"
        Write-Fail "Frontend tests failed — run 'cd app/client && npx vitest run' for details"
    }
} finally {
    Pop-Location
}

# Backend tests
Push-Location $AppDir
try {
    $jestOutput = & npx jest --silent 2>&1
    if ($LASTEXITCODE -eq 0) {
        Write-Ok "Backend tests passed"
    } else {
        $errors += "Backend tests failed"
        Write-Fail "Backend tests failed — run 'cd app && npx jest' for details"
    }
} finally {
    Pop-Location
}

# ─── Step 7: Health check ───
Write-Step "7/7" "Development server smoke test"

Push-Location $AppDir
try {
    $env:NODE_ENV = "development"
    $env:PORT = "$Port"
    $serverProc = Start-Process -FilePath "node" -ArgumentList "server.js" -WorkingDirectory $AppDir -PassThru -WindowStyle Hidden -RedirectStandardError (Join-Path $env:TEMP "bootstrap-server-err.txt")

    Start-Sleep -Seconds 4

    try {
        $response = Invoke-WebRequest -Uri "http://localhost:$Port/health" -TimeoutSec 5 -UseBasicParsing -ErrorAction Stop
        if ($response.StatusCode -eq 200) {
            Write-Ok "Server responding on http://localhost:$Port/health"
        } else {
            $errors += "Health check returned $($response.StatusCode)"
            Write-Fail "Health check returned $($response.StatusCode)"
        }
    } catch {
        $errors += "Health check failed"
        Write-Fail "Server not responding on port $Port"
    }
} finally {
    if ($serverProc -and -not $serverProc.HasExited) {
        Stop-Process -Id $serverProc.Id -Force -ErrorAction SilentlyContinue
    }
    Pop-Location
}

# ─── Summary ───
$elapsed = $stopwatch.Elapsed
Write-Host "`n══════════════════════════════════════════════" -ForegroundColor Magenta

if ($errors.Count -eq 0) {
    Write-Host "  ✓ Bootstrap complete! ($([math]::Round($elapsed.TotalSeconds))s)" -ForegroundColor Green
    Write-Host "`n  To start developing:" -ForegroundColor White
    Write-Host "    cd app" -ForegroundColor Gray
    Write-Host "    `$env:NODE_ENV='development'; node server.js" -ForegroundColor Gray
    Write-Host "`n  Or with Vite hot reload (frontend only):" -ForegroundColor White
    Write-Host "    cd app/client && npm run dev" -ForegroundColor Gray
} else {
    Write-Host "  ⚠ Bootstrap completed with $($errors.Count) error(s):" -ForegroundColor Yellow
    $errors | ForEach-Object { Write-Host "    - $_" -ForegroundColor Red }
}

Write-Host "══════════════════════════════════════════════`n" -ForegroundColor Magenta
exit $errors.Count
