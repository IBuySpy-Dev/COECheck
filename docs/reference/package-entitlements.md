# Package entitlements (#585 / ADR-005)

**ADR:** [ADR-005](../adr/ADR-005-feature-control-entitlements-meters.md)  
**Depends on:** [capability-catalog](./capability-catalog.md) (#584)  
**Code:** `app/config/package-catalog.js`, `app/services/entitlements-service.js`, `app/routes/entitlements.js`

## Model

```text
effective(capability) =
    package_grants(capability)
  ∧ release_flag_allows(capability)
  ∧ targeting_allows          // always true in phase 1
  ∧ quota_allows(meter, usage) // #586 usage-meters
```

Entra RBAC (`admin` / `contributor` / `reader`) is **identity**, not SKU.

## Packages

| Package | Capabilities | Notes |
|---------|--------------|-------|
| `basic` | Core shell only | AI hard limit 0 |
| `premium` | Core + authoring + imports + activity-log | No AI |
| `enterprise` | All catalog capabilities | Default for dev / unbound tenants |

Limit profiles (`meter.assessments.month`, `meter.ai.calls.day`, `meter.seats`) are enforced by [usage-meters](./usage-meters.md) (#586).

## Tenant binding

| Mode | Storage |
|------|---------|
| Development | `app/config/dev-fallback/coecheck/data/tenant-entitlement.json` |
| Production | Cosmos `SystemConfig` id `tenant-entitlement:<tenantId>` |

Precedence: binding document → `TENANT_PACKAGE` env → `enterprise` default.

## API (`/api/v1/entitlements`)

| Method | Path | Purpose |
|--------|------|---------|
| GET | `/packages` | Package definitions |
| GET | `/me` | Effective entitlements for caller |
| GET | `/usage` | Meter usage snapshot (#586) |
| GET | `/binding` | Current tenant binding |
| PUT | `/admin/binding` | `{ tenantId?, packageId }` |

SPA must not invent SKU logic — consume `/me`.

## Middleware

`requireFlag(legacyName)` loads tenant package and denies with `package_denied` when the mapped capability is outside the package, even if the release flag is on.

## Out of scope

Billing adapter (#588), App Configuration (#587).
