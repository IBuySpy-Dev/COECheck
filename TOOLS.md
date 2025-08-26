# COECheck — Tools & quick commands

This file is a short reference of the development, CI, and infra tooling used in this repository.

Prerequisites
- Node.js >= 20, npm
- Terraform >= 1.9
- Azure CLI (`az`) and GitHub CLI (`gh`) installed
- PowerShell (pwsh) for provided scripts

Frontend (local)
- cd app/
- Install: `npm ci`
- Build: `npm run build` (calls `gulp`)
- Manual gulp build: `npx gulp`
- Start (dev): `node server.js` (run from `app/`)
- Unit tests: `npm --prefix app test`
- E2E (Playwright): `npm --prefix app run test:e2e`

Gulp tips
- List available gulp tasks: `npx gulp --tasks`
- If CI fails on missing optional vendor files, `gulp.src(..., { allowEmpty: true })` is used in `app/gulpfile.js` to tolerate missing globs.

Terraform (iac/TF)
- Work from the `iac/TF` folder.
- Initialize (reconfigure backend):
  - `terraform init -reconfigure -backend-config=backend.hcl`
- Plan/apply with vars file:
  - `terraform plan -var-file=terraform.tfvars`
  - `terraform apply -var-file=terraform.tfvars`
- Important: do NOT commit secrets. Keep `terraform.tfvars` out of VCS (use `terraform.tfvars.example` in repo and store real `terraform.tfvars` in CI or local secure storage).

Useful TF scripts (iac/TF/scripts)
- `bootstrap-remote-state.ps1` / `run-bootstrap-remote-state.ps1`
- `terraform-init.ps1`
- `generate-env-from-terraform.ps1`
- `set-github-secrets-from-terraform.ps1`
- `import-existing-role-assignments.ps1`

GitHub Actions (CI/CD)
- Key workflows:
  - `20 - Build App (Zip)` -> `.github/workflows/20-build-zip.yml`
  - `21 - Release App Service (Zip)` -> `.github/workflows/21-release-appservice-zip.yml`
  - `22 - Release Static Site + CDN` -> `.github/workflows/22-release-static-site.yml`
- Dispatch examples (GitHub CLI):
  - Build is triggered by pushes; to run a release manually:
    - `gh workflow run 21-release-appservice-zip.yml -f environment=Production -f webapp_name=app-REDACTED`
    - `gh workflow run 22-release-static-site.yml -f environment=Production`

Azure / OIDC notes
- This repo supports GitHub OIDC federated credentials. Terraform creates `azuread_application_federated_identity_credential` resources using `var.github_oidc_subjects` — ensure subjects match your repo/environment names.
- For CLI debugging you can use `az login` and `az account set --subscription <id>` (but production deployments should use the GitHub Actions OIDC workflows).

Repository scripts (app/scripts)
- `app/scripts/configure-managed-identity.ps1` — helper to assign webapp MI and set app settings.

Security reminder (critical)
- Follow the repository's secret-protection guidance: never commit secrets. If secrets were committed accidentally, do NOT push — use `git reset --soft HEAD~1`, remove secrets, update `.gitignore`, then re-commit.

If you want, I can:
- create `iac/TF/terraform.tfvars.example` and add `iac/TF/terraform.tfvars` to `.gitignore`,
- or generate a short `scripts/` wrapper to run common CI commands locally.

--
File created: `TOOLS.md` (repo root)
