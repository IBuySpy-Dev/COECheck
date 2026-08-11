# NextRung Platform Roadmap

> **Project Board**: [NextRung Roadmap](https://github.com/users/ivegamsft/projects/4)
> **28 issues** across **6 phases**, dependency-mapped with critical path analysis.

## Current Status

- **28 / 28 roadmap issues complete** (100%)
- **Product release**: `nextrung-v1.0.0` (#236) — see [CHANGELOG.md](./CHANGELOG.md)
- The four previously deferred entries are complete under their original issue numbers:
  - #48 AI Foundry endpoint (M2)
  - #46 AI-powered assessment creation (M5)
  - #45 Load testing (M6)
  - #40 Static publishing (M6)
- **Unit tests** green on `master` CI
- **Last updated**: 2026-08-11

---

## Phase Overview

| Phase | Focus | Done | Status |
|-------|-------|:----:|--------|
| **M1: Foundation** | Rename, bug fixes, doc cleanup | 7/7 | ✅ 100% |
| **M2: Infrastructure** | TF bootstrap, CI/CD, AI Foundry | 6/6 | ✅ 100% |
| **M3: Core Platform** | API versioning, seed data, user mgmt | 4/4 | ✅ 100% |
| **M4: Admin Tools** | Assessment authoring, editor, versioning, groups | 5/5 | ✅ 100% |
| **M5: Advanced & AI** | AI prompt generation, FAQs, view options | 4/4 | ✅ 100% |
| **M6: Polish & Scale** | Static publishing, load testing | 2/2 | ✅ 100% |

---

## M1: Foundation & Cleanup

Fix broken functionality and establish the NextRung identity.

| # | Issue | Priority | Blocked By |
|---|-------|----------|------------|
| 52 | ~~Rename COECheck to NextRung across entire codebase~~ ✅ | P0: Critical | — |
| 46 | ~~Fix container app deployment actions~~ ✅ | P1: High | — |
| 56 | ~~Fix broken rubric URLs and refresh learning resources~~ ✅ | P1: High | — |
| 57 | ~~Enforce RBAC across UI — Reader role restrictions~~ ✅ | P1: High | — |
| 64 | ~~Update all documentation with NextRung name~~ ✅ | P1: High | #52 |
| 58 | ~~Fix print preview — next steps inline, print styling~~ ✅ | P2: Medium | — |
| 73 | ~~Remove legacy/AngularJS references + Journey page~~ ✅ | P2: Medium | #52 |

**Parallel tracks**: #52 (rename) + #46/#56/#57/#58 (bug fixes) can run simultaneously. #64 and #73 wait for the rename.

---

## M2: Infrastructure & DevOps

Stabilize the deployment pipeline and infrastructure tooling.

| # | Issue | Priority | Blocked By | Notes |
|---|-------|----------|------------|-------|
| 59 | ~~Simplify Terraform bootstrap flow and fix bugs~~ ✅ | P0: Critical | — | |
| 71 | ~~Audit and fix CI/CD workflows, branch protection~~ ✅ | P0: Critical | #46 | |
| 60 | ~~Configure GitHub repository OIDC and secrets~~ ✅ | P1: High | #59 | |
| 63 | ~~Remove Bicep files, standardize on Terraform~~ ✅ | P1: High | #59 | |
| 72 | ~~Update dev container for NextRung development~~ ✅ | P2: Medium | #52 | |
| 48 | ~~Deploy Azure AI Foundry endpoint + model deployments~~ ✅ | P2: Medium | #59, #71 | Complete |

**Critical path**: #59 (TF bootstrap) unblocks #60 and #63. #71 (CI/CD audit) unblocks most of M3. #48 (AI Foundry) is needed before AI features in M5.

---

## M3: Core Platform Features

Build the foundational platform capabilities that everything else depends on.

| # | Issue | Priority | Blocked By |
|---|-------|----------|------------|
| 65 | ~~Add API versioning support~~ ✅ | P1: High | #71 |
| 67 | ~~Fix seed data process + admin console data management~~ ✅ | P1: High | #59 |
| 53 | ~~User management, teams, and activity logging~~ ✅ | P2: Medium | #57 |
| 54 | ~~System configuration admin UI~~ ✅ | P2: Medium | #65 |

**Critical path**: #65 (API versioning) is the single most important enabler — it unblocks #51, #54, #70, and #69.

---

## M4: Admin & Authoring Tools

Full assessment lifecycle management from the UI.

| # | Issue | Priority | Blocked By |
|---|-------|----------|------------|
| 51 | ~~Assessment type authoring — sections, questions, rubrics~~ ✅ | P1: High | #65 |
| 55 | ~~Assessment CRUD, editor, preview, import/export~~ ✅ | P1: High | #51 |
| 68 | ~~Assessment authoring toolkit UI~~ ✅ | P1: High | #51, #67 |
| 66 | ~~Complete assessment type versioning support~~ ✅ | P2: Medium | #55 |
| 76 | ~~Group Coordinator — groups, invitations, metrics, O365~~ ✅ | P1: High | #53, #57, #65, #66 |

**Chain**: #51 → #55 → #66 is a linear dependency. #68 also needs #67 (seed data). #76 (Group Coordinator) needs user management (#53), RBAC (#57), API versioning (#65), and assessment versioning (#66).

---

## M5: Advanced Features & AI

Intelligence layer and enhanced user experiences.

| # | Issue | Priority | Blocked By | Notes |
|---|-------|----------|------------|-------|
| 46 | ~~AI-powered assessment creation from prompt~~ ✅ | P2: Medium | #68 | Complete |
| 70 | ~~Assessment viewing options — tiles, list, paged modes~~ ✅ | P2: Medium | #65 | |
| 61 | ~~Admin-managed FAQs stored in Cosmos DB~~ ✅ | P3: Low | #54 | |
| 62 | ~~Help Center UI — Cosmos or static site~~ ✅ | P3: Low | #61 | |

**AI track**: #46 is the capstone — uses the authoring toolkit (#68) with Azure OpenAI (#48) to generate assessments from natural language.

---

## M6: Polish & Scale

Optimize for production at scale.

| # | Issue | Priority | Blocked By | Notes |
|---|-------|----------|------------|-------|
| 45 | ~~Reimagine load testing — multi-profile, automated~~ ✅ | P2: Medium | #71 | Complete |
| 40 | ~~Investigate static publishing for cost optimization~~ ✅ | P3: Low | #65, #71 | Complete |

---

## Dependency Graph (Critical Path)

```
#52 (Rename) ✅ ──┬──→ #64 (Docs) ✅ ──→ #73 (Legacy cleanup) ✅
                  └──→ #72 (DevContainer) ✅

#59 (TF Bootstrap) ✅ ──┬──→ #60 (OIDC) ✅
                        ├──→ #63 (Remove Bicep) ✅
                        └──→ #67 (Seed Data) ✅ ──→ #68 (Authoring Toolkit) ✅ ──→ #46 (AI Prompt) ✅

Container Fix ✅ ──→ #71 (CI/CD) ✅ ──┬──→ #65 (API Versioning) ✅ ──┬──→ #51 (Authoring) ✅ ──→ #55 (CRUD) ✅ ──→ #66 (Versioning) ✅
                                            ├──→ #45 (Load Testing) ✅   ├──→ #54 (Sys Config) ✅ ──→ #61 (FAQs) ✅ ──→ #62 (Help Center) ✅
                                            └──→ #40 (Static Pub) ✅     └──→ #70 (View Options) ✅

#57 (RBAC Fix) ✅ ──→ #53 (User Management) ✅

#56 (Rubric URLs) ✅ ── no downstream deps
#58 (Print Preview) ✅ ── no downstream deps
```

### Critical Path (longest chain)

```
Container Fix ✅ → #71 ✅ → #65 ✅ → #51 ✅ → #55 ✅ → #66 ✅
                  │        └──→ #54 ✅ → #61 ✅ → #62 ✅
                  └──→ #45 ✅
```

---

## How to Use This Roadmap

1. **GitHub Project Board**: [View the board](https://github.com/users/ivegamsft/projects/4) — group by Phase, filter by Priority
2. **Find ready work**: Filter for items with no "Blocked By" value, or whose blockers are Done
3. **Parallel execution**: Within each phase, independent items can run simultaneously
4. **Phase gates**: Complete all P0/P1 items in a phase before moving to the next
