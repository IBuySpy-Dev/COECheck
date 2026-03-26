<#
.SYNOPSIS
Initialize and deploy AI Foundry independently of the main Terraform deployment.

.DESCRIPTION
Runs terraform init (with backend.hcl) and then plan or apply for the AI Foundry
deployment at iac/TF-ai/. This deployment is separate from the main iac/TF infrastructure
and can target a different Azure region optimized for AI model availability.

Prerequisites: Run scripts/bootstrap-infra.ps1 first to generate backend.hcl and terraform.tfvars.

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
    # Validate prerequisites
    if (-not (Test-Path "backend.hcl")) {
        Write-Host "ERROR: backend.hcl not found." -ForegroundColor Red
        Write-Host "Run scripts/bootstrap-infra.ps1 from the repo root to generate all config files." -ForegroundColor Yellow
        exit 1
    }

    if (-not (Test-Path "terraform.tfvars")) {
        Write-Host "ERROR: terraform.tfvars not found." -ForegroundColor Red
        Write-Host "Run scripts/bootstrap-infra.ps1 from the repo root to generate all config files." -ForegroundColor Yellow
        exit 1
    }

    Write-Host "[ai-deploy] Initializing Terraform..." -ForegroundColor Cyan
    terraform init -backend-config=backend.hcl
    if ($LASTEXITCODE -ne 0) { throw "terraform init failed" }

    Write-Host "[ai-deploy] Running terraform $Action..." -ForegroundColor Cyan
    terraform $Action
    if ($LASTEXITCODE -ne 0) { throw "terraform $Action failed" }

    Write-Host "[ai-deploy] Done." -ForegroundColor Green

    if ($Action -eq "apply") {
        Write-Host ""
        Write-Host "Next: Run iac\TF\scripts\set-github-secrets-from-terraform.ps1 to sync AI outputs to GitHub secrets." -ForegroundColor Cyan
    }
}
finally {
    Pop-Location
}
