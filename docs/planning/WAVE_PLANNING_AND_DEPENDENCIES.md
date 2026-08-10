# Wave Planning and Dependency Analysis
## Comprehensive Audit Issues #432-465

**Date:** 2026-08-08  
**Total Issues:** 34 across 3 audit scopes  
**Planning Approach:** Critical-path first, dependency-driven grouping  

---

## 🔗 Dependency Map

### Level 1: Critical Prerequisites (Blocking Everything)
These must be fixed immediately before any other work proceeds:

```
┌─────────────────────────────────────────────────┐
│ LEVEL 1: CRITICAL PATH (0-3 days)               │
├─────────────────────────────────────────────────┤
│                                                 │
│  🔴 #432/443: Container :latest tag removal    │
│     └─ BLOCKS: Container deployment paths      │
│     └─ IMPACT: Production safety, rollback      │
│     └─ EFFORT: 3 hrs                            │
│                                                 │
│  🔴 #433/444: Database cancellation safety     │
│     └─ BLOCKS: Database deployments             │
│     └─ IMPACT: Data corruption prevention       │
│     └─ EFFORT: 0.5 hrs                          │
│                                                 │
└─────────────────────────────────────────────────┘
```

**Dependencies:** NONE (critical fixes must run in parallel)  
**Effort Total:** 3.5 hours  
**Timeline:** Complete before EOD today or EOD tomorrow  
**Risk:** HIGH if delayed → production deployment safety

---

### Level 2: Quality Gate Foundation (Week 1, depends on Level 1)
These establish the CI/CD quality baseline and enable safe deployment:

```
┌──────────────────────────────────────────────────────────────┐
│ LEVEL 2: QUALITY GATES & SECURITY FOUNDATION (Sprint 1)      │
├──────────────────────────────────────────────────────────────┤
│                                                              │
│ 🟠 #452: Define quality gate baseline (1 hr)                │
│    ├─ UNBLOCKS: #436, #447, #437 (what is required?)       │
│    ├─ DEPENDS: Nothing                                       │
│    └─ OUTPUT: docs/quality-gate-baseline.md                  │
│                                                              │
│    ├─ #436: ESLint failures blocking (1 hr)                 │
│    │   └─ DELETE: continue-on-error: true from 04-lint.yml  │
│    │   └─ REQUIRES: #452 baseline definition                │
│    │                                                         │
│    └─ #447: npm audit checks blocking (1 hr)                │
│        └─ DELETE: continue-on-error: true from 01-ci.yml    │
│        └─ REQUIRES: #452 baseline definition                │
│                                                              │
│ 🟠 #449: Document GitHub configuration (2 hrs)              │
│    ├─ CREATES: docs/github-configuration-baseline.md        │
│    ├─ DOCUMENTS: Branch protection, env protection, checks  │
│    └─ UNBLOCKS: #450 (staging environment setup)            │
│                                                              │
│ 🟠 #451: Restructure CODEOWNERS (2 hrs)                     │
│    ├─ CHANGES: .github/CODEOWNERS layout                    │
│    ├─ UNBLOCKS: #450 (staging lane ownership)               │
│    └─ OUTPUT: Role-based ownership by path                  │
│                                                              │
│ 🟠 #450: Formalize staging environment (6 hrs)              │
│    ├─ DEPENDS: #449 (GitHub config doc), #451 (CODEOWNERS) │
│    ├─ CREATES: GitHub staging environment                  │
│    ├─ ADDS: staging secrets, protection rules               │
│    └─ UNBLOCKS: #453, #438 (validation in staging)         │
│                                                              │
│ 🟠 #448: Remove artifact download fallback (1 hr)           │
│    ├─ REMOVES: Local fallback build logic in deploy         │
│    ├─ TIGHTENS: Supply-chain security                       │
│    └─ INDEPENDENT: No dependencies                          │
│                                                              │
│ 🟠 #445: OIDC principal scoping analysis (6 hrs)            │
│    ├─ CREATES: 3 per-lane service principals (dev/staging/prod) │
│    ├─ UNBLOCKS: #446 (ACR admin removal)                   │
│    └─ NOTE: Can start analysis immediately; implementation after Lane 3 │
│                                                              │
│ 🟠 #446: Disable ACR admin account (4 hrs)                  │
│    ├─ DEPENDS: #445 (OIDC principals in place)              │
│    ├─ CHANGES: Terraform acr_admin_enabled = false          │
│    └─ REQUIRES: Managed identity + RBAC testing             │
│                                                              │
│ 🟠 #435: OIDC token validation in workflows (1 hr)          │
│    ├─ ADDS: az acr login validation after azure/login       │
│    ├─ INDEPENDENT: Can run in parallel                      │
│    └─ IMPROVES: Error visibility                            │
│                                                              │
│ 🟠 #434: Standardize artifact retention (3 hrs)             │
│    ├─ ADDS: retention-days: 30 to all artifact uploads      │
│    ├─ ADDS: Cleanup workflow for old artifacts              │
│    └─ COORDINATES: #455 (AUDIT-013) duplicate work          │
│                                                              │
└──────────────────────────────────────────────────────────────┘
```

**Level 2 Critical Path:**
1. #452 (1 hr) → enables #436, #447 in parallel
2. #451 (2 hrs) + #449 (2 hrs) in parallel → enables #450
3. #450 (6 hrs)
4. #445 (6 hrs, analysis phase) can start day 1
5. Parallel: #448 (1 hr), #435 (1 hr), #434 (3 hrs)
6. Dependent on #445: #446 (4 hrs)

**Effort Total:** 26 hours  
**Timeline:** 1-2 weeks (5 business days)  
**Critical Path Duration:** 2 + 6 = 8 hours (Level 2A) + 6 hours (Level 2B) = 14 hours critical  

---

### Level 3: Observability & Validation (Week 2-3, depends on Level 2)
Deployment validation, monitoring, and safety gates:

```
┌──────────────────────────────────────────────────────────────┐
│ LEVEL 3: OBSERVABILITY & VALIDATION (Sprint 2)               │
├──────────────────────────────────────────────────────────────┤
│                                                              │
│ 🟡 #454: Application Insights instrumentation (6 hrs)       │
│    ├─ DEPENDS: #450 (staging environment active)            │
│    ├─ CONFIGURES: AppInsights SDK, deployment annotations   │
│    ├─ COORDINATES: #438 (observability) + #453 (validation) │
│    └─ UNBLOCKS: #453 (validation chain)                     │
│                                                              │
│ 🟡 #453: Deployment validation chain (8 hrs)                │
│    ├─ DEPENDS: #450 (staging env), #454 (observability)    │
│    ├─ BUILDS: Health check → Load test → Promotion chain    │
│    ├─ INTEGRATES: 36-health-check.yml + 40-load-test.yml   │
│    └─ REQUIREMENT: Validation before staging→prod promotion │
│                                                              │
│ 🟡 #438: Deployment observability (6 hrs)                   │
│    ├─ OVERLAPS: #454 (same domain)                          │
│    ├─ ADDS: Correlation IDs, deployment tracking            │
│    └─ COORDINATES: #454 for unified observability           │
│                                                              │
│ 🟡 #456: Container image scanning (3 hrs)                   │
│    ├─ DEPENDS: Nothing (can start now)                      │
│    ├─ ENABLES: ACR vulnerability detection                  │
│    └─ OUTPUT: ACR scan policy, registry cleanup automation  │
│                                                              │
│ 🟡 #455: Artifact retention policy (3 hrs)                  │
│    ├─ OVERLAPS/DUPLICATES: #434                             │
│    ├─ NOTE: Consolidate with #434 work                      │
│    └─ EFFORT: Already included in #434                      │
│                                                              │
│ 🟡 #457: Credential rotation procedures (4 hrs)             │
│    ├─ DEPENDS: Nothing (can start now)                      │
│    ├─ CREATES: docs/credential-rotation-procedures.md       │
│    └─ INCLUDES: Checklist, frequency, audit trail           │
│                                                              │
│ 🟡 #459: CAF naming compliance validation (4 hrs)           │
│    ├─ DEPENDS: Nothing (can start now)                      │
│    ├─ ADDS: Validation to 10-infra-plan.yml                 │
│    └─ FAILS: If resource names don't match CAF patterns     │
│                                                              │
│ 🟡 #460: Migrate from client secret to managed identity (5 hrs) │
│    ├─ DEPENDS: Nothing (app changes independent)            │
│    ├─ REMOVES: Secret injection from Terraform              │
│    ├─ USES: App Service managed identity for Azure services │
│    └─ NOTE: Coordinate with #445 (OIDC principals)          │
│                                                              │
└──────────────────────────────────────────────────────────────┘
```

**Level 3 Critical Path:**
1. #454 (6 hrs) → enables #453
2. #453 (8 hrs) depends on #450 + #454
3. Parallel: #456 (3 hrs), #457 (4 hrs), #459 (4 hrs), #460 (5 hrs)

**Effort Total:** 39 hours  
**Timeline:** 2-3 weeks (second sprint)  
**Critical Path Duration:** 6 + 8 = 14 hours

---

### Level 4: Technical Debt & Documentation (Month 2-3, backlog)

```
┌──────────────────────────────────────────────────────────────┐
│ LEVEL 4: TECHNICAL DEBT & DOCUMENTATION (Backlog)            │
├──────────────────────────────────────────────────────────────┤
│                                                              │
│ 🟢 #440: Test coverage thresholds unenforced (1 hr)          │
│ 🟢 #441: Load test profile mapping incomplete (1 hr)         │
│ 🟢 #437: E2E test failures non-blocking (1 hr)               │
│ 🟢 #439: Concurrency group collision risk (1 hr)             │
│ 🟢 #458: Operator runbook and troubleshooting (6 hrs)        │
│ 🟢 #461: Workflow step duplication (2 hrs)                   │
│ 🟢 #462: Load testing in promotion chain (4 hrs)             │
│ 🟢 #463: On-call rotation and escalation (3 hrs)             │
│ 🟢 #464: Incident response procedures (4 hrs)                │
│ 🟢 #465: NIST compliance mapping (6 hrs)                     │
│                                                              │
│ 🔶 #442: Deployment lanes formal implementation (6 hrs)      │
│    └─ SUMMARY: Top-level strategic work; depends on all     │
│                                                              │
└──────────────────────────────────────────────────────────────┘
```

**Effort Total:** 35 hours  
**Timeline:** Month 2-3 or as backlog filler

---

## 📊 Wave Planning

### Wave 1: Critical Stabilization (Immediate - EOD tomorrow)
**Goal:** Fix production safety issues and establish quality gates  
**Effort:** 3.5 hours critical + 26 hours high  
**Duration:** 1-2 weeks  
**Owner:** DevOps lead + Platform team  

| Issue | Title | Effort | Seq | Dependencies |
|-------|-------|--------|-----|--------------|
| #432/#443 | Container :latest removal | 3 hrs | 1 (parallel) | None |
| #433/#444 | Database cancellation safety | 0.5 hrs | 1 (parallel) | None |
| #452 | Quality gate baseline | 1 hr | 2 | None |
| #436 | ESLint failures blocking | 1 hr | 3 | #452 |
| #447 | npm audit checks blocking | 1 hr | 3 | #452 |
| #448 | Artifact fallback removal | 1 hr | 3 | None |
| #435 | OIDC token validation | 1 hr | 3 | None |
| #434 | Artifact retention | 3 hrs | 3 | None |
| #451 | CODEOWNERS restructuring | 2 hrs | 4 | None |
| #449 | GitHub config documentation | 2 hrs | 4 | None |
| #450 | Staging environment formalization | 6 hrs | 5 | #449, #451 |
| #445 | OIDC principal scoping | 6 hrs | 2 (parallel) | None |
| #446 | ACR admin account removal | 4 hrs | 6 | #445 |

**Wave 1 Deliverables:**
- ✅ Production deployment safety (no :latest tags, database safe)
- ✅ Quality gate enforcement (lint, npm audit, build required)
- ✅ Staging environment ready for validation
- ✅ OIDC security posture improved (scoped principals)
- ✅ Artifact supply-chain tightened

---

### Wave 2: Deployment Validation & Observability (Sprint 2)
**Goal:** Enable safe staging validation and observability  
**Effort:** 39 hours  
**Duration:** 2-3 weeks  
**Owner:** Platform + SRE team  

| Issue | Title | Effort | Dependencies |
|-------|-------|--------|--------------|
| #454 | AppInsights instrumentation | 6 hrs | #450 |
| #438 | Deployment observability | 6 hrs | #454 |
| #453 | Deployment validation chain | 8 hrs | #450, #454 |
| #456 | Container image scanning | 3 hrs | None |
| #457 | Credential rotation procedures | 4 hrs | None |
| #459 | CAF naming compliance | 4 hrs | None |
| #460 | Managed identity migration | 5 hrs | None |
| #455 | (merged with #434) | — | — |

**Wave 2 Deliverables:**
- ✅ Deployment observability (correlation IDs, Application Insights)
- ✅ Validation gate (health check + load test required before prod)
- ✅ Container security (image scanning enabled)
- ✅ Credential hygiene (rotation procedures documented)
- ✅ Infrastructure compliance (CAF naming validated)
- ✅ Auth security improved (managed identity)

---

### Wave 3: Technical Debt & Long-Term (Backlog)
**Goal:** Documentation, incident response, compliance  
**Effort:** 35 hours  
**Duration:** Month 2-3  
**Owner:** DevOps + Architects  

| Issue | Title | Effort | Notes |
|-------|-------|--------|-------|
| #458 | Operator runbooks | 6 hrs | High value for operational readiness |
| #464 | Incident response procedures | 4 hrs | Enables post-mortem learning |
| #465 | NIST compliance mapping | 6 hrs | Audit/certification support |
| #462 | Load testing in promotion | 4 hrs | Perf regression detection |
| #463 | On-call rotation | 3 hrs | Operational readiness |
| #461 | Workflow consolidation | 2 hrs | Maintenance reduction |
| #440, #441, #437, #439 | Test/load test cleanup | 4 hrs | Consistency improvements |
| #442 | Deployment lanes summary | 6 hrs | Strategic documentation |

**Wave 3 Deliverables:**
- ✅ Operator confidence (runbooks, incident response)
- ✅ Governance compliance (NIST mapped)
- ✅ Performance assurance (load test in promotion)
- ✅ Team readiness (on-call rotation defined)
- ✅ Codebase hygiene (workflow consolidation)

---

## 🎯 Issue Consolidations & Duplicates

| Issues | Action | Notes |
|--------|--------|-------|
| #434 + #455 | Consolidate artifact retention | Same work; #434 is newer (AUDIT-013); keep #434, close #455 as duplicate |
| #432 + #443 | Duplicate | F001 from CI/CD audit, AUDIT-002 from comprehensive; same fix; keep both open for visibility |
| #433 + #444 | Duplicate | F002 from CI/CD audit, AUDIT-001 from comprehensive; same fix; keep both open for visibility |
| #437 + #436 | Related, not duplicate | #437 is E2E (non-blocking, lower priority); #436 is linting (must be blocking) |
| #438 + #454 | Coordinate, not duplicate | #438 observability gap (general); #454 AppInsights instrumentation (specific); combine efforts |
| #439 | Monitor only | Concurrency collision; low risk in practice; document best practices |

---

## 📈 Effort & Timeline Summary

| Wave | Issues | Hours | Timeline | Owner |
|------|--------|-------|----------|-------|
| **1: Critical** | 4 (critical) + 9 (high) | 29.5 | Days | DevOps |
| **2: Observability** | 8 (medium) | 39 | Sprint 2 | Platform/SRE |
| **3: Backlog** | 10 (low) + 1 (strategic) | 35 | Weeks 4-8 | DevOps/Architects |
| **TOTAL** | 34 | **103.5 hrs** | 8-10 weeks | Cross-functional |

**Note:** Estimates are conservative (include testing, documentation, review). Actual may be 10-20% faster with focused execution.

---

## 🚀 Recommended Wave 1 Sprint Plan

### Week 1 (Days 1-3): Critical Fixes
```
Day 1: CRITICAL FIXES (3.5 hrs)
  - AM: Fix #432/443 (container :latest removal) — 3 hrs
  - PM: Fix #433/444 (database cancellation) — 0.5 hrs
  - Validate & merge to master
  
Day 2: QUALITY GATES (4 hrs)
  - Define #452 (baseline) — 1 hr
  - Implement #436 (ESLint) — 1 hr
  - Implement #447 (npm audit) — 1 hr
  - Test blocking gates — 1 hr
  
Day 3: PARALLEL WORK (7 hrs)
  - #435: OIDC token validation — 1 hr
  - #434: Artifact retention — 3 hrs
  - #448: Fallback removal — 1 hr
  - #445: OIDC analysis (start) — 2 hrs
```

### Week 2 (Days 4-7): Foundation & Infrastructure
```
Day 4-5: DOCUMENTATION & OWNERSHIP (4 hrs)
  - #451: CODEOWNERS restructuring — 2 hrs
  - #449: GitHub config documentation — 2 hrs
  
Day 6-7: STAGING ENVIRONMENT (6 hrs)
  - #450: Create staging environment — 6 hrs
  - Test secrets, protection rules, promotion policy
  
Parallel Track (Days 4-7):
  - #445: OIDC principals (complete) — 4 more hrs
  - #446: ACR admin removal — 4 hrs
```

**Wave 1 Total:** ~30 hours across 1-2 weeks  
**Outcome:** Production safety established, quality gates enforced, staging ready

---

## 💡 Key Dependencies to Monitor

1. **#452 → #436, #447** — Quality gate baseline must come first
2. **#449, #451 → #450** — Documentation and CODEOWNERS needed before staging setup
3. **#450 → #453, #454** — Staging environment required for validation/observability
4. **#445 → #446** — OIDC principals must exist before ACR changes
5. **#454 → #453** — AppInsights instrumentation needed before validation chain
6. **#434 + #455** — Consolidate artifact retention work to avoid duplication

---

## ✅ Success Criteria

### Wave 1 Complete When:
- [ ] Production deployments use SHA-only image tags (no :latest)
- [ ] Database migrations cannot be cancelled mid-flight
- [ ] ESLint failures block PR merge
- [ ] npm audit failures block PR merge
- [ ] Staging environment created with protection rules
- [ ] OIDC principals scoped to per-lane (dev/staging/prod)
- [ ] ACR admin account disabled, RBAC active
- [ ] CODEOWNERS restructured by lane/role
- [ ] GitHub branch protection documented

### Wave 2 Complete When:
- [ ] All deployments tracked in Application Insights with correlation IDs
- [ ] Health check + load test required before prod promotion
- [ ] Container images scanned for vulnerabilities
- [ ] Credential rotation procedures documented and automated
- [ ] CAF naming validated in terraform plan
- [ ] Managed identity used instead of client secrets

### Wave 3 Complete When:
- [ ] Operator runbooks document all common procedures
- [ ] Incident response template in use
- [ ] On-call rotation established
- [ ] NIST controls mapped to CI/CD practices
- [ ] Score improves from 62/100 → ~80/100

---

**Next Action:** Approve Wave 1 plan, assign owners to critical path items (#432, #433, #450, #445), schedule daily sync-ups.
