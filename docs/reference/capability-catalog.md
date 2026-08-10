# Capability catalog (#584 / ADR-005)

**ADR:** [ADR-005](../adr/ADR-005-feature-control-entitlements-meters.md)  
**Issue:** #584  
**Code:** `app/config/capability-catalog.js`

## Purpose

Capabilities are the **stable product vocabulary** for what exists. Release
feature flags remain kill-switches / rollout knobs. Package entitlements (#585)
will grant capabilities; until then packages are treated as **all granted** for
non-commercial tenants.

```text
effective(capability) =
    package_grants(capability)   // all-granted until #585
  ∧ release_flag_allows          // legacy flag enabled === true
  ∧ targeting_allows             // always true in phase 1
  ∧ quota_allows                 // always true in phase 1
```

## Naming

- Dot-namespaced IDs: `<domain>.<surface>` (e.g. `assessments.edit`, `ai.assistant`)
- Groups: `group.<name>` — composition labels only, not a second authz engine

## Seed capabilities

| Capability ID | Core | Commercial | Default degrade | Legacy flag |
|---------------|------|------------|-----------------|-------------|
| shell.view-modes | yes | no | hide | view-modes |
| shell.system-config | yes | no | hide | system-config |
| shell.system-setup | yes | no | hide | system-setup |
| assessments.edit | yes | no | hide | assessment-editor |
| assessments.detail | yes | no | hide | assessment-detail |
| authoring.type-editor | no | yes | hide | type-editor |
| authoring.toolkit | no | yes | hide | authoring-toolkit |
| admin.user-management | no | yes | hard-block | user-management |
| admin.activity-log | no | yes | hide | activity-log |
| imports.excel | no | yes | hide | excel-import |
| ai.assistant | no | yes | hard-block | ai-assistant |

## Groups

| Group ID | Capabilities |
|----------|--------------|
| group.core-shell | shell.*, assessments.* |
| group.authoring | authoring.* |
| group.admin | admin.* |
| group.imports | imports.excel |
| group.ai | ai.assistant |

## Dual-read / compatibility

1. Middleware `requireFlag(legacyName)` still gates on the legacy release flag.
2. It also evaluates `evaluateLegacyFlag(name, enabled)` and attaches
   `req.featureFlag.capabilityId` / `capabilityAllowed` / `capabilityReason`.
3. Unknown legacy names that are not in the map deny with `legacy_flag_unmapped`.
4. SPA continues to use legacy flag names via `/api/feature-flags` until a later
   cutover; catalog is available at `GET /api/feature-flags/catalog`.

## API

| Method | Path | Purpose |
|--------|------|---------|
| GET | `/api/feature-flags/catalog` | Capabilities, groups, legacy map |
| GET | `/api/feature-flags/capabilities/:id` | Evaluate one capability (release bit folded in) |

## Cosmos shape (seed path)

No new container required for phase 1. Catalog is **code-seeded**. Optional later
document:

```json
{
  "id": "capability-catalog",
  "type": "capability-catalog",
  "version": 1,
  "capabilities": [],
  "groups": [],
  "legacyFlagMap": {}
}
```

Prefer `for_each` / upsert by id — no unsafe count-based inserts (ADR-005).

## Out of scope here

- Package binding UI, meters, App Configuration (#585+)
