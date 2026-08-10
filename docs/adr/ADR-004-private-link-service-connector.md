# ADR-004: Platform Private Link + Service Connector

## Status

Accepted

## Context

Platform storage already had `public_network_access_enabled = false` and RBAC-only
data plane, but no VNet, Private Endpoints, or ACA VNet integration. Cosmos remained
publicly reachable. Edge W4 (AFD Premium private origin) needs a storage `web` PE
contract from platform. Hand-wired env vars on ACA duplicated what Service Connector
should inject under BaseCoat MI/RBAC rules.

## Decision

1. **Platform owns PE + DNS + ACA infra subnet** (`iac/TF/modules/network`) when
   `enable_private_networking = true` (default).
2. **Private Endpoints:** Cosmos (`Sql`), Storage (`blob` + `web`), ACR only if SKU
   is Premium.
3. **ACA environment** sets `infrastructure_subnet_id` so PE DNS works from the app.
4. **Service Connector** (`Microsoft.ServiceLinker/linkers`) attaches ACA → Cosmos and
   ACA → Storage with **user-assigned MI**. SC does **not** create PE
   (`publicNetworkSolution.action = optOut`) to avoid double PE with the network module.
5. **No durable public FW IP allowlists** for data plane. Session-only state storage
   FW remains a separate CI concern.
6. **Edge** continues to read platform remote state; private origin enablement stays
   an edge apply after platform PE outputs exist (ADR-003).

## Consequences

### Positive

- Aligns with BaseCoat RBAC-only + Private Link.
- Clear split: PE = network path; SC = auth/env.
- Edge can consume `pe_storage_web_id` / storage account id for Premium PL origin.

### Negative / risks

| Risk | Mitigation |
|------|------------|
| ACA env replace when first attaching subnet | Feature flags; plan before apply; communicate downtime |
| Cosmos PNA false blocks non-VNet clients | Only ACA (and PE-aware runners) should call data plane |
| ACR Standard cannot PE | Keep public ACR pull via MI until Premium upgrade |
| SC env name vs app custom names | Keep existing COSMOS_* env on ACA; SC adds standard names |

## Related

- Issue #552
- ADR-003 platform/edge split
- Parent #531
