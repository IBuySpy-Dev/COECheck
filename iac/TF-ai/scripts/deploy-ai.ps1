<#
.SYNOPSIS
Initialize and deploy AI Foundry independently of the main Terraform deployment.

.DESCRIPTION
Runs terraform init (with backend.hcl) and then plan or apply for the AI Foundry
deployment at iac/TF-ai/. This deployment is separate from the main iac/TF infrastructure
and can target a different Azure region optimized for AI model availability.

.PARAMETER Action
Terraform action to perform: "plan" (default) or "apply".

.EXAMPLE
PS> ./deploy-ai.ps1 -Action plan
PS> ./deploy-ai.ps1 -Action apply
#>
param(
    [ValidateSet("plan", "apply")]
    [string]$Action = "plan"
)

$ErrorActionPreference = "Stop"

Push-Location $PSScriptRoot\..
try {
    Write-Host "[ai-deploy] Initializing Terraform..." -ForegroundColor Cyan

    if (-not (Test-Path "backend.hcl")) {
        Write-Error "backend.hcl not found. Copy backend.hcl.example to backend.hcl and fill in your values."
        exit 1
    }

    terraform init -backend-config=backend.hcl
    if ($LASTEXITCODE -ne 0) { throw "terraform init failed" }

    Write-Host "[ai-deploy] Running terraform $Action..." -ForegroundColor Cyan
    terraform $Action
    if ($LASTEXITCODE -ne 0) { throw "terraform $Action failed" }

    Write-Host "[ai-deploy] Done." -ForegroundColor Green
}
finally {
    Pop-Location
}
