# Application observability (#454 / AUDIT-012)

## Status

**Closed with evidence** — App Insights SDK and deployment annotations are in-repo.

## Application SDK

| Item | Location |
|------|----------|
| Package | `app/package.json` → `applicationinsights` |
| Init (before routes) | `app/config/appInsights.js` via `app/server.js` |
| Auto-collect | requests, dependencies, exceptions, performance, console |
| Distributed tracing | `DistributedTracingModes.AI` |
| Cloud role | `APPINSIGHTS_CLOUD_ROLE_NAME` / ACA / App Service name |
| Config | `APPLICATIONINSIGHTS_CONNECTION_STRING` or `APPINSIGHTS_INSTRUMENTATIONKEY` |
| Health surface | `/health` + `/api/environment` report AI configured |

## Deployment annotations / correlation (#438)

| Item | Location |
|------|----------|
| Composite action | `.github/actions/deploy-observability` |
| Event emitter | `scripts/ci/emit-deploy-event.sh` |
| AI customEvent | Best-effort POST to ingestion endpoint when connection string present |
| Wired into | `21a-deploy-appservice-zip`, `32-release-aca-container` (start / pre-health / post-health / end / error) |
| Correlation ID | `run_id-attempt-sha` |

## Post-deploy functional gate

See [POST_DEPLOY_VALIDATION.md](./POST_DEPLOY_VALIDATION.md) (#453).

## Operator checklist

1. Ensure `APPLICATIONINSIGHTS_CONNECTION_STRING` is set on ACA / App Service (Terraform App Insights module).
2. Ensure GitHub Environment secret `APPINSIGHTS_CONNECTION_STRING` is available to deploy workflows for annotation events.
3. In Azure Portal → Application Insights → Search `customEvents` / `deployment.observe` by `correlationId`.
4. Optional: create metric alert on failed requests / availability — out of band.

## Residual (not blocking)

- Frontend browser SDK snippet (optional product enhancement)
- Formal Azure Monitor workbook-as-code
