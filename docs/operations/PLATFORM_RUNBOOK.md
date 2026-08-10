# Platform Runbook (Environment / Ops)

**Tracks:** #531 E5, #539 zip model, #541 FE/API split target, #458, #457, #463  
**Scope:** Azure platform + CI only — not product UX.

## Quick links

| Item | Location |
|------|----------|
| Env wave plan | `docs/operations/ENVIRONMENT_PLATFORM_PLAN.md` |
| Deployment lanes | `docs/operations/DEPLOYMENT_LANES.md` |
| Rescue (CI merge lane) | `docs/operations/REPO_RESCUE_PLAN.md` |
| TF secrets sync | `iac/TF/scripts/set-github-secrets-from-terraform.ps1` |
| Health workflow | `.github/workflows/36-health-check.yml` |

## Target architecture (#541)

| Tier | Model | Host | Who builds deps | Runtime `node_modules`? |
|------|-------|------|-----------------|-------------------------|
| **Frontend** | **B** (static) | Storage `$web` (`STATIC_SITE_URL`) ± CDN | CI `app/client` only (`22-release-static-site`) | **No** |
| **API** | **C** (container) | **ACA** | Dockerfile / image (`30` → `32`) | **In image** |
| Zip / App Service | **A** (legacy mono) | App Service RFP | CI full zip (`20` → `21a`) | Prod modules in zip |

**App-lane residual for full split:** FE API base URL, MSAL redirects to static host, Express CORS for static origin (not done in env PRs).

## Deploy paths

1. **Frontend static (target B):** `22-release-static-site` → `$web` upload (temp FW IP) → optional CDN purge → static probe  
2. **API container (target C):** `30-build-container` (SHA + Trivy) → `32-release-aca-container` → `/health`  
3. **Zip / App Service (legacy mono A):** `20-build-zip` → `21a-deploy-appservice-zip` → `/health`  
4. **Infra:** `10-infra-plan` → `11-infra-apply` (OIDC; no CI tfvars)

## Dependency ownership

| Lane | Who installs prod deps | Who builds React | Artifact contains `node_modules`? |
|------|------------------------|------------------|-----------------------------------|
| **Static FE (B)** | N/A (static files only) | CI `app/client` → `dist` | **No** |
| **ACA API (C)** | **Image build** | Optional in image until app split | In **image** |
| **Zip mono (A)** | **CI** (`npm ci --omit=dev` in `20-build-zip`) | CI client build | **Yes (production only)** |

### Frontend Model B — static website

- TF: `public_network_access_enabled=true`, network `default_action=Deny`, **no shared keys**, OIDC SP `Storage Blob Data Contributor`
- CI: temporary runner IP allowlist + **always** remove (same pattern as state storage) — **not** a durable FW workaround
- Secrets from TF: `MANAGED_STORAGE_ACCOUNT_NAME`, `STATIC_SITE_URL`, `MANAGED_STORAGE_URL`; CDN secrets optional

### Zip model A (legacy mono) — Run-From-Package

App Service settings (Terraform `modules/app_service`):

| Setting | Value | Why |
|---------|-------|-----|
| `WEBSITE_RUN_FROM_PACKAGE` | `1` | Zip mounted read-only as wwwroot (atomic swap) |
| `SCM_DO_BUILD_DURING_DEPLOYMENT` | `false` | Oryx **cannot** durable-install into an RFP mount |

**Do not** set both RFP=1 and Oryx build=true. Live symptom: no `oryx-manifest.toml`, bare `node server.js`.

### Container / ACA Model C

Dockerfile owns install (+ FE until product split). ACA pulls SHA-tagged image via UAMI AcrPull. No Oryx.

## Health & observability

- Prefer `GET /health` on App Service URL (`APP_SERVICE_URL`) and ACA hostname (`ACA_APP_HOSTNAME`).
- App Insights connection string is a GitHub secret from TF output — wire is platform; dashboards are baseline only.
- Deploy workflows should emit structured step summaries (image tag, revision, HTTP code). Expand as needed (#438).

## Known platform residuals (do not “workaround”)

| Residual | Correct path | Forbidden |
|----------|--------------|-----------|
| Cosmos from App Service/ACA blocked on public IP | Private endpoint / VNet integration (RBAC already OK) | Durable public IP allowlist |
| State storage runner IP open during CI | Temporary CI firewall pattern only | Permanent open / shared key |
| ACR | Admin **disabled**; AcrPush OIDC + AcrPull UAMI | Re-enable admin user |
| OIDC SP broad rights | Split per lane (#445) | Ignore least-privilege forever |
| ACA `/health` fail after image pull | App lane Express path + Cosmos PE | Infra “fix” inside `app/` |

## Secret / credential rotation (stub)

1. Rotate via Entra / Key Vault / TF-managed identity — never commit values.  
2. Re-run `set-github-secrets-from-terraform.ps1` after apply.  
3. Never put secrets in commit messages or PR bodies with raw values.  
4. If a secret appears in logs: **report it**, rotate, do not hide.

## Incident response stub

1. Identify lane (`dev` / `staging` / `prod`) and path (zip vs container vs TF).  
2. Capture failing workflow run ID + first error step.  
3. Check Azure resource health (App Service / ACA revision / ACR / Cosmos network).  
4. Prefer rollback: previous SHA image on ACA or prior zip artifact.  
5. File/link issue under #531 platform plan; do not mix app feature fixes into env PRs.

## Release tagging

Tag `v1.0.0` only when **platform** smoke is green **and** product accepts App Service or ACA runtime (Express/Cosmos residuals resolved on their lanes). See E5.4 in the env plan.
