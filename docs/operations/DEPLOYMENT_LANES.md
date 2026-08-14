# Deployment Lanes (GitHub Environments)

**Tracks:** #442, #531 E4.2, #541 target FE/API  
**Repo:** IBuySpy-Dev/COECheck  
**Last updated:** 2026-08-10 (formal lanes + promotion policy)

## Environments

| Environment | Purpose | Protection (target) | Secrets source | Owner |
|-------------|---------|---------------------|----------------|-------|
| `dev` | Primary platform lane (static FE + ACA API + TF apply; zip legacy) | None (solo-dev fast path) | Repo secrets + env-scoped OIDC / ACR | Platform maintainer |
| `staging` | Promotion / soak before prod | Optional wait timer; deploy from `master` only when enabled | Mirror TF outputs when provisioned | Platform maintainer |
| `prod` | Production | **Required:** deployment branches = protected/`master` only; optional reviewers + wait timer when team exists | Mirror TF outputs; never share dev keys | Platform maintainer |
| `copilot` | Agent / automation isolation | N/A | Minimal | Platform maintainer |

Configure / refresh protection with:

```powershell
pwsh -File scripts/configure-github-environments.ps1 -DryRun
pwsh -File scripts/configure-github-environments.ps1   # applies branch policies
# Optional when a reviewer login exists:
# pwsh -File scripts/configure-github-environments.ps1 -ProdReviewerLogins @('your-gh-login') -ProdWaitMinutes 5
```

## Target deploy composition (#541)

| Component | Model | Workflows | Notes |
|-----------|-------|-----------|-------|
| Frontend | B static | `22-release-static-site` | No runtime node_modules |
| API | C container | `30-build-container` → `32-release-aca-container` | **ACA primary** (Front Door → ACA) |
| Mono zip | A legacy | `20-build-zip` → `21a-deploy-appservice-zip` | Keep until app split done; **not** on FD |
| Edge (AFD/WAF/DNS/Entra SPA) | Platform-edge shear | `14-edge-plan` → `15-edge-apply` | State key separate; ADR-003 / #543 |
| Observability | Deploy events | `21a` / `32` + `.github/actions/deploy-observability` | Correlation id + optional App Insights (#438) |

## Promotion policy

```text
feature branch → PR → master (CI green)
       ↓
   deploy dev     (default lane; auto OK for solo-dev)
       ↓
   deploy staging (optional soak; same image SHA as dev)
       ↓
   deploy prod    (same image SHA; protected environment)
```

### Rules

1. **Same artifact:** promote by **git SHA / image tag**, never rebuild for prod from a different commit.
2. **Lane binding:** deploy workflows (`22`, `21a`, `32`, `11-infra-apply`, `30`, seed, health, load) bind `environment:` to the target lane input.
3. **No CI-generated tfvars.** Defaults in `iac/TF` and `iac/edge`; apply outputs → secrets scripts → GitHub secrets/vars.
4. **Empty secrets** must not override TF defaults (plan/apply workflows).
5. **DB deploy:** workflow concurrency `cancel-in-progress: false` (`database-cicd.yml`).
6. **Post-deploy health:** ACA/App Service `/health`; static `STATIC_SITE_URL`; use `36-health-check` after promote.
7. **Container images:** full git SHA only; floating tags rejected (#444); Trivy CRITICAL/HIGH on `30-build-container`.
8. **CI firewall:** temporary runner IP only; always cleaned up.
9. **OIDC subjects:** lowercase `environment:dev|staging|prod` + master + PR; enterprise issuer (#359).
10. **Aggregate release admission (#669):** Before Azure mutation, deploy workflows call `scripts/ci/require-release-admission.sh` for an **exact full commit SHA** and **fail-closed** unless every required workflow (`01-ci.yml`, `02-test.yml` by default) has `conclusion=success` for that SHA (waits up to 15 minutes while checks run). Terminal `failure` / `cancelled` / `skipped` / missing / timeout refuse deploy. Wired on:
    - `21a` zip — package SHA from `workflow_run.head_sha` or `build_run_id`
    - `32` ACA — `image_tag` (full git SHA; floating tags already rejected #444)
    - `31` App Service container — `image_tag`
    - `22` static — `github.sha`
    Manual dispatch cannot bypass admission. Self-test: `bash scripts/tests/require-release-admission.selftest.sh`.
11. **App Service zip slot + retain-on-fail (#670):** `21a` deploys the package to the **staging** slot only, probes `/health` on the slot host, and **swaps into production only when slot health is HTTP 200**. Unhealthy candidates never receive production traffic; last known-good production is retained. A `mutation-evidence` job always records when staging was mutated without a successful swap. Terraform provisions `azurerm_linux_web_app_slot.staging` for parity.

### SLA (operator targets)

| Action | Target | Notes |
|--------|--------|-------|
| Dev deploy after merge | ≤ 30 min | Includes build + ACA/static |
| Staging soak (when used) | ≥ 30 min or 1 health cycle | Before prod promote |
| Prod deploy window | Business hours preferred | Document exception in issue/PR |
| Rollback to previous SHA | ≤ 15 min | Re-run `32` / `22` with prior tag |
| Sev1 acknowledge | ≤ 30 min | See PLATFORM_RUNBOOK |

## Lane ownership (CODEOWNERS)

| Path | Reviewer |
|------|----------|
| `/iac/` | `@ivegamsft` (platform) |
| `/.github/workflows/` | `@ivegamsft` |
| `/docs/guardrails/`, `/docs/operations/DEPLOYMENT_LANES.md` | `@ivegamsft` |
| App product `/app/` | App owners (see root CODEOWNERS) |

Deploy approvals (GitHub Environment reviewers) are **separate** from CODEOWNERS PR review.

## Secrets by lane

| Secret / var | dev | staging | prod | Notes |
|--------------|-----|---------|------|-------|
| `AZURE_CLIENT_ID` (deploy OIDC) | **env secret** `gha-*-dev` | **env secret** `gha-*-staging` | **env secret** `gha-*-prod` | Per-lane deploy app from TF `#445` — not the MSAL app |
| `AZURE_TENANT_ID` / `AZURE_SUBSCRIPTION_ID` | repo or env | repo or env | repo or env | Non-secret identifiers only |
| `ACR_NAME` | required for container | same | same | |
| `AZURE_RESOURCE_GROUP` | required for deploy | lane RG when provisioned | lane RG | |
| App Insights connection (observe) | optional | optional | recommended | Deploy observe only; not a client secret |

Until staging/prod have dedicated Azure resources, they may remain **shell environments** (protection + docs only). Do not invent second subscriptions in docs.

## OIDC least privilege (#445 / E4.3) — tracked exception

**Current:** Single GitHub OIDC app SP holds broad subscription rights (Contributor-class) for solo-dev `dev`.

**Target:** Per-lane identities (or RG-scoped custom roles): TF plan read-only, apply narrower write, deploy AcrPush + website contributor only.

**Exception owner:** platform maintainer  
**Until:** Split when staging/prod get real resources. Do **not** strip `dev` rights mid-rescue without dual-identity cutover.

## Branch protection (#E4.6)

Prefer repo **rulesets** or classic branch protection on `master`:

- Require pull request before merge
- Block force-push
- Optional required checks once stable

`master` should require at least one approving review and CODEOWNERS enforcement for protected-path changes.

**Prod environment** should still restrict **deployment branches** to protected branches / `master` so feature branches cannot target prod.

## Related

- `scripts/configure-github-environments.ps1` — apply lane protection
- `docs/operations/ENVIRONMENT_PLATFORM_PLAN.md` — E0–E5 waves
- `docs/operations/PLATFORM_RUNBOOK.md` — ops / IR / residuals
- `docs/guardrails/oidc-federation.md` — OIDC issuer / subjects
- `docs/guardrails/container-image-tags.md` — SHA tags
- `iac/TF/scripts/set-github-secrets-from-terraform.ps1`
