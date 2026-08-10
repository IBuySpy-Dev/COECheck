# Environment / Platform Plan — Separate from App Backlog

**Date:** 2026-08-09  
**Status:** E0–E5 DONE; **#541** B+C skeleton; **#543** platform vs edge (Front Door) split  
**Tracking:** #531 (parent), #539 (zip A), #541 (B+C), #543 (edge layer)  
**Related:** `REPO_RESCUE_PLAN.md` (merge-lane rescue COMPLETE), residual ACR note  
**Default branch:** `master`

## Purpose

After the CI merge-lane rescue, **82 open issues** remain mixed across product, audits, and platform.  
This plan **splits environment/platform work from application functionality** and sequences **environment-only** recovery so deploy and runtime can succeed without touching product code.

| Work type | Definition | This plan |
|-----------|------------|-----------|
| **Environment / platform** | Azure resources, identity (OIDC/MI), secrets, registries, deploy workflows, env config, lanes | **IN SCOPE** |
| **App functionality** | Assessment UX, APIs business logic, AI product features, React, scoring, domain modeling | **OUT OF SCOPE** (parked) |

---

## Classification of open issues

### A — Environment / platform (IN SCOPE)

#### A1. Deploy blockers (P0 — unblocks production path)

| # | Title | Why environment |
|---|--------|-----------------|
| **222** | `30-build-container` fails when required secrets missing | Repo/env secrets + OIDC wiring |
| **248** | ACA deploy blocked: image not in ACR | ACR presence + push path (rescue residual) |
| **229** | Deploy full Azure infra via Terraform | Core platform resources |
| **230** | Deploy NextRung to App Service (first prod deploy) | Env deploy + smoke (depends on #229) |
| **251** | App Service startup timeout | Runtime env: Node, port, app settings, MI |
| **272** | Cosmos MI auth / `NODE_ENV` not resolving health | Managed identity + Cosmos RBAC + app settings |

#### A2. Identity & registry hardening (P0/P1)

| # | Title | Why environment |
|---|--------|-----------------|
| **359** | OIDC bootstrap for enterprise-scoped issuer | Largely done in rescue; verify residual gaps |
| **435** | OIDC success validation in container build | Workflow env auth gate |
| **445** | OIDC SP over-scoped (AUDIT-003) | Least-privilege identity |
| **446** | ACR admin account anti-pattern (AUDIT-004) | Registry auth model |
| **444** | Container image tagging `:latest` (AUDIT-002) | Artifact governance |

#### A3. Deploy path & lanes (P1)

| # | Title | Why environment |
|---|--------|-----------------|
| **231** | Deploy AI Foundry module (`iac/TF-ai`) | Infra module (after #229) |
| **442** | Formal deployment lanes dev/staging/prod | GitHub Environments + protection |
| **443** | DB deploy `cancel-in-progress: false` (AUDIT-001) | Workflow concurrency safety |
| **453** | Post-deployment validation not enforced | Deploy health gates |
| **456** | Container image scanning not enforced | Registry/CI security gate |
| **438** | No structured observability in deploy workflows | Deploy ops telemetry |
| **454** | Observability configuration gap | App Insights / env wiring |
| **316** | Production login failure alerts | Env monitoring (not app login UI) |

#### A4. Platform governance / solo-dev CI profile (P1/P2)

| # | Title | Why environment |
|---|--------|-----------------|
| **358** | Runner onboarding / shared-build-agents | CI environment routing |
| **506–523** cluster | Solo-dev profile, branch protection, auto-merge, rulesets | Repo environment / GitHub config |
| **449** | GitHub config not version-controlled | Platform config as code |
| **459** | CAF naming not enforced | IaC standards |
| **460** | Terraform secrets injection anti-pattern | IaC secret hygiene |
| **455** | Artifact retention policy | CI environment policy |
| **457–458, 463–465** | Rotation, runbooks, on-call, IR, NIST mapping | Ops environment docs |
| **461–462** | Workflow duplication / load test promotion | CI structure (low) |
| **439** | Concurrency collision in manual workflows | Workflow env safety |
| **479, 487–489** | Issue-lifecycle / project automation | GitHub platform automation (not app) |
| **480, 484** | Workflow docs / copilot-setup learnings | CI docs |
| **482** | RCA tracking for broken builds | Close/link to rescue; no product code |
| **274** | `deploy-staging` legacy artifact | Deploy artifact hygiene |
| **236** | Tag/publish release v1.0.0 | Release environment (after green deploy) |

#### A5. Supply-chain / deps that block **environment builds** (narrow)

| # | Title | Note |
|---|--------|------|
| **254–258, 271, 475** | CVE / npm audit clusters | **Only** if they break CI image build or deploy packaging — otherwise park under app/deps backlog |

Treat CVE bulk as **environment** only when required for a green container/App Service package. Prefer Dependabot PRs; no feature work.

---

### B — Application functionality (OUT OF SCOPE — park)

Do **not** pull these into environment waves.

| # | Title | Bucket |
|---|--------|--------|
| **275** | Real Azure OpenAI integration for assessment generation | App / AI product |
| **276** | Assessment creation UI + AI schema generation | App / UI |
| **277** | Azure Load Testing + Playwright E2E replace K6 | App quality (use after env healthy) |
| **235** | Lighthouse / a11y / perf budgets | App quality |
| **288, 299** | API Security Agent on assessment routes | App security review |
| **289, 300** | Cosmos circuit breaker resilience patterns | App resilience code |
| **292–294** | Instruction/skill customizations (Cosmos patterns, Playwright, DDD) | Guidance / app domain |
| **301–302** | Domain designer / data integrity for assessments | App domain |
| **440–441** | Frontend coverage thresholds / load profile mapping | App test policy |
| **436–437** | ESLint/E2E non-blocking | Quality policy (can follow env; not runtime env) |
| **447, 451–452** | Security gates non-blocking, CODEOWNERS, quality baseline | Process/quality (optional after E-waves) |
| **241** | Security findings triage routing | Process |

**Parking rule:** label or milestone `parked/app` (or project column **App backlog**). Environment agents must not expand scope into these issues.

---

## Dependency graph (environment only)

```text
                    ┌─────────────────────┐
                    │ E0 Identity+secrets │
                    │ OIDC verify, ACR,   │
                    │ GH secrets (#222,   │
                    │ #359, #435, #248)   │
                    └──────────┬──────────┘
                               │
                    ┌──────────▼──────────┐
                    │ E1 Terraform core   │
                    │ #229 (+ state FW)   │
                    └──────────┬──────────┘
                         ┌─────┴─────┐
                         ▼           ▼
              ┌──────────────┐  ┌──────────────┐
              │ E2 App Svc   │  │ E3 Container │
              │ runtime env  │  │ build/push   │
              │ #230 #251    │  │ #222 #248    │
              │ #272         │  │ #444 #446    │
              └──────┬───────┘  └──────┬───────┘
                     │                 │
                     └────────┬────────┘
                              ▼
                    ┌─────────────────────┐
                    │ E4 Lanes+governance │
                    │ #442 #443 #445      │
                    │ #453 #456 #231      │
                    └──────────┬──────────┘
                               ▼
                    ┌─────────────────────┐
                    │ E5 Ops+observability│
                    │ #316 #438 #454      │
                    │ runbooks #458       │
                    └─────────────────────┘
```

---

## Execution waves

### Wave E0 — Identity, secrets, registry foundation (now)

**Goal:** CI can authenticate to Azure and target a real ACR; no missing-secret hard fails.

| Step | Issue(s) | Action | Done when |
|------|----------|--------|-----------|
| E0.1 | #359, rescue residual | Verify FICs use enterprise issuer `…/ibuyspy`; env subjects for `dev`/`staging`/`prod`; bootstrap scripts auto-detect issuer | `azure/login` green on container + zip deploy; scripts + TF defaults aligned |
| E0.2 | #222 | Ensure `AZURE_CLIENT_ID`, `AZURE_TENANT_ID`, `AZURE_SUBSCRIPTION_ID`, `ACR_NAME` set at repo or `dev` environment; fail-fast message already present — make values real | `30-build-container` past secret gate |
| E0.3 | #248, ACR residual | Confirm ACR exists in subscription (or provision via TF); set `ACR_NAME`; grant push identity `AcrPush` | Registry resolvable; no “registry not found” |
| E0.4 | #435 | After login, assert `az account show` / ACR login success before push | No silent OIDC continue |
| E0.5 | #446 (start) | Prefer MI/RBAC push path; plan disable of ACR admin (finish in E3) | Decision recorded; no new admin-key usage |

**Out of wave:** any `app/` product changes.

---

### Wave E1 — Core Azure infrastructure (#229)

**Goal:** Full platform stack in target RG (Cosmos, App Insights, Storage, identities, App Service bindings).

| Step | Action | Done when |
|------|--------|-----------|
| E1.1 | Unblock TF state storage: dedicated tfstate RG + `SecurityControl=Ignore` tag + publicNetworkAccess Enabled (AAD auth, shared key off). MCAPSGov modify policies force Disabled without the tag. | **DONE** — `terraform init -reconfigure -backend-config=backend.hcl` works |
| E1.2 | `terraform plan` for `iac/TF` with validated tfvars/backend (never commit secrets); azurerm 5.x attribute renames (e.g. Cosmos `local_authentication_enabled`); ACA `logs_destination`; SHA image tag | **DONE** — plan clean with `deploy_azure_search=false` |
| E1.3 | Import pre-created RG/ACR if needed; `terraform apply` core modules (App Service, ACA env+app, Cosmos, MI, Entra, ACR RBAC). Azure AI Search gated via `deploy_azure_search` (eastus2 capacity InsufficientResourcesAvailable) | **DONE** — core resources live; Search deferred |
| E1.4 | Regenerate app env from TF outputs (`generate-env-from-terraform` / secrets scripts) | **DONE** — local `app/.env` generated (gitignored); no secrets committed |
| E1.5 | Wire GH secrets/vars from outputs where appropriate | **DONE** — TF-driven GH secrets set; OIDC SP has Storage Blob Data Contributor on tfstate SA |
| E1.6 | Fix CI `10-infra-plan`: runner-az firewall, enterprise OIDC issuer FICs; **no CI tfvars generation** — outputs → `set-github-secrets-from-terraform.ps1` → `TF_VAR_subscription_id`/`tenant_id`; names via `variables.tf` defaults | **DONE** — plan green on PR #534; tfvars generator removed on E2 branch |

**Depends on:** E0 (OIDC for apply workflows if automated).  
**Does not include:** AI product endpoints usage (#275) — only optional AI **infra** later (#231 in E4).

---

### Wave E2 — App Service runtime environment (#230, #251, #272)

**Goal:** App process starts and `/health` succeeds using **configuration and identity**, not feature code.

| Step | Issue(s) | Action | Done when |
|------|----------|--------|-----------|
| E2.1 | #251 | Logs: crash was missing `express` under Run-From-Zip (no Oryx). Fix: package prod `node_modules` in `20-build-zip`; stack `NODE\|20-lts`, `PORT=8080`, startup `node server.js` | Worker starts &lt; timeout |
| E2.2 | #272 | Cosmos SQL Data Contributor on app MI; app settings `USE_MANAGED_IDENTITY` + `COSMOS_*` + `AZURE_CLIENT_ID` (UAMI) | Health no longer hangs on Cosmos |
| E2.3 | #230 | Zip build (with deps) + `21a` deploy; smoke `/health` | First successful App Service deploy |
| E2.4 | #316 (partial) | Alert rule on health/login failures via App Insights availability | Alert exists |

**Boundary:** If startup fails due to **application bug** in route code, file/park under app backlog — do not “fix product” inside E2 beyond config toggles.

---

### Wave E3 — Container path (#222, #248, #444, #446)

**Goal:** Build → push (SHA tag) → ACA/App Service container pull works.  
**Status:** IN PROGRESS (E3.1–E3.2 green; E3.3 admin default false + apply; E3.4 SHA release)

| Step | Issue(s) | Action | Done when |
|------|----------|--------|-----------|
| E3.1 | #222, #248 | Green `30-build-container` push to ACR | Image digest in ACR — recent runs success |
| E3.2 | #444 | Enforce SHA tags; stop unconditional `:latest` on protected branches | `30-build-container` tags only SHA/`image_tag`; no `:latest` |
| E3.3 | #446 | Disable ACR admin; AcrPush (CI) + AcrPull (runtime MI) | `acr_admin_enabled` default **false**; AcrPush OIDC SP + AcrPull UAMI; ACA registry uses MI |
| E3.4 | #248 | Re-run ACA/container release against SHA tag | Deploy no longer `MANIFEST_UNKNOWN` |

**E3 residual:** Cosmos private path (PE/VNet) for ACA/App Service — same as E2; no durable public IP allowlist.

**Zip dependency model (#539):** Run-From-Package only — `WEBSITE_RUN_FROM_PACKAGE=1`, `SCM_DO_BUILD_DURING_DEPLOYMENT=false`. CI bakes production `node_modules` into the zip (`20-build-zip`). Container lane still owns deps in the Dockerfile. Do not rely on Oryx under RFP.

**Target composition (#541):** Frontend **Model B** (static `$web` via `22-release-static-site`) + API **Model C** (ACA via `30`/`32`). Zip mono path remains **legacy** until app-lane CORS/base-URL/MSAL work lands. Platform skeleton: TF public network path for static host (Deny + temp CI IP), OIDC Blob Data Contributor, `STATIC_SITE_URL` secret, hardened workflow 22.

---

### Wave E4 — Lanes, safety, AI infra module

**Status:** IN PROGRESS  
**Lanes doc:** `docs/operations/DEPLOYMENT_LANES.md`

| Step | Issue(s) | Action | Done when |
|------|----------|--------|-----------|
| E4.1 | #443 | `cancel-in-progress: false` on DB deploy concurrency | **Done** — `database-cicd.yml` |
| E4.2 | #442 | Document + configure GitHub Environments `dev` / `staging` / `prod` protection | **Done** — envs exist; protection deferred solo-dev; lanes doc |
| E4.3 | #445 | Split or scope OIDC identities per lane (least privilege) | **Tracked exception** in lanes doc until multi-env resources |
| E4.4 | #453, #456 | Post-deploy health check job; image scan gate on push | Health on `21a`/`32`; Trivy CRITICAL/HIGH on `30-build-container` |
| E4.5 | #231 | Apply `iac/TF-ai` **infrastructure only**; wire endpoint settings | Deferred — cost/capacity; secrets already present for AI names; no product UI |
| E4.6 | Solo-dev cluster #506–#523, #358, #449 | Branch protection / ruleset / runner routing as needed for safe merges | PR-required protection on `master` (no force-push) |

---

### Wave E5 — Observability & operator readiness

**Status:** CLOSEOUT  
**Runbook:** `docs/operations/PLATFORM_RUNBOOK.md`

| Step | Issue(s) | Action | Done when |
|------|----------|--------|-----------|
| E5.1 | #438, #454 | Structured deploy logs + App Insights connection on all lanes | Secrets/App Insights wired; health probes log HTTP codes; deeper dashboards backlog |
| E5.2 | #458, #457, #463–#465 | Runbooks, rotation notes, IR stubs | **Done** — PLATFORM_RUNBOOK.md |
| E5.3 | #459, #460 | CAF naming checks; remove TF secret injection patterns | **Done path** — no CI tfvars gen; secrets from TF outputs |
| E5.4 | #236 | Tag v1.0.0 **after** E2/E3 green | **Deferred** — ACA app crash + Cosmos PE residual; App Service process health OK earlier |
| E5.5 | #274 | Remove or automate `deploy-staging` legacy artifact | **Parked** — tree under `app/deploy-staging` is app-lane hygiene, not env PR |
| E5.6 | #482 | Close or retarget RCA issue to this plan + completed rescue | Link rescue + this plan; close when accepted |

---

## Explicit non-goals (app)

- Assessment CRUD/UX, schema authoring product features  
- Azure OpenAI **product** integration UX (#275–#276)  
- Playwright/Lighthouse as product quality epics (run smoke only as deploy gate)  
- DDD/CQRS modeling, API security agent sprints on route handlers  
- Broad npm CVE churn except as required for build/deploy packaging  

When an environment task discovers an app defect: **log app issue, stay on env fix path.**

---

## Admission control (continues rescue discipline)

1. **Environment P0** (E0–E2) may interrupt lower work.  
2. **App parked issues** never jump environment queue.  
3. **Audit MEDIUM/LOW** (E4–E5) batch after deploy path green.  
4. No new long-lived worktrees until active env branch count ≤ 3.  
5. Never commit `.env`, `terraform.tfvars`, `backend.hcl`, or real Azure IDs in docs/PRs — placeholders only.

---

## Success criteria

| Criterion | Measure |
|-----------|---------|
| Secrets/OIDC | Container + App Service deploy workflows authenticate without missing-secret errors |
| ACR | Named registry in subscription; SHA image pushed; ACA/App Service can pull |
| Terraform core | #229 resources applied; outputs drive app settings |
| Runtime | App Service `/health` 200 within SLA; Cosmos MI works without hang |
| Governance | DB cancel-safe; no required `:latest`; lanes documented |
| Backlog hygiene | App issues labeled/parked; env issues ordered on #531 |
| Scope purity | No app feature PRs merged under this plan’s waves |

---

## Suggested first actions (when execution approved)

1. Label open issues: `env-platform` vs `app-backlog` (bulk).  
2. Execute **E0.1–E0.3** (OIDC verify + secrets + ACR existence) — unblocks #222/#248.  
3. Operator session for **E1** TF apply (firewall + plan + apply).  
4. **E2** health recovery using logs + RBAC only.  
5. Defer E4–E5 audits until first green deploy.

---

## Document control

| Version | Date | Note |
|---------|------|------|
| 1.0 | 2026-08-09 | Initial split + waves after #524 rescue |
| 1.1 | 2026-08-10 | #539 zip Model A: RFP on, Oryx build off; docs + TF |

**Owner:** platform / devops  
**Approver:** repo maintainer before E1 apply (irreversible Azure cost)
