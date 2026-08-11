# Changelog

All notable changes to the **NextRung** product (this repository’s application and platform) are documented here.

Format based on [Keep a Changelog](https://keepachangelog.com/en/1.1.0/).
Product versioning follows [SemVer](https://semver.org/).

> **Note:** Git tags `v1.0.0`–`v4.x` in this repo may refer to imported BaseCoat framework releases, not NextRung app versions. NextRung product releases use the `nextrung-v*` tag prefix.

## [1.0.0] - 2026-08-11

### Tag

- `nextrung-v1.0.0` on `master` (issue #236)

### Added

- Multi-framework maturity assessment platform (React 19 / MUI + Express)
- Eight assessment types with JSON-driven schemas and UI definitions
- Azure AD (MSAL) auth in production; mock auth in development
- Azure Cosmos DB via managed identity; local JSON fallbacks
- Terraform IaC (resource group, security, Cosmos, App Service, ACA, App Insights, Search, APIM)
- GitHub Actions CI/CD with OIDC federated credentials (no stored Azure client secrets)
- ACA primary runtime with Front Door edge path; App Service brownfield zip path
- Cosmos seed via ACA Job + managed identity (workflow-driven)
- Performance baselines and LCP/FCP warm-path hardening (#605–#607)
- Production quality audit gate (#235)

### Security

- RBAC: admin / contributor / reader
- OIDC deploy identity and environment-scoped secrets
- Fail-closed artifact provenance on zip deploy
- Container image SHA tags only (no `:latest`)

### Fixed

- CI workflow YAML syntax on App Service zip deploy (#652)
- ACR OIDC login after client-id drift (#652)

### Prerequisites closed

- #229 Infrastructure deployed
- #230 Application deployed
- #231 AI Foundry module deployed
- #226 CI green
- #235 Production quality audit

### Verification

- ACA `/health` returned HTTP 200 at release cut
- Unit test suite green on `master` CI
- Container build (ACR) workflow green after OIDC repair

[1.0.0]: https://github.com/IBuySpy-Dev/COECheck/releases/tag/nextrung-v1.0.0
