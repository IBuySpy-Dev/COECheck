# ADR-005: Feature control, package entitlements, and meters

## Status

Accepted (P0–P3 delivered; P4 App Config and P5 billing remain optional/parked)

## Context

NextRung needs controlled rollout of product surfaces and a path to commercial
tiers (Basic / Premium / Enterprise) without rewriting the control plane later.

**Today (as-is):**

- Feature toggles live in application code and Cosmos `SystemConfig`
  (`feature-flags`), with local JSON fallback in development.
- Routes: `app/routes/feature-flags.js`; middleware: `app/middleware/require-flag.js`.
- SPA: `FeatureFlagContext` — **missing flag defaults to enabled**.
- Several server gates **fail open** on store/read errors.
- There is **no** `azurerm_app_configuration` (or equivalent) in platform IaC.
- Naming and resource identity follow CAF-generated names (ADR platform roots);
  app-owned config documents are not Azure resource names.

**Forces:**

| Force | Implication |
|-------|-------------|
| Kill-switches for incidents | Need fast global off without redeploy |
| Graceful degradation | Prefer hide/disable/readonly/fallback over hard 500s for non-core |
| Future packages / billing | SKU and meters must not be buried only in UI flags |
| Multi-env rings later | Optional release-ring store may justify App Configuration |
| BaseCoat security | Commercial gates must fail closed; no secrets in flag payloads |
| CAF / IaC | Resource names generated; do not hardcode platform names for config stores |
| Shearing layers | Billing adapter and edge release rings must not couple to Cosmos SKU model |

Boolean “feature flags” alone cannot safely express package membership, quotas,
or meter-backed limits. Collapsing SKU into App Configuration key-values would
make billing and multi-tenant entitlement hard to reason about and audit.

## Decision

We will treat product control as **three planes** with a single **effective
capability** evaluation:

```text
effective(capability) =
    package_grants(capability)
  ∧ release_flag_allows(capability)   // kill-switch / ring
  ∧ targeting_allows(principal|tenant)
  ∧ quota_allows(capability, usage)
```

### 1. Capability catalog (system of record for *what exists*)

- Stable IDs (e.g. `assessments.create`, `ai.assistant`, `exports.pdf`).
- **Groups** (feature sets) for admin UX and package composition — groups are
  labels over capabilities, not a second authorization engine.
- Metadata: default degrade mode, core vs commercial, owner, docs link.
- **Implemented seed (#584):** `app/config/capability-catalog.js` and
  [capability-catalog reference](../reference/capability-catalog.md).

### 2. Release flags (ship / safety)

- Global or ring-scoped on/off (and optional percentage / audience later).
- Purpose: incident kill-switch and progressive delivery — **not** SKU.
- Phase 1: continue Cosmos (or app config document) alongside catalog.
- Phase 2 (optional): Azure App Configuration **only** for multi-environment
  release rings / labels when operational pain justifies a new CAF-named store.
- App Config **must not** be the system of record for packages, invoices, or
  meter balances.

### 3. Package entitlements (commercial)

- Packages: **Basic**, **Premium**, **Enterprise** (extensible).
- Each package = set of capability grants + **limit profiles** (e.g. seats,
  assessments/month, AI calls/day).
- Tenant (or org) binds to one package (plus optional add-ons later).
- Evaluation is **server-side**; UI only reflects `GET /api/entitlements/me`
  (name illustrative).
- **Implemented seed (#585):** `app/config/package-catalog.js`,
  `app/services/entitlements-service.js`, routes under `/api/v1/entitlements`,
  and [package-entitlements reference](../reference/package-entitlements.md).

### 4. Meters and future billing

- Emit **usage events** (who, capability/meter, quantity, time, correlation id).
- Enforce **soft/hard limits** from the package limit profile before or after
  increment (product choice per meter).
- **Implemented seed (#586):** `usage-meter-service`, `require-meter` /
  `consumeMeterMiddleware`, Cosmos/dev `UsageEvents`, `GET /api/v1/entitlements/usage`,
  [usage-meters reference](../reference/usage-meters.md). Soft exceed allows + warn;
  hard exceed returns `429 QUOTA_HARD_EXCEEDED`; `hard:0` = no allowance.
- **Billing** is an outer adapter (export, webhook, or future commerce system).
  Do not embed payment provider specifics in the capability evaluator.

### 5. Precedence and defaults

| Layer | Unknown / error behavior |
|-------|---------------------------|
| Core product path (login, health, read-own baseline) | Stay available; flags may hide non-essential chrome only |
| Commercial / gated capability | **Default deny**; middleware **fail closed** on store errors |
| Release kill-switch off | Capability unavailable regardless of package |
| Package lacks capability | Unavailable (or degrade mode if explicitly configured) |
| Quota exceeded | `readonly` / `fallback` / `hard-block` per capability metadata |

**Degrade modes** (capability metadata): `hide` | `disable` | `readonly` |
`fallback` | `hard-block`. Server enforces; client must not be sole gate.

### 6. Data ownership (Phase 1)

Prefer **evolving Cosmos** documents (CAF account already exists) over a new
App Configuration resource:

| Document / collection concern | Responsibility |
|------------------------------|----------------|
| Capability catalog | Platform product definition (seed + admin) |
| Packages + limit profiles | Commercial definition |
| Tenant entitlement binding | Tenant admin / ops |
| Release flags | Eng / SRE kill-switch |
| Usage events / aggregates | Metering (append-friendly) |

Phase 1 may reuse `SystemConfig` with clearer document types **or** dedicated
containers added via the existing Cosmos `for_each` container list (never
mid-list `count` inserts — see CAF/Cosmos safety work). Exact schema is an
implementation issue, not this ADR.

### 7. Explicit non-goals (this ADR)

- Implementing Stripe/commerce checkout.
- Replacing Entra RBAC (`admin` / `contributor` / `reader`) — RBAC remains
  identity; packages gate **product surface**, not Azure control plane.
- Mandating App Configuration in the first delivery increment.

## Consequences

### Positive

- Clear split: ship flags vs sell packages vs measure usage.
- Safe path to Basic/Premium/Enterprise without rewriting flag booleans into SKUs.
- Fail-closed commercial gates reduce entitlement bypass risk.
- App Config remains optional and scoped to release rings — avoids chicken-egg
  with CAF naming and billing complexity.
- Aligns with platform/edge split: public SKU UX stays app-plane; edge does not
  own entitlements.

### Negative

- More concepts than a single boolean flag table; admin UX and docs must teach
  catalog vs package vs flag.
- Requires migrating “default enabled / fail open” behavior — temporary
  breakage risk if existing callers assumed open.
- Metering storage and retention policies need explicit design before high
  volume AI features.

### Risks

| Risk | Mitigation |
|------|------------|
| Legacy flags diverge from capability IDs | Mapping table + dual-read period; epic tracks cutover |
| Fail-closed locks out prod on Cosmos blip | Cache short TTL + last-known-good for **core**; commercial still closed; alert on evaluator errors |
| App Config added too early | Gate on multi-env ring requirement; CAF name via `naming.tf` only |
| Billing logic leaks into routes | Usage port interface; no provider SDKs in entitlement middleware |
| Groups used as authz | Document groups as composition only; evaluate capabilities only |

## Alternatives Considered

| Option | Why not (now) |
|--------|----------------|
| **App Configuration only** for all flags + SKUs | Poor fit for multi-tenant packages, audit of entitlements, meters; couples commercial data to a release tool |
| **LaunchDarkly / third-party only** | Extra vendor and secrets surface; still need package/meter store; revisit if org standardizes |
| **Keep boolean flags forever** | Cannot express packages, quotas, or degrade modes cleanly; fail-open defaults unsafe for paid gates |
| **Entitlements only in Entra app roles** | Roles fit coarse RBAC, not per-tenant SKU, meters, or marketing packages; role explosion |
| **Edge/Front Door feature routing as SKU** | Wrong layer; edge is public ingress (ADR-003), not commercial policy |

## Phased delivery (tracking)

| Phase | Outcome | Notes |
|-------|---------|--------|
| **P0** | Harden defaults: commercial fail-closed; explicit degrade modes; stop “missing = enabled” for gated IDs | Safety before new commerce |
| **P1** | Capability catalog + groups; map legacy flag names; seed data | Design freeze on ID vocabulary |
| **P2** | Packages Basic/Premium/Enterprise + tenant binding + `entitlements/me` API | Server enforcement |
| **P3** | Usage events + limit enforcement | Implemented seed (#586): `usage-meter-service`, `require-meter`, Cosmos `UsageEvents` |
| **P4** | Optional App Config release rings (CAF-named) | Only if multi-env rings require it |
| **P5** | Billing adapter (export/webhook) | After meters stable |

Implementation issues and the GitHub project are linked from the epic; this ADR
does not authorize code until issues are scheduled.

## Related

- Epic #582 — Feature control, package entitlements, and meters
- P0 #583 — Harden fail-closed defaults and degrade modes
- P1 #584 — Capability catalog, groups, legacy flag mapping
- P2 #585 — Packages Basic/Premium/Enterprise + entitlements API
- P3 #586 — Usage events and limit enforcement
- P4 #587 — Optional App Configuration for release rings (parked)
- P5 #588 — Billing adapter boundary (parked)
- ADR-003 — Platform vs edge IaC split (release/edge vs app policy)
- ADR-002 — Cosmos managed identity (preferred Phase 1 store access)
- Design debate (session): feature flags, groups, degrade, meters/billing
- CAF naming — `docs/guardrails/caf-naming.md`, `iac/TF/naming.tf`
- Current code (context only): `app/routes/feature-flags.js`,
  `app/middleware/require-flag.js`, `app/client/src/contexts/FeatureFlagContext.tsx`
- GitHub Project: **WT Feature - Feature Control & Entitlements** (org projects)
