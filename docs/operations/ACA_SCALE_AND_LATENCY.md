# ACA scale and edge latency (#607)

## Purpose

Keep Front Door → Azure Container Apps (ACA) **warm-path** latency inside the
API budget (`p95 ≤ 500 ms`, `p99 ≤ 1000 ms` for `/health`) without one-off CLI
scale changes.

**Primary runtime is ACA** (App Service remains for brownfield/compat). Edge is
Azure Front Door → ACA origin.

## Cold start vs warm path

| Path | Condition | Typical FD `/health` | Meets p95 ≤ 500 ms? |
|------|-----------|----------------------|---------------------|
| **Cold** | `min_replicas = 0` and no active replica | Multi-second TTFB (often 1.5–3 s+) | No |
| **Warm** | At least one replica ready | Sub-second when app + Cosmos are healthy | Target yes |

Production quality audit samples (see `docs/PERFORMANCE_BASELINES.md`) measured
FD `/health` p50 ~1617 ms / p95 ~2434 ms while scale-to-zero / cold origin was
in play — **platform latency**, not SPA LCP alone.

## IaC contract (no operator CLI)

| Setting | Variable | Default | Applied by |
|---------|----------|---------|------------|
| Min replicas | `aca_min_replicas` | `1` | `azurerm_container_app` template (create) + `azapi_update_resource.aca_scale` (ongoing) |
| Max replicas | `aca_max_replicas` | `10` | same |

Platform Terraform **ignores** `template` (and ingress/secrets) on the ACA app so
image tags and Service Connector env stay **release-owned**. Scale is patched
separately with AzAPI so PE/SC applies do not deploy Docker revisions, and
release deploys do not silently reset min replicas to zero.

```hcl
# terraform.tfvars (example — never commit secrets)
aca_min_replicas = 1
aca_max_replicas = 10
```

Apply via the normal infra plan/apply workflows (OIDC), not `az containerapp update`.

### Cost note

`min_replicas = 1` keeps one always-on replica (CPU/memory as `aca_cpu` /
`aca_memory`). Use `0` only for non-SLA sandboxes and document a budget
exemption on #607 / baselines.

## Measure (ops)

### 1. Warm-path k6 (recommended)

From a network that can reach the **public Front Door host** (no secrets):

```powershell
# BASE_URL = Front Door origin HTTPS root (no trailing path)
$env:BASE_URL = "https://<your-front-door-host>"
k6 run tests/load/fd-health-warm.js
```

Script behavior:

1. **Cold probe** (single request) — records TTFB if the origin was scaled to zero.
2. **Warm-up** — short fixed VUs to ensure a replica is up.
3. **Steady** — thresholds `p(95)<500`, `p(99)<1000` on the steady window only.

Do **not** put subscription IDs, resource names, or connection strings in the
script or CI logs.

### 2. Local / direct ACA (debug only)

```powershell
$env:BASE_URL = "http://localhost:3001"   # or ACA FQDN if publicly reachable
k6 run tests/load/health-check.js
```

Direct ACA bypasses Front Door POP latency; use FD URL for budget sign-off.

### 3. After infra apply

1. Confirm plan includes `azapi_update_resource.aca_scale` with expected min/max.
2. Apply via governed workflow.
3. Re-run `fd-health-warm.js` against FD.
4. Update `docs/PERFORMANCE_BASELINES.md` with warm p50/p95 (and cold probe if collected).

## Acceptance mapping (#607)

| Criterion | How verified |
|-----------|----------------|
| Warm-path p95 ≤ 500 ms for `/health` | k6 `fd-health-warm.js` steady thresholds |
| Distinguish cold vs steady-state | Script cold probe + this doc |
| Document ACA scale settings | Variables + this runbook + tfvars.example |
| Optional k6 against FD | `tests/load/fd-health-warm.js` |

Authenticated API p95 is optional follow-up (needs test identity); `/health` is
the unauthenticated edge SLI.

## Rollback

Set `aca_min_replicas = 0` (or prior value) in tfvars and re-apply platform TF.
Expect cold-start regressions on FD until traffic warms a replica.

## Related

- Issue #607 — FD/API p95 budget
- Issue #606 — SPA LCP shell (client); does not fix origin TTFB
- `docs/PERFORMANCE_BASELINES.md` — measured baselines
- `tests/load/README.md` — k6 suite
- ADR edge / ACA deploy workflows — image tags remain SHA-only
