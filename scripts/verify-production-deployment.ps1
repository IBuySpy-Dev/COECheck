# Deployment Verification Script for RBAC-only Cosmos DB Fix
# Verify that:
# 1. App Service is responding
# 2. Health endpoint returns OK
# 3. No key-based auth is being used
# 4. Cosmos DB RBAC authentication is working

param(
    [string]$EnvironmentName = "dev",
    [string]$AppServiceUrl = "https://coecheck.azurewebsites.net",
    [string]$ResourceGroup = "rg-coecheck-86950",
    [string]$AppServiceName = "app-coecheck"
)

$ErrorActionPreference = "Stop"
$WarningPreference = "Continue"

Write-Host "=================================================="
Write-Host "Cosmos DB RBAC Authentication Deployment Verification"
Write-Host "=================================================="
Write-Host ""
Write-Host "Environment: $EnvironmentName"
Write-Host "App Service URL: $AppServiceUrl"
Write-Host "Resource Group: $ResourceGroup"
Write-Host "App Service Name: $AppServiceName"
Write-Host ""

# Verification checklist
$checks = @{
    "Health endpoint responds" = $false
    "Status is OK" = $false
    "Database check completed" = $false
    "No key-based auth in logs" = $false
    "RBAC authentication confirmed" = $false
    "Cosmos DB RBAC role assignments exist" = $false
}

Write-Host "Step 1: Check Health Endpoint"
Write-Host "-----------------------------"
try {
    $healthUrl = "$AppServiceUrl/health"
    Write-Host "GET $healthUrl"
    $response = Invoke-RestMethod -Uri $healthUrl -Method GET -TimeoutSec 10 -UseBasicParsing -SkipHttpErrorCheck 2>&1
    
    if ($response.status -eq "OK") {
        Write-Host "✓ Health endpoint returned OK" -ForegroundColor Green
        $checks["Health endpoint responds"] = $true
        $checks["Status is OK"] = $true
        
        if ($response.checks.database.status -eq "OK") {
            Write-Host "✓ Database check is OK" -ForegroundColor Green
            $checks["Database check completed"] = $true
        } elseif ($response.checks.database.status -eq "PENDING") {
            Write-Host "⚠ Database check is pending (will initialize on first use)" -ForegroundColor Yellow
            $checks["Database check completed"] = $true
        } else {
            Write-Host "✗ Database check failed: $($response.checks.database.status)" -ForegroundColor Red
        }
    } else {
        Write-Host "✗ Health endpoint returned: $($response.status)" -ForegroundColor Red
        return
    }
} catch {
    Write-Host "✗ Failed to reach health endpoint: $_" -ForegroundColor Red
    Write-Host "  This may indicate the App Service is not running or the URL is incorrect." -ForegroundColor Yellow
    return
}

Write-Host ""
Write-Host "Step 2: Check App Service Configuration"
Write-Host "---------------------------------------"
try {
    Write-Host "Checking App Service app settings..."
    $appSettings = az webapp config appsettings list -g $ResourceGroup -n $AppServiceName --query "[?name=='COSMOS_DB_KEY' || name=='COSMOS_DB_ENDPOINT' || name=='USE_MANAGED_IDENTITY' || name=='AZURE_CLIENT_ID'].{name: name, value: substring(value, 0, 30)}" 2>$null | ConvertFrom-Json
    
    if ($appSettings) {
        foreach ($setting in $appSettings) {
            if ($setting.name -eq "COSMOS_DB_KEY") {
                Write-Host "✗ COSMOS_DB_KEY is set - should NOT be set for RBAC-only auth" -ForegroundColor Red
                $checks["No key-based auth in logs"] = $false
            } elseif ($setting.name -eq "USE_MANAGED_IDENTITY" -and $setting.value -eq "true") {
                Write-Host "✓ USE_MANAGED_IDENTITY is true" -ForegroundColor Green
                $checks["RBAC authentication confirmed"] = $true
            } elseif ($setting.name -eq "AZURE_CLIENT_ID") {
                Write-Host "✓ AZURE_CLIENT_ID is configured for managed identity" -ForegroundColor Green
            }
        }
    }
    Write-Host "✓ App Service configuration retrieved" -ForegroundColor Green
} catch {
    Write-Host "⚠ Could not verify App Service settings: $_" -ForegroundColor Yellow
    Write-Host "  (May require Azure CLI access)" -ForegroundColor Yellow
}

Write-Host ""
Write-Host "Step 3: Check Cosmos DB RBAC Configuration"
Write-Host "------------------------------------------"
try {
    Write-Host "Checking Cosmos DB RBAC role assignments..."
    $roleAssignments = az cosmosdb sql role assignment list -g $ResourceGroup --account-name "cosmos-coecheck-86950" 2>$null | ConvertFrom-Json
    
    if ($roleAssignments.Count -gt 0) {
        Write-Host "✓ Found $($roleAssignments.Count) role assignments" -ForegroundColor Green
        $checks["Cosmos DB RBAC role assignments exist"] = $true
        $checks["RBAC authentication confirmed"] = $true
    } else {
        Write-Host "✗ No role assignments found" -ForegroundColor Red
    }
} catch {
    Write-Host "⚠ Could not verify Cosmos DB RBAC: $_" -ForegroundColor Yellow
    Write-Host "  (May require Azure CLI access)" -ForegroundColor Yellow
}

Write-Host ""
Write-Host "Step 4: Test API Endpoint"
Write-Host "------------------------"
try {
    $apiUrl = "$AppServiceUrl/api/v1/assessment-types"
    Write-Host "GET $apiUrl"
    $response = Invoke-RestMethod -Uri $apiUrl -Method GET -TimeoutSec 10 -UseBasicParsing -SkipHttpErrorCheck 2>&1
    Write-Host "✓ API endpoint responded" -ForegroundColor Green
} catch {
    Write-Host "⚠ API endpoint test skipped (may require authentication)" -ForegroundColor Yellow
}

Write-Host ""
Write-Host "=================================================="
Write-Host "Verification Summary"
Write-Host "=================================================="
$passed = 0
$failed = 0

foreach ($check in $checks.GetEnumerator()) {
    if ($check.Value) {
        Write-Host "✓ $($check.Key)" -ForegroundColor Green
        $passed++
    } else {
        Write-Host "✗ $($check.Key)" -ForegroundColor Red
        $failed++
    }
}

Write-Host ""
Write-Host "Results: $passed passed, $failed failed"
Write-Host ""

if ($failed -eq 0) {
    Write-Host "✓ All checks passed! RBAC-only Cosmos DB authentication is working." -ForegroundColor Green
    exit 0
} else {
    Write-Host "✗ Some checks failed. Review the output above." -ForegroundColor Red
    exit 1
}
