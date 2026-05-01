# The Journey of NextRung

> From a single Azure maturity assessment to a multi-framework platform for engineering excellence.
> **493 commits** · **28 roadmap issues** · **3 name changes** · **1 mission**

---

## Chapter 1: Origins (2016–2018)

NextRung began life as **COECheck** under the `GSIAzureCOE` GitHub organization — a Cloud Center of Excellence maturity assessment tool built for Microsoft's Global SI Azure team. The original goal was simple: help partner organizations evaluate their readiness to adopt Azure cloud practices across organizational, technical, and business development dimensions.

Built as a Node.js/Express app with an AngularJS 1.8.3 frontend and Azure DocumentDB (later Cosmos DB) for persistence, it served a single assessment type with a straightforward question-and-score model. Evaluators answered structured questions, received a maturity score, and got curated recommendations for improvement. Deployment was ARM templates with a "Deploy to Azure" button.

Early commits tell the story of a practical internal tool: environment variable refactoring, DocumentDB-to-promises conversion, partner/group terminology adjustments, JSLint cleanup, and PhantomJS removal. The app was functional but narrowly scoped.

---

## Chapter 2: Dormancy and Revival (2018–2024)

The repository sat quiet for years under `ivegamsft/COECheck`. Then in 2024, a comprehensive modernization effort began — an ambitious single developer revival that would touch every layer of the stack.

The first wave was stabilization: fixing grid layouts, backend APIs, date formatting, JavaScript errors, and adding E2E tests with Playwright. This was followed by the introduction of a **Dynamic UI system** — JSON-driven content definitions that decoupled page rendering from code changes.

Multiple assessment types were added in rapid succession: GitHub Skills, Developer Productivity (DORA/SPACE/DevEx), Solutions Engineer specializations (Apps, Data, Infrastructure, Azure), SE Manager capabilities, and FY26 Azure SE Skills. The platform went from one assessment type to eight, each following versioned JSON schemas with configurable scoring rubrics supporting both levels-based progression (100→400) and options-based multiple-choice formats.

---

## Chapter 3: Infrastructure as Code (2024)

Early deployments relied on ARM templates and manual Azure portal configuration — fragile, undocumented, and impossible to reproduce consistently. The team moved decisively to Terraform, building 8 modules covering resource groups, security, Cosmos DB, App Service, App Service Plan, App Insights, Azure Search, and API Management.

A bootstrap flow was created to automate the entire zero-to-deployed journey: RBAC grants via PowerShell scripts, remote state storage in Azure Blob, GitHub secrets population from Terraform outputs, and environment file generation. OIDC federated credentials replaced stored service principal secrets, so no Azure passwords live in GitHub.

The CI/CD pipeline grew to include workflows for CI testing, Terraform plan/apply, ZIP build/deploy, container build/release, static site publishing, load testing, and chaos engineering — all using OIDC authentication.

---

## Chapter 4: Security Hardening (2024–2025)

Security evolved from basic Azure AD authentication to a comprehensive zero-trust posture:

- **Identity**: Azure AD (Entra ID) with MSAL, three initial RBAC roles (Admin, Contributor, Reader) enforced at both API and UI layers
- **Data**: Cosmos DB access shifted from connection strings to managed identity with keys disabled entirely
- **Dependencies**: 60+ CVEs addressed across frontend libraries (jQuery, Bootstrap, Lodash, AngularJS), achieving zero known vulnerabilities
- **Transport**: Hardened Content Security Policy headers, integrity hashes on CDN resources
- **Secrets**: Complete removal of hardcoded Azure identifiers, IPs, and tokens from codebase; secret rotation automation through Terraform outputs
- **API**: Rate limiting, path traversal protection, parameterized queries

A dedicated security sprint removed every hardcoded Azure identifier from the codebase and replaced them with environment variables and shared configuration.

---

## Chapter 5: React Migration (2024–2025)

The frontend was migrated from AngularJS 1.8.3 + Bootstrap 5 to React 18 + Vite + Material UI using a strangler fig pattern. The Express server served both apps side-by-side during the transition — React from `client/dist/` and AngularJS from `public/`.

The migration was methodical: page by page, each view was rebuilt in React with TypeScript, MUI components, and MSAL-React authentication. The AngularJS test suites were expanded during the transition to prevent regressions, then systematically replaced with Vitest unit tests and Playwright E2E tests.

By early 2025, the migration was complete. Legacy AngularJS assets were removed from production paths (retained only in Docker build compatibility layers). Route-level code splitting was added for performance.

---

## Chapter 6: The Name Changes (2025)

The repository went through two identity evolutions:

**COECheck → Milepost** (early 2025): The first rename acknowledged that the platform had grown beyond COE assessments. "Milepost" evoked measuring progress along a journey.

**Milepost → NextRung** (mid 2025): The second rename settled on a stronger metaphor — climbing to the next level of maturity, one rung at a time. This name stuck. It was applied across the codebase, infrastructure (Terraform resources renamed), documentation, CI/CD pipelines, branding assets, and design tokens.

---

## Chapter 7: Design System & Accessibility (2025)

With the React migration came a unified design language:

- Material Design 3 tokens expressed through a centralized theme file
- Layout dimensions codified: 200px sidebar, 64px bottom nav, 60px navbar
- Responsive breakpoints at 992px (permanent desktop Drawer vs. temporary mobile nav)
- Dark mode palette, responsive typography, tabular-nums for data alignment
- Status colors and score-level gradients centralized as design tokens

A comprehensive accessibility audit delivered WCAG AA compliance: ARIA labels, focus management, keyboard navigation, touch targets (44×44px minimum), and screen reader support across all components.

The [Impeccable](https://impeccable.style) frontend-design skill system was integrated to maintain design quality through 20 AI-invocable design commands covering diagnostics, quality, intensity, adaptation, and enhancement.

---

## Chapter 8: Platform Maturity (2025–2026)

The roadmap was executed methodically across 6 phases:

**M1 Foundation** (7/7 ✅): Rename, bug fixes, RBAC enforcement, print preview, rubric URLs, legacy cleanup.

**M2 Infrastructure** (5/6 🔶): Terraform bootstrap, CI/CD audit, OIDC setup, Bicep removal, dev container modernization. AI Foundry endpoint deferred.

**M3 Core Platform** (4/4 ✅): API versioning with `/api/v1/` prefix and deprecation warnings, seed data consolidation, user management with auto-registration and activity logging, system configuration admin UI.

**M4 Admin Tools** (5/5 ✅): Assessment type authoring with visual editor, CRUD with import/export, version history and rollback, assessment authoring toolkit, and Group Coordinator with invitations, metrics, and O365 integration.

**M5 Advanced & AI** (3/4 🔶): Assessment viewing options (tiles, list, paged), admin-managed FAQs in Cosmos DB, Help Center UI. AI-powered assessment creation wired to Azure OpenAI but awaiting full production deployment.

**M6 Polish & Scale** (0/2 ⬜): Load testing and static publishing — both deferred pending Azure resource provisioning.

By March 2026: **24/28 issues complete (86%)**, **819+ unit tests** all passing, and a comprehensive test architecture with coverage reporting.

---

## Chapter 9: AI Integration (2026)

The AI chapter began with Terraform infrastructure — a standalone AI Foundry module at `iac/TF-ai/` with GPT-4o deployment and automated bootstrap-to-workflow pipeline.

An AI assessment creator was scaffolded with both mock and real generation services. The real Azure OpenAI endpoint was wired in, enabling generation of complete assessment schemas (sections, questions, rubrics, scoring) from natural language prompts. A supplier performance assessment type was added as the first AI-augmented assessment, including a 27-question rubric and performance history with trend tracking.

---

## Chapter 10: Governance & Quality (2026)

The most recent chapter focused on operational maturity:

- **Basecoat integration**: Shared Copilot customizations, guardrails, and ADR templates adopted from a governance framework
- **Security remediation sprint**: Critical protobufjs vulnerability, path traversal protection, rate limiting, high-severity dependency upgrades
- **CI modernization**: GitHub Actions upgraded to latest major versions, IP-allowlisted state storage firewalls
- **Telemetry foundation**: Application Insights initialization, crash handlers, response timing, structured Winston logging across all routes
- **Frontend telemetry**: Error boundary with telemetry pipeline, frontend-to-backend error correlation
- **Observability**: Structured JSON logging with correlation IDs, per-request tracing

---

## The Numbers

| Metric | Value |
|--------|-------|
| Total commits | 493 |
| Assessment types | 9 (8 original + supplier) |
| Terraform modules | 8 + AI Foundry standalone |
| Unit tests | 819+ |
| CI/CD workflows | 7+ |
| Roadmap issues | 28 (24 complete) |
| Security vulnerabilities | 0 critical/high |
| Frontend framework migrations | 1 (AngularJS → React) |
| Name changes | 2 (COECheck → Milepost → NextRung) |
| Lines of infrastructure code | 2000+ (Terraform) |

---

## Timeline

```
2016  ─── COECheck created under GSIAzureCOE
2017  ─── DocumentDB, environment config, ARM templates
2018  ─── Dormancy begins
...
2024  ─── Revival: modernization, Dynamic UI, multi-assessment, Terraform, security
2025  ─── React migration, Milepost rename, NextRung rename, design system, accessibility
2026  ─── AI integration, governance, telemetry, 86% roadmap completion
```

---

## What's Next

The remaining 4 roadmap items all require Azure resource provisioning:

1. **#77** — Deploy Azure AI Foundry endpoint with model deployments
2. **#75** — AI-powered assessment creation from natural language prompts (endpoint ready, needs production deployment)
3. **#74** — Multi-profile automated load testing at scale
4. **#69** — Static site publishing for cost optimization

Beyond the roadmap, the platform is positioned for:
- Multi-tenant deployment model
- Assessment marketplace (share/discover frameworks)
- Team analytics and organizational benchmarking
- Integration with engineering systems (GitHub, Azure DevOps, Jira)

---

*Last updated: May 2026*
