# NextRung Architecture Overview

**Status:** Canonical (implemented behavior)  
**Tracking:** #597  
**Last verified:** source tree on `master` (app + `iac/TF` + workflows)

This document is the entry point for system architecture. Detailed route matrices, API contracts, and edge/platform split live in linked docs — this page does not duplicate them.

**Constraints:** No secrets, subscription/tenant IDs, resource names, connection strings, or live endpoints from env/tfstate.

---

## 1. System context

NextRung is a multi-framework **maturity assessment platform** for enterprise IT practice leads. Users authenticate with Microsoft Entra ID, complete assessment questionnaires, and view scored results. Configuration and assessment content are largely **JSON-driven**.

```mermaid
C4Context
  title System context — NextRung
  Person(user, "Practice lead / eng manager", "Browser SPA")
  Person(admin, "Platform admin", "RBAC + admin APIs")
  System(nr, "NextRung", "React SPA + Express API + Cosmos")
  System_Ext(entra, "Microsoft Entra ID", "OIDC / app roles / groups")
  System_Ext(gh, "GitHub Actions", "CI/CD via OIDC to Azure")
  System_Ext(az, "Azure platform", "ACA/App Service, Cosmos, Storage, AFD, AI")
  Rel(user, nr, "HTTPS")
  Rel(admin, nr, "HTTPS + elevated roles")
  Rel(nr, entra, "Validate JWT / MSAL")
  Rel(gh, az, "OIDC deploy + plan/apply")
  Rel(nr, az, "MI data plane")
```

### Primary containers

| Container | Location | Responsibility |
|-----------|----------|----------------|
| React SPA | `app/client/` | UI, MSAL, role-aware navigation |
| Express API | `app/server.js`, `app/routes/`, `app/middleware/` | AuthN/Z, assessments, admin, UI JSON |
| Cosmos DB | `iac/TF/modules/cosmos_db` | Assessment instances, users, config (MI) |
| Static + API hosts | App Service and/or ACA (see deploy topology) | Runtime |
| Edge (optional) | `iac/edge` + Front Door | Public FE origin; platform stays private-first ([PLATFORM_EDGE_LAYERS](./PLATFORM_EDGE_LAYERS.md)) |

---

## 2. Application container view

```mermaid
flowchart TB
  subgraph Browser
    SPA[React 19 + MUI SPA]
    MSAL[MSAL.js]
  end
  subgraph Runtime["Node host (App Service or ACA)"]
    EXP[Express]
    AUTH[authenticate + enrich-roles + user-registration]
    API["/api/v1/* routes"]
    STATIC[client/dist static]
  end
  subgraph Data
    COSMOS[(Cosmos DB MI)]
    JSON[Local JSON fallbacks]
  end
  subgraph Identity
    ENTRA[Entra app + roles + groups]
  end
  SPA --> MSAL
  MSAL --> ENTRA
  SPA -->|Bearer access token| EXP
  EXP --> AUTH --> API
  EXP --> STATIC
  API --> COSMOS
  API --> JSON
  AUTH --> ENTRA
```

**Working directory:** all Node commands run from `app/` (not repo root).

**Environments (implemented):**

| `NODE_ENV` | Auth | Data notes |
|------------|------|------------|
| `development` | Mock auth + `dev-routes.js` | Local JSON / mocks |
| `production-local` | Real auth config, local host | Hybrid local |
| `production` | JWT + Entra | Cosmos MI preferred |

---

## 3. Authentication and authorization

### Browser → API (production)

```mermaid
sequenceDiagram
  participant U as User
  participant SPA as React SPA
  participant MSAL as MSAL
  participant E as Entra
  participant API as Express /api/v1
  U->>SPA: Open app
  SPA->>API: GET /environment (public)
  SPA->>MSAL: initialize + loginRedirect
  MSAL->>E: OIDC code + PKCE
  E-->>SPA: id_token + account
  SPA->>MSAL: acquireTokenSilent (api://{clientId}/access_as_user)
  MSAL-->>SPA: access_token
  Note over SPA: If id_token roles empty, SPA calls GET /user<br/>with Bearer token (#595)
  SPA->>API: API calls Authorization Bearer
  API->>API: jwt-auth validate
  API->>API: enrich-roles (group map)
  API->>API: user-registration (after req.user) (#596)
  API-->>SPA: JSON
```

### Trust boundaries

| Boundary | Control |
|----------|---------|
| Browser → API | HTTPS; Bearer JWT; no tokens in `localStorage` for production session preference is MSAL cache (see security standards) |
| API → Cosmos | Managed identity; keys disabled in target posture ([ADR-002](../adr/ADR-002-cosmos-managed-identity.md)) |
| CI → Azure | OIDC federated credential; no long-lived client secrets in workflows |
| Public edge → origin | Platform/edge split ([ADR-003](../adr/ADR-003-platform-edge-split.md)); private networking ([ADR-004](../adr/ADR-004-private-link-service-connector.md)) |

### Role model (implemented)

App roles on the Entra application (Terraform `azuread_application` app_role blocks):

| Role value | Typical use |
|------------|-------------|
| `Platform.Admin` | Break-glass / platform |
| `Assessment.Admin` | User/config admin APIs |
| `Assessment.Author` | AI generation / authoring paths |
| `Assessment.Contributor` | Create/edit assessments |
| `Assessment.Reader` | Read-only |

**Hierarchy (API reference):** Platform.Admin > Assessment.Admin > Author > Contributor > Reader.

**Group mapping (IaC):** Terraform-managed admin Entra group → `Assessment.Admin`; user group → `Assessment.Reader` when `create_app_role_assignments` is true (#604).

**Middleware chain (production protected routes):** `authenticate` → `enrichRoles` → `userRegistration` via `app/middleware/secure-chain.js`.

Canonical matrices: [ROUTES_AND_ROLES.md](../ROUTES_AND_ROLES.md), [API_REFERENCE.md](../API_REFERENCE.md).

---

## 4. Product features and assessment architecture

### Assessment types (config-driven)

Schemas and UI definitions live under `app/config/assessment-types/{type}/` with shared assets in `app/config/assessment-common/`. Types include (non-exhaustive): `coecheck`, `ghskills`, `appseskills`, `dataseskills`, `infraeskills`, `semanagerskills`, `azureseskills`, `devproductivity`.

```mermaid
flowchart LR
  UI[React pages] -->|fetch| UIDEF["/api/v1/ui/*"]
  UIDEF --> JSONUI[UI JSON definitions]
  UI -->|CRUD| ASS["/api/v1/assessments*"]
  ASS --> SCORE[Scoring services]
  ASS --> COSMOS[(Cosmos / fallback)]
  SCH["/api/v1/schema"] --> SCHJSON[schema.json]
```

### Major SPA areas

| Area | Path (app) | Notes |
|------|------------|-------|
| Home | `/` | Role-aware CTAs |
| Dashboard | `/dashboard` | History / progress |
| Assessment flow | `/assessment/*` | Create + complete |
| Admin | `/admin/*` | Requires admin roles |
| Help | `/help` | Docs/FAQs |

Dynamic UI: SPA loads page definitions from API with local JSON fallback.

---

## 5. API groups (protection summary)

All versioned APIs under `/api/v1`. Unversioned `/api/*` redirects to v1 (deprecated).

| Group | Auth | Authorization notes |
|-------|------|---------------------|
| `/health`, `/environment`, `/version`, `/flags`, `/telemetry` | Public (as configured) | No bearer required |
| `/user` | Authenticated | Returns roles for SPA RBAC |
| `/assessments*`, `/assessment-types`, `/schema`, `/assessment-instances` | Authenticated | Role checks inside routes / authorize helpers |
| `/ai` | Authenticated | `requireAuthor` (production) |
| `/admin/*`, group mappings, teams, FAQs | Authenticated | `requireAdmin` (most) |
| `/groups` | Authenticated | `requireContributor` |
| `/ui`, `/documentation`, `/cdn` | Mixed | UI often public definitions |

Full endpoint catalog: [API_REFERENCE.md](../API_REFERENCE.md).

---

## 6. Azure deployment topology

```mermaid
flowchart TB
  subgraph CI["GitHub Actions"]
    OIDC[OIDC login]
    W_CI[01-ci lint/test/build]
    W_TF[10/11 terraform plan/apply]
    W_DEP[20/21/30/32 package deploy]
  end
  subgraph Platform["iac/TF platform root"]
    RG[Resource group]
    MI[User-assigned MI]
    APP[Entra app + SP + groups]
    COS[(Cosmos)]
    ST[(Storage)]
    HOST[App Service and/or ACA]
    AI[App Insights]
  end
  subgraph Edge["iac/edge optional"]
    AFD[Front Door / WAF]
  end
  OIDC --> Platform
  W_TF --> Platform
  W_DEP --> HOST
  AFD -->|static origin| ST
  AFD -->|optional /api| HOST
  HOST --> COS
  HOST --> MI
  APP --> HOST
```

**Implemented delivery facts:**

- Infrastructure: Terraform modules under `iac/TF/modules/*` (resource_group, security, cosmos_db, app_service*, app_insights, azure_search, apim, etc.).
- Identity: app registration, roles, Entra groups, MI in `modules/security`.
- CI required checks (solo-dev): ESLint, Dependency & Security, Secret Scan, React Build; merge queue on `master` (see [MERGE_QUEUE.md](../operations/MERGE_QUEUE.md)).
- Workflow map: [deployment/WORKFLOW_MAP.md](../deployment/WORKFLOW_MAP.md).
- Sample/seed data for RBAC should use workflow + MI/SPN paths (IaC-aligned jobs), not ad-hoc CLI against production.

### Known gaps (explicit)

| Gap | Notes |
|-----|-------|
| Dual host models | App Service **and** ACA paths exist; active lane is environment-specific — confirm outputs before assuming one. |
| Edge optional | Front Door may be absent in some envs; SPA may hit host or storage origin. |
| Local JSON fallback | Dev and degraded modes read files under `config/` — not a prod HA strategy. |
| `#600` legacy Entra groups | Ops-gated cleanup of non-TF groups. |
| `#358` / `#236` | Runner deploy and release gates may remain open (ops). |

---

## 7. Related documents

| Topic | Doc |
|-------|-----|
| Platform vs edge | [PLATFORM_EDGE_LAYERS.md](./PLATFORM_EDGE_LAYERS.md), [ADR-003](../adr/ADR-003-platform-edge-split.md) |
| Cosmos MI | [ADR-002](../adr/ADR-002-cosmos-managed-identity.md) |
| Private Link | [ADR-004](../adr/ADR-004-private-link-service-connector.md) |
| Routes / RBAC | [ROUTES_AND_ROLES.md](../ROUTES_AND_ROLES.md) |
| API catalog | [API_REFERENCE.md](../API_REFERENCE.md) |
| OIDC | [guardrails/oidc-federation.md](../guardrails/oidc-federation.md) |
| Solo-dev merge | [SOLO_DEV_PROFILE.md](../SOLO_DEV_PROFILE.md) |
| Terraform | [../../iac/TF/README.md](../../iac/TF/README.md) |
| Docs index | [../README.md](../README.md) |

---

## 8. Maintenance

When changing auth middleware order, host model (ACA vs App Service), or public API groups:

1. Update this overview diagrams/tables.
2. Update ROUTES_AND_ROLES / API_REFERENCE if contracts change.
3. Prefer ADRs for durable decisions.
