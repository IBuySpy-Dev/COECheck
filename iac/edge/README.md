# Edge stack (Front Door / DNS / Entra SPA)

**Layer:** Skin + edge Services (see `docs/architecture/PLATFORM_EDGE_LAYERS.md`, ADR-003)  
**Tracking:** #543  

This root is **separate** from `iac/TF` (platform). It must not recreate Cosmos, ACA, identity, or storage accounts. It **references platform remote state** and publishes the only intended public HTTPS surface for the static frontend (and optional API routes).

## Layout

| File | Purpose |
|------|---------|
| `provider.tf` | azurerm + azuread + remote backend (distinct state key) |
| `variables.tf` | SKU, domains, WAF, API route, Entra SPA flags |
| `main.tf` | Remote state + AFD profile/endpoint/origin/route/WAF/custom domain/API |
| `entra.tf` | `azuread_application_redirect_uris` (SPA) for public FE URL |
| `outputs.tf` | `static_site_url`, AFD hosts, DNS validation, SPA URIs, app client id |
| `backend.hcl.example` | State key `nextrung-edge.tfstate` (example only) |
| `scripts/set-github-secrets-from-edge.ps1` | Push edge outputs → GH secrets/vars |

## Apply order

```text
1. iac/TF     terraform apply   # platform (exports storage + app_application_id)
2. iac/edge   terraform apply   # edge (AFD + Entra SPA redirects)
3. scripts/set-github-secrets-from-edge.ps1
```

## Waves

| Wave | Flag / resource |
|------|-----------------|
| W1 | `enable_front_door=true` — AFD profile/endpoint + default route |
| W2 | Workflows `14-edge-plan` / `15-edge-apply` |
| W3 | `custom_domain_host` — managed cert + `dns_validation_records` |
| W4 | `private_origin=true` + `Premium_AzureFrontDoor` — PE to storage (Model B) |
| W5 | `enable_api_route=true` — `/api/*` → stable ACA hostname |
| SPA backend | `spa_origin_backend=aca` (default) or `storage` (Model B) |
| Entra | `manage_entra_spa_redirects=true` (default) — SPA URIs on app registration |

### SPA origin backend (`spa_origin_backend`)

| Value | Default `/*` origin | When to use |
|-------|---------------------|-------------|
| `aca` | `og-api-aca` (stable ACA FQDN) | **Default** while storage `$web` is private/empty or workflow 22 cannot upload |
| `storage` | `og-static-web` (platform storage web host) | Model B after `$web` is populated and origin is reachable (PE or allowlist) |

`spa_origin_backend=aca` requires `enable_api_route=true` (both default **true** so edge apply does not plan-destroy the ACA origin group). Uses platform `aca_app_hostname` / `aca_app_url` (never a revision-scoped host).

After outage recovery (#562/#564), leave `spa_origin_backend=aca` until static release path is fixed. Manual emergency routes (`route-spa-aca`, `route-health`, `route-index`, endpoint `*-ep2`) should be removed once TF owns `route-static-default`.

## Platform remote state contract

Required platform outputs:

- `managed_storage_account_name`, `managed_storage_url`, `managed_storage_account_id`
- `resource_group_name`, `location`
- `app_application_id`, `app_client_id`
- `aca_app_hostname` / `aca_app_url` (when W5)

## Entra: internal (platform) vs public SPA (edge)

Chicken-egg is intentional and ordered — do not collapse into one root.

| Layer | Owns | Does **not** own |
|-------|------|------------------|
| **Platform** `iac/TF` | App registration, roles, scopes, **Application ID URI** `api://{clientId}`, own-API + Graph api_access, pre-auth, admin consent; **Application Insights** + App Service/ACA env wiring | SPA redirect URIs / AFD host |
| **Edge** `iac/edge` | **SPA redirect URIs** (localhost + AFD/custom domain + **public ACA** + **public App Service**) via `azuread_application_redirect_uris` | Identifier URI, api_access, consent |

```text
1. Platform apply  → internal identifiers (app may exist with empty SPA)
2. Edge apply      → public SPA redirects once AFD host is known
3. If platform apply touches Entra again → re-run edge apply (SPA must stay edge-owned)
```

Platform `azuread_application` ignores `single_page_application` so it cannot wipe edge SPA URIs (#569).  
Edge requires platform remote state `app_application_id`.
## Security

- No shared keys. OIDC/RBAC only.
- No durable public IP allowlists on origin storage (use W4 PE).
- Secrets only via GitHub Secrets; sync scripts push TF outputs.

## CI

- Plan: `.github/workflows/14-edge-plan.yml` (paths: `iac/edge/**`)
- Apply: `.github/workflows/15-edge-apply.yml` (workflow_dispatch + environment)
- Edge state key secret: `TF_EDGE_STATE_KEY` (default `nextrung-edge.tfstate`)
- Platform state key for remote_state data: `TF_STATE_KEY` + same storage account
