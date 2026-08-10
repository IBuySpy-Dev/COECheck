# Design debate: Platform vs edge layers (CDN / Front Door / DNS)

**Status:** Proposed  
**ADR:** [ADR-003](../adr/ADR-003-platform-edge-split.md)  
**Tracking:** #543  
**Audience:** platform / infra only (no app product work)

---

## Problem

1. Static FE needs a **browser-reachable HTTPS origin**.
2. API (ACA) and data (Cosmos, storage data plane) should stay **private / RBAC**.
3. Classic CDN in `iac/TF` is the wrong product lifecycle and the wrong layer.
4. A single Terraform root forces every edge tweak through the same apply as Cosmos.

---

## BaseCoat shearing layers (mapped)

| Layer | Pace | This repo |
|-------|------|-----------|
| **Site** | Eternal | Org, CAF naming, repo layout |
| **Structure** | Rare | Two TF roots + remote-state contract (`platform` → `edge`) |
| **Skin** | Seldom | WAF policy, TLS min version, security headers at AFD |
| **Services** | Periodic | Front Door profile/endpoint, platform ACA/storage/Cosmos |
| **Space plan** | Occasional | Routes: `/` → storage origin, `/api/*` → ACA (optional later) |
| **Stuff** | Frequent | Cache purge paths, workflow 22 upload, secret sync scripts |

**Rule:** Stuff/Skin must not force Structure to expose private Services on the public internet.

### Entra identifiers (chicken-egg) — #569

| Identifier class | Layer | Example |
|------------------|-------|---------|
| Internal API | Platform | `api://{clientId}`, `access_as_user`, Graph api_access, admin consent |
| Public SPA | Edge | `https://{afd-endpoint}/`, public ACA + App Service origins, localhost SPA redirects |
| App Insights | Platform | Single `module.app_insights` connection string + IK wired to App Service and ACA |

Platform never needs the public FE URL. Edge never sets Application ID URI.  
Platform must ignore SPA on the app registration so apply order does not wipe edge redirects.

**Single deploy app registration:** Platform `azuread_application` uses `prevent_duplicate_names = true` and display name `app-${var.app_name}` (e.g. `app-app-nextrung-dev`). Hosts and secrets must point at that one `client_id` (Application ID URI `api://{clientId}`). Orphan apps with the same display name from lost-state greenfield runs should be deleted (#577) — do not create a second registration.

---

## Options debated

### Option 0 — Status quo (single root + optional classic CDN)

- `deploy_cdn` + `azurerm_cdn_profile` / `endpoint` in `iac/TF`.
- FE either hits storage web endpoint or azureedge.net.

| Pros | Cons |
|------|------|
| One apply | Classic CDN deprecated; couples edge to platform |
| Simple mentally | Encourages public storage for origin |

**Verdict:** Reject for target state. Keep only as historical.

### Option 1 — Public storage static website only (no CDN/AFD)

- Platform enables static website + public network path; workflow 22 uploads `$web`.
- Browsers use `*.web.core.windows.net`.

| Pros | Cons |
|------|------|
| Fastest FE host | Storage is a public surface (even with Deny + IP games) |
| No edge cost | No custom domain/WAF without bolting CDN later |
| | Ugly URLs; CORS/MSAL redirect churn |

**Verdict:** Acceptable **dev-only interim**, not target prod posture.

### Option 2 — Single root, Front Door module beside app (monolith TF)

- Replace classic CDN with AFD inside `iac/TF`.

| Pros | Cons |
|------|------|
| One repo path teams already know | Edge still blocks on platform plan |
| | Cert/DNS failures can fail whole app apply |
| | Violates shear: Skin/Services mixed |

**Verdict:** Reject as end state; OK only as a short spike.

### Option 3 — Two roots: platform + edge (recommended)

```text
iac/TF/          platform state  (app + private origin storage)
iac/edge/        edge state      (AFD + WAF + custom domains/DNS)
                     │
                     └── data.terraform_remote_state.platform
```

| Pros | Cons |
|------|------|
| Independent apply cadence | Two backends / workflows |
| Platform stays private | Remote-state contract must be versioned |
| Edge owns all public DNS/TLS | Private origin needs AFD Premium PE **or** transitional public origin |
| Aligns shearing layers | Slightly more operator docs |

**Verdict:** **Adopt** (ADR-003).

### Option 4 — Three roots (platform / data / edge)

- Further split Cosmos/data from compute.

| Pros | Cons |
|------|------|
| Maximum isolation | Over-partitioned for current team size |
| | More state glue than value today |

**Verdict:** Defer. Revisit if data-plane apply risk dominates.

### Option 5 — Azure Static Web Apps instead of storage + AFD

| Pros | Cons |
|------|------|
| Managed FE + auth hooks | Different deploy model; less CAF control |
| | Still need API CORS/custom domain story |
| | Diverges from existing storage + workflow 22 investment |

**Verdict:** Out of scope unless product explicitly chooses SWA.

---

## Sub-debate: how private is the storage origin?

| Pattern | Storage PNA | Browser hits | CI upload | Cost / complexity |
|---------|-------------|--------------|-----------|-------------------|
| **A. Transitional public origin** | Enabled + Deny + temp runner IP | AFD → public web endpoint | OIDC + temp IP | Low; weaker isolation |
| **B. AFD Premium + Private Link to blob/static** | Disabled | AFD only | PE path or VNet runner | Higher SKU; best posture |
| **C. Public storage, no AFD** | Enabled | Direct storage URL | Temp IP | Lowest; no custom domain/WAF |

**Recommendation**

1. **Now (scaffold):** Option 3 structure + pattern **B** as target; platform default **PNA disabled**.
2. **Interim smoke only:** pattern **A** must be explicit `var` + tagged temporary — never durable IP allowlists.
3. **Never:** durable storage firewall IP allowlists as permanent “workaround”.

---

## Sub-debate: Front Door Standard vs Premium

| | Standard | Premium |
|--|----------|---------|
| Custom domain + TLS | Yes | Yes |
| WAF | Yes | Yes + deeper managed rules |
| Private Link origin | No | **Yes** |
| Cost | Lower | Higher |

**Recommendation:** Module supports both via `sku`; **Premium** required when `private_origin = true`.

---

## Sub-debate: DNS ownership

| Approach | Notes |
|----------|-------|
| DNS zones in edge root | Best when zone is app-specific |
| External DNS (manual / other sub) | Edge only outputs validation records + AFD endpoint host |
| DNS in platform | Reject — wrong layer |

Edge outputs always publish:

- `front_door_endpoint_host`
- `static_site_url` (https custom or default AFD host)
- `dns_validation_records` (map) for external zone operators

---

## Apply / CI lanes

| Workflow | Root | Trigger |
|----------|------|---------|
| `10-infra-plan` / `11-infra-apply` | `iac/TF` | Platform only |
| `14-edge-plan` / `15-edge-apply` (new) | `iac/edge` | After platform state exists |
| `22-release-static-site` | Upload `$web` | Platform RBAC; probe uses **edge** `STATIC_SITE_URL` |

Secret sync:

- Platform script: resource names, ACR, Cosmos endpoint, ACA name (no public FE URL required).
- Edge script: `STATIC_SITE_URL`, AFD names, optional custom domain.

---

## What stays on platform (app infra)

- Resource group, tags, CAF names
- Entra app / OIDC SP / user-assigned MI
- Cosmos, ACR, App Insights, Search (optional)
- ACA / App Service plan (API Model C / legacy A)
- Storage account + static website **origin** (private)
- RBAC for GitHub OIDC → `Storage Blob Data Contributor`

## What moves to edge

- Front Door profile, endpoint, origin groups, routes
- WAF
- Custom domains + managed certs
- DNS records **or** validation outputs
- Cache compression / purge role assignments scoped to AFD

## Explicit non-goals (this design)

- React/Vite API base URL and MSAL redirect changes (app lane)
- Express `*` health fix (app lane)
- Cosmos private endpoint (separate residual)
- Generating tfvars in CI

---

## C4-ish flow (target)

```text
Browser
   │
   ▼
Azure Front Door (+ WAF, custom domain)     ← iac/edge
   │ origin
   ├────────► Storage $web (static FE)      ← iac/TF (private)
   └────────► ACA (API) optional route      ← iac/TF
                    │
                    ▼
                 Cosmos / MI
```

---

## Rollout waves

| Wave | Work | Issue |
|------|------|-------|
| W0 | ADR + this debate + `iac/edge` scaffold + platform CDN deprecation | #543 |
| W1 | Edge module: AFD origin group + route to storage web host | #543 **code** |
| W2 | Workflows 14/15 + edge secret sync | #543 **code** |
| W3 | Custom domain + DNS outputs | #543 **code** |
| W4 | Premium + Private Link origin (`private_origin`) | #543 **code** |
| W5 | Optional AFD route `/api` → ACA (`enable_api_route`) | #543 **code** |

---

## Entra SPA redirects (edge-owned)

Platform zuread_application **does not** manage `single_page_application`.  
Edge attaches SPA redirect URIs (localhost defaults + AFD/custom FE URL) via `azuread_application_redirect_uris` when `manage_entra_spa_redirects=true` (default).  
Secret sync re-publishes `AAD_CLIENT_ID` and `ENTRA_SPA_REDIRECT_URIS` from edge outputs.

## Decision summary

| Question | Answer |
|----------|--------|
| Static website or App Service for FE? | **Static `$web` origin** (not App Service) |
| CDN classic in platform? | **No** — deprecate |
| Separate edge root? | **Yes** — `iac/edge` |
| Keep storage public forever? | **No** — private platform; edge is public door |
| Front Door vs CDN? | **Front Door** (Standard now, Premium for PE) |

