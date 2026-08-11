# Usage meters (#586 / ADR-005 P3)

**ADR:** [ADR-005](../adr/ADR-005-feature-control-entitlements-meters.md)  
**Depends on:** [package-entitlements](./package-entitlements.md) (#585)  
**Code:** `app/services/usage-meter-service.js`, `app/middleware/require-meter.js`

## Model

```text
effective(capability) =
    package_grants ∧ release_flag ∧ targeting ∧ quota_allows(meter, usage)
```

| Meter ID | Window | Instrumented actions |
|----------|--------|----------------------|
| `meter.assessments.month` | UTC month | `POST /api/v1/assessments` create |
| `meter.ai.calls.day` | UTC day | `POST /api/v1/ai/generate*` |
| `meter.seats` | none (point-in-time) | Reserved (not auto-incremented yet) |

Soft exceed → allow + warn log. Hard exceed → **429** `QUOTA_HARD_EXCEEDED` (fail closed).  
`hard: 0` means no allowance (e.g. Basic AI).

## Storage

| Mode | Store |
|------|--------|
| Development | `app/config/dev-fallback/coecheck/data/usage-events.json` (cap 5000 events) |
| Production | Cosmos container `UsageEvents` (append docs; partition by id) |

### Retention

- **Operational target:** 90 days of raw usage events (enable Cosmos TTL when container is managed in IaC).
- Aggregates for billing export are out of scope (#588).
- Do not put passwords, tokens, or free-text prompts in `metadata`.

## API

| Method | Path | Purpose |
|--------|------|---------|
| GET | `/api/v1/entitlements/usage` | Tenant meter snapshot (auth in prod) |

## Middleware

- `requireMeter(meterId)` — check only (record after success).
- `consumeMeterMiddleware(meterId)` — check + increment on entry.

## Out of scope

Billing adapter (#588), App Configuration (#587), seat occupancy sync.
