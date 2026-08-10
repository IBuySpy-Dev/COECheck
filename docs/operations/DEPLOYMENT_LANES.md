# Deployment Lanes (GitHub Environments)

**Tracks:** #442, #531 E4.2, #541 target FE/API  
**Repo:** IBuySpy-Dev/COECheck

## Environments

| Environment | Purpose | Protection (current) | Secrets source |
|-------------|---------|----------------------|----------------|
| `dev` | Primary platform lane (static FE + ACA API + TF apply; zip legacy) | None (solo-dev) | Repo secrets + env-scoped OIDC trio / ACR |
| `staging` | Promotion lane (created E4) | None until reviewers assigned | Mirror from TF outputs when provisioned |
| `prod` | Production lane (created E4) | None until reviewers assigned | Mirror from TF outputs when provisioned |
| `copilot` | Agent / automation isolation | N/A | Minimal |

## Target deploy composition (#541)

| Component | Model | Workflows | Notes |
|-----------|-------|-----------|-------|
| Frontend | B static | `22-release-static-site` | No runtime node_modules |
| API | C container | `30-build-container` → `32-release-aca-container` | ACA primary |
| Mono zip | A legacy | `20-build-zip` → `21a-deploy-appservice-zip` | Keep until app split done |
| Edge (AFD/WAF/DNS/Entra SPA) | Platform-edge shear | `14-edge-plan` → `15-edge-apply` | State key separate; see ADR-003 / #543 |

## Rules

1. Deploy workflows (`22`, `21a`, `32`, `11-infra-apply`, container build) bind `environment:` to the target lane.
2. **No CI-generated tfvars.** Defaults in `iac/TF` and `iac/edge` variables; apply outputs → `set-github-secrets-from-terraform.ps1` / `iac/edge/scripts/set-github-secrets-from-edge.ps1` → GitHub secrets/vars.
3. Empty secrets must not override TF defaults (see plan/apply workflows).
4. DB deploy concurrency: `cancel-in-progress: false` (`database-cicd.yml`) — BaseCoat DB guardrail.
5. Post-deploy health: ACA/App Service probe `/health`; static site probes `STATIC_SITE_URL`.
6. Container images: SHA tags only; Trivy CRITICAL/HIGH gate on `30-build-container`.
7. Storage/static CI firewall: temporary runner IP only, always cleaned up — never durable allowlist.

## OIDC least privilege (#445 / E4.3) — tracked exception

**Current:** Single GitHub OIDC app SP holds broad subscription rights (Contributor-class) used by plan/apply/deploy for the solo-dev `dev` lane.

**Target:** Per-lane identities (or RG-scoped custom roles): TF plan read-only, apply narrower write, deploy AcrPush + website contributor only.

**Exception owner:** platform maintainer  
**Until:** Split when staging/prod get real resources (not empty env shells). Do **not** strip `dev` rights mid-rescue without a dual-identity cutover plan.

## Branch protection (#E4.6)

Prefer repo **rulesets** or classic branch protection on `master`:

- Require pull request before merge
- Block force-push
- Optional: required checks (`plan`, `Secret Scan`) once stable

Solo-dev may keep `required_approving_review_count: 0` while still requiring a PR (no direct push).

## Related

- `docs/operations/ENVIRONMENT_PLATFORM_PLAN.md` — E0–E5 waves
- `docs/operations/PLATFORM_RUNBOOK.md` — ops / IR / residuals
- `iac/TF/scripts/set-github-secrets-from-terraform.ps1`

