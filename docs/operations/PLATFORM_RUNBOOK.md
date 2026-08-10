# Platform Runbook (Environment / Ops)

**Tracks:** #531 E5, #539 zip, #541 FE/API, #543 platform/edge split, #458, #457, #463  
**Scope:** Azure platform + edge + CI only — not product UX.

## Quick links

| Item | Location |
|------|----------|
| Env wave plan | `docs/operations/ENVIRONMENT_PLATFORM_PLAN.md` |
| Platform vs edge design | `docs/architecture/PLATFORM_EDGE_LAYERS.md` (ADR-003) |
| Deployment lanes + promotion (#442) | `docs/operations/DEPLOYMENT_LANES.md` + `scripts/configure-github-environments.ps1` |
| Rescue (CI merge lane) | `docs/operations/REPO_RESCUE_PLAN.md` |
| Platform secrets sync | `iac/TF/scripts/set-github-secrets-from-terraform.ps1` |
| Edge secrets sync | `iac/edge/scripts/set-github-secrets-from-edge.ps1` |
| Health workflow | `.github/workflows/36-health-check.yml` |
| Login failure alerts / runbook (#316) | `docs/operations/LOGIN_FAILURE_RUNBOOK.md` + `iac/TF/modules/app_insights` |
| Deploy workflow observability (#438) |
| **Runbooks index (#458)** | `docs/operations/RUNBOOKS.md` |
| **Credential rotation (#457)** | `docs/operations/CREDENTIAL_ROTATION.md` | `.github/actions/deploy-observability` + `scripts/ci/emit-deploy-event.sh` (wired in `21a`, `32`) |
| Manual workflow concurrency (#439) | Env-scoped groups on `30`/`40` with `cancel-in-progress: false` (queue, don’t cancel) |

## Target architecture (#541 + #543)

| Tier | Model | Host | Layer | Who builds deps |
|------|-------|------|-------|-----------------|
| **Frontend origin** | **B** static `$web` | Storage (private) | **platform** `iac/TF` | CI client `dist` only |
| **Frontend public** | Front Door | AFD ± custom DNS | **edge** `iac/edge` | N/A |
| **API** | **C** container | **ACA** | **platform** | Image (`30` → `32`) |
| Zip mono | **A** legacy | App Service RFP | platform | CI zip (`20` → `21a`) |

**Shearing:** platform owns private app infra; edge owns public FE URL (`STATIC_SITE_URL`). Classic CDN is **removed** from platform.

**App-lane residual:** FE API base URL wiring in React, Express CORS (not env PRs). **Entra SPA redirect URIs** for public FE are edge-owned (not app PR).

## Deploy paths

1. **Platform apply:** `10-infra-plan` → `11-infra-apply`  
2. **Edge apply (after platform):** `workflows `14-edge-plan` / `15-edge-apply` (`iac/edge`) → edge secret sync  
3. **Frontend static upload:** `22-release-static-site` → `$web` (OIDC RBAC; network via PE/VNet or explicit interim) → probe **edge** URL  
4. **API container:** `30` → `32` → `/health`  
5. **Zip legacy A:** `20` → `21a` → `/health`  
6. **Cosmos sample/config seed:** `33-seed-cosmos` (ACA Job + app UAMI) — see below  

### Cosmos seed via ACA Job (#230 / #272)

Private Cosmos (public network **disabled**, keys off) is only reachable from VNet/PE paths. **Do not** seed from a laptop or public GitHub runner data plane, and **do not** open Cosmos public access for seed.

| Piece | Owner | Notes |
|-------|--------|------|
| `azurerm_container_app_job.cosmos_seed` | platform TF `iac/TF` | Manual trigger; same ACA env + app UAMI as API |
| Job command | image | `node scripts/seed-database.js` (WORKDIR `/app`) |
| Data-plane auth | Cosmos SQL RBAC on app UAMI | `USE_MANAGED_IDENTITY=true` + `AZURE_CLIENT_ID` |
| Trigger | workflow `33-seed-cosmos.yml` | OIDC control plane only — starts the job, does not talk to Cosmos from the runner |
| Secret | `ACA_SEED_JOB_NAME` | From TF output via `set-github-secrets-from-terraform.ps1` |

**Operator path**

1. Ensure platform apply created the job (`11-infra-apply` after this resource lands).  
2. Ensure a SHA image with `scripts/seed-database.js` is in ACR (`30-build-container`).  
3. Sync secrets if needed: `pwsh iac/TF/scripts/set-github-secrets-from-terraform.ps1`.  
4. Dispatch **33 - Seed Cosmos (ACA Job)** with environment `dev` (optional `image_tag` = commit SHA).  
5. Workflow updates the job image, starts one execution, polls until `Succeeded` / `Failed`.  
6. Verify via authenticated API / job logs — not unauthenticated public Cosmos SDK from CI.

**Forbidden**

- `az cosmosdb update --public-network-access Enabled` for seed convenience  
- Operator CLI seed as user principal against PE-only account  
- Storing Cosmos keys or connection strings for seed workflows  


### Empty-state guard (#547)

`11-infra-apply` **refuses** create-only plans (`≥20` creates, 0 updates/deletes) unless `allow_greenfield_apply=true`.

| Symptom | Meaning | Action |
|---------|---------|--------|
| Plan `N to add, 0 change, 0 destroy` + live RG exists | CI `TF_STATE_KEY` points at empty/wrong blob | Align secret to the populated state key used by local E1, or restore state — **do not** greenfield-apply |
| Entra `403 Authorization_RequestDenied` on app/group | OIDC SP lacks Graph app/group write | Grant least-privilege Graph roles **or** import existing objects |
| Edge apply before platform contract outputs | Edge `remote_state` missing platform outputs | Platform apply first |  

## Dependency ownership

| Lane | Who installs prod deps | Who builds React | Artifact contains `node_modules`? |
|------|------------------------|------------------|-----------------------------------|
| **Static FE (B)** | N/A (static files only) | CI `app/client` → `dist` | **No** |
| **ACA API (C)** | **Image build** | Optional in image until app split | In **image** |
| **Zip mono (A)** | **CI** (`npm ci --omit=dev` in `20-build-zip`) | CI client build | **Yes (production only)** |

### Frontend Model B — private origin + edge

- **Platform TF:** static website on storage, `public_network_access_enabled=false`, Deny, **no shared keys**, OIDC `Storage Blob Data Contributor`
- **Edge TF:** Azure Front Door (+ DNS/custom domain); outputs `STATIC_SITE_URL`
- **CI upload:** OIDC RBAC; no durable storage IP allowlists (BaseCoat FW rules)
- **Secrets:** platform → account names; edge → `STATIC_SITE_URL` / AFD host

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

