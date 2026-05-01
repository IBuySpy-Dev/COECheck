# NextRung Platform Goals

> The mission, vision, and strategic goals that drive the platform.

---

## Mission

**Help individuals and teams measure where they are on their professional and organizational journey, then chart a clear path forward.**

NextRung exists to replace ad-hoc maturity assessments with a structured, repeatable, data-driven platform that any engineering organization can use to evaluate readiness, track growth, and prioritize skill development.

---

## Vision

A self-service assessment platform where:

1. **Any organization** can create, deploy, and manage custom assessment frameworks — no code required.
2. **Any individual** can take structured assessments, receive actionable recommendations, and track progress over time.
3. **Any manager** can coordinate group assessments, view aggregate team metrics, and make data-driven investment decisions.
4. **AI augments authoring** — generating complete assessment schemas from natural language prompts, lowering the barrier to entry.

---

## Strategic Goals

### G1: Multi-Framework Assessment Engine

Provide a single platform that hosts diverse assessment types — from cloud maturity to developer productivity to role-specific skills — all powered by a unified schema-driven engine.

**Key results:**
- 8+ assessment types shipped (COE, GitHub Skills, Developer Productivity, Apps/Data/Infra/Azure SE, SE Manager)
- Versioned JSON schemas with configurable scoring (levels-based and options-based)
- Dynamic UI system renders assessment pages from JSON definitions without code changes

### G2: Enterprise-Grade Security & Identity

Operate with zero-trust security posture suitable for enterprise adoption.

**Key results:**
- Azure AD (Entra ID) authentication with MSAL
- RBAC enforcement at both API and UI layers (Admin, Contributor, Reader, Platform.Admin, Assessment.Author)
- Cosmos DB access via managed identity (keys disabled)
- OIDC federated credentials for CI/CD (no stored secrets)
- Content Security Policy, rate limiting, path traversal protection

### G3: Infrastructure as Code — Fully Reproducible

Every Azure resource provisioned through Terraform with automated bootstrap, secrets population, and environment generation.

**Key results:**
- 8 Terraform modules (resource group, security, cosmos, app service, app service plan, app insights, search, APIM)
- Standalone AI Foundry module at `iac/TF-ai/`
- Remote state in Azure Blob Storage
- One-command bootstrap from zero to deployed
- GitHub Actions CI/CD with OIDC — no manual Azure portal changes

### G4: Modern Frontend Experience

Deliver a polished, accessible, responsive UI that feels like a best-in-class internal tool.

**Key results:**
- React 19 + MUI v6 with Material Design 3 tokens
- Full migration from AngularJS 1.8.3 (strangler fig pattern, now complete)
- Dark mode, responsive typography, WCAG AA accessibility
- Information-dense dashboards, generous whitespace for authoring
- Keyboard navigation, screen reader support, touch targets

### G5: Assessment Lifecycle Management

Enable admins to create, version, publish, and retire assessment types through a visual authoring toolkit.

**Key results:**
- Assessment type CRUD with visual editor
- Import/export for portability
- Version history with rollback
- Configurable scoring models (multi-scale normalization)
- Feature flag system (GA / Preview / Experimental)

### G6: Group Coordination & Team Metrics

Let managers coordinate team-wide assessments and view aggregate progress.

**Key results:**
- Group coordinator with invitations and member management
- Aggregate metrics dashboard per group
- Per-assessment-type performance history with trend tracking
- Activity logging for audit trails

### G7: AI-Powered Assessment Creation

Lower the barrier to creating assessments by generating schemas from natural language prompts.

**Key results:**
- Azure AI Foundry integration (GPT-4o deployment)
- AI assessment creator scaffold with mock and real generation services
- Prompt → complete schema with sections, questions, rubrics, and scoring
- Status: Wired to real Azure OpenAI endpoint; awaiting full production deployment

### G8: Operational Excellence

Ship confidently with comprehensive testing, observability, and safe deployment practices.

**Key results:**
- 819+ unit tests (Jest backend + Vitest frontend)
- Playwright E2E test suite
- Structured Winston logging + Application Insights telemetry
- Frontend error boundary with telemetry pipeline
- CI quality gates, automated security scanning
- Load testing scripts (k6) with multi-profile strategy

---

## Non-Goals (Explicit Exclusions)

| Excluded | Why |
|----------|-----|
| Real-time collaboration | Assessments are individual; group features aggregate, not co-edit |
| Custom branding per tenant | Single-tenant deployment model; multi-tenant is future scope |
| Marketplace for assessments | Assessment sharing is export/import-based, not a storefront |
| Mobile native app | Responsive web is sufficient for the use cases |
| Offline-first | Enterprise users have reliable connectivity; local JSON fallbacks handle dev only |

---

## Success Metrics

| Metric | Target | Current |
|--------|--------|---------|
| Assessment types supported | 10+ | 9 (8 original + supplier) |
| Unit test count | 800+ | 819 |
| Roadmap completion | 100% | 86% (24/28 issues) |
| Security vulnerabilities | 0 critical/high | Achieved |
| WCAG compliance | AA | Achieved |
| Deployment method | Fully automated | CI/CD with OIDC |

---

*Last updated: May 2026*
