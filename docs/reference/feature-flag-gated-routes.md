# Gated routes and feature-flag defaults (#583)

**ADR:** ADR-005 feature control / entitlements  
**Issue:** #583 P0 fail-closed defaults and degrade modes

## Policy

| Case | Behavior |
|------|----------|
| Flag missing | **Deny** (API 404 / SPA not rendered) |
| Flag `enabled: false` | **Deny** |
| Flag store / Cosmos error | **Deny all gated** surfaces (fail closed) |
| Unknown SPA flag id | **`isEnabled` → false** |
| Core login / health | Not behind commercial flags — stay up |

## Degrade modes

| Mode | Meaning |
|------|---------|
| `hide` | Do not render (default SPA fallback null) |
| `disable` | Render inert (`aria-disabled`, no pointer events) |
| `readonly` | Reserved — treat like hide until UI hooks land |
| `fallback` | Show `fallback` slot only |
| `hard-block` | Deny with hard-block reason on API |

## Catalog source

`app/config/feature-flag-catalog.js` (release flags)  
`app/config/capability-catalog.js` (capabilities + groups + legacy map — #584)  
See [capability-catalog.md](./capability-catalog.md).

| ID | Default enabled | Core | Default degrade |
|----|-----------------|------|-----------------|
| view-modes | true | yes | hide |
| system-config | true | yes | hide |
| system-setup | true | yes | hide |
| assessment-editor | true | yes | hide |
| assessment-detail | true | yes | hide |
| type-editor | false | no | hide |
| authoring-toolkit | false | no | hide |
| user-management | false | no | hard-block |
| activity-log | false | no | hide |
| excel-import | false | no | hide |
| ai-assistant | false | no | hard-block |

Dev file `app/config/dev-fallback/coecheck/data/feature-flags.json` may enable commercial flags for local work; production store errors never re-open them via fail-open defaults.

## Middleware

`app/middleware/require-flag.js` — factory `requireFlag(name)`:

- Attaches `req.featureFlag` on evaluation
- Responds `404` + `FEATURE_FLAG_DENIED` when denied
- **Never** calls `next()` on store or evaluation errors

## SPA

- `FeatureFlagContext.isEnabled` — fail closed
- `FeatureFlag` component — hide / disable degrade hooks
- Fetch failure → empty flags → all gated IDs disabled

## Tests

- `tests/unit/config/feature-flag-catalog.test.js`
- `tests/unit/middleware/require-flag.test.js`
- `app/client/tests/unit/hooks/useFeatureFlags.test.tsx`
