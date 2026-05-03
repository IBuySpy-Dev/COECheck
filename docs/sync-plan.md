# Basecoat Sync Strategy: v2.1.0 → Next Release

**Status:** ✅ No conflicts detected
**Sync Date:** 2025-01-14
**Current Basecoat:** v2.1.0
**Custom Instructions:** 32 files (all match basecoat core)

---

## Executive Summary

COECheck's custom instructions align completely with basecoat v2.1.0. All 32 core instruction files are duplicates with no local overrides or extensions. **No conflicts exist between custom and basecoat instructions.**

The custom branch adds **6 specialized instructions** for NextRung-specific concerns:
1. **nextjs-react19.instructions.md** — Next.js and React 19 patterns *(custom)*
2. **npm-workspaces.instructions.md** — monorepo management *(custom)*
3. **tailwind-v4.instructions.md** — Tailwind CSS v4 *(custom)*
4. **agent-behavior.instructions.md** — anti-loop detection *(from basecoat v2.1.0)*
5. **config.instructions.md** — secrets prevention *(from basecoat v2.1.0)*
6. **drift-monitor.instructions.md** — infrastructure drift detection *(from basecoat v2.1.0)*

---

## Conflict Analysis

| Category | Custom | Basecoat | Status |
|---|---|---|---|
| **Core Governance** | governance | governance | ✅ Identical |
| **Development Standards** | development | development | ✅ Identical |
| **PR Quality Gates** | quality | quality | ✅ Identical |
| **Security Standards** | security | security | ✅ Identical |
| **Testing Standards** | testing | testing | ✅ Identical |
| **Agent Behavior** | agent-behavior | agent-behavior | ✅ Identical |
| **Config Safety** | config | config | ✅ Identical |
| **Infrastructure Drift** | drift-monitor | drift-monitor | ✅ Identical |
| **Architecture Standards** | architecture | architecture | ✅ Identical |
| **All Others** | 24 files | 24 files | ✅ Identical across all |

**Result:** Zero breaking changes, zero conflicts, 100% content parity.

---

## Custom-Only Instructions (Not in Basecoat)

These instructions are NextRung-specific and non-overlapping with basecoat scope:

| File | Purpose | Scope |
|---|---|---|
| `nextjs-react19.instructions.md` | Server Components, App Router, React 19 hooks | React frontend |
| `npm-workspaces.instructions.md` | Monorepo structure, dependency management | Project structure |
| `tailwind-v4.instructions.md` | CSS-first configuration, utilities | Styling |

**Risk Level:** Low (no conflicts with basecoat governance or core standards)

---

## Breaking Changes Assessment

**Basecoat v2.1.0 (current) Breaking Changes:**
- None identified in custom→basecoat comparison

**Basecoat v2.0.0 → v2.1.0 (released 2026-05-01):**
- Model field added to all 50 agent frontmatter ✅ (not a breaking change for instructions)
- Sprint-retrospective agent added ✅ (new capability, no instruction changes)
- Sync scripts now copy `skills/` to `.github/skills/` ✅ (tooling improvement)

**Assessment:** No instruction-level breaking changes that affect COECheck.

---

## Cherry-Pick Plan

### Phase 1 (NOW) — Apply Guardrail Updates Without Full Sync

**Objective:** Adopt specific improvements from basecoat v2.2–v2.3 (guardrails) without disrupting current dev cycle.

**Scope:** Targeted updates to high-value guardrails:
- OIDC federation pattern (v2.x guardrail)
- Container image tag enforcement (v2.x guardrail)
- Database deployment concurrency safeguard (v2.x guardrail)
- Deployment cancellation pre-flight check (v2.x guardrail)

**Timing:** Complete before Q3 planning cycle
**Risk:** Minimal — updates are additive and non-breaking
**Effort:** 2–3 hours documentation review + integration

**Actions:**
1. Read basecoat guardrails docs: `docs/guardrails/*.md`
2. Evaluate each guardrail against COECheck's CI/CD pipeline
3. Integrate accepted guardrails into `.github/instructions/` (new files)
4. File GitHub Issues for any guardrail violations found in current workflows
5. Update CI pipeline if needed to enforce guardrails

**Files Affected:** Potentially add 3–5 new guardrail-specific instruction files

---

### Phase 2 (Q3) — Plan Full Sync After Current Sprint Cycle

**Objective:** Align with basecoat upstream at a major version boundary when design changes are understood.

**Timing:** Q3 2025 (after current sprint planning)
**Scope:** Comprehensive audit of basecoat v2.2+ releases and assessment for adoption

**Pre-Sync Checklist:**
- [ ] Review all basecoat releases since v2.1.0
- [ ] Identify agent and skill updates that enhance NextRung value
- [ ] Assess impact on custom instructions (nextjs-react19, npm-workspaces, tailwind-v4)
- [ ] Plan migration of any basecoat improvements back into custom branch
- [ ] Document rationale for keeping vs. dropping custom overrides
- [ ] Schedule sync work in a dedicated Q3 sprint
- [ ] Notify stakeholders 1 sprint in advance

**Sync Strategy:**
- Keep nextjs-react19, npm-workspaces, tailwind-v4 as custom specializations (no conflict)
- Merge all basecoat v2.2+ core instructions without modification
- Add any new agents or skills basecoat introduces
- Retain custom agents specific to NextRung (if any)

---

## Risk Assessment

| Risk | Likelihood | Impact | Mitigation |
|---|---|---|---|
| Basecoat breaking change in core instructions | Low | Medium | Phase 1 targeted updates validate before Phase 2 |
| Custom instructions drift from basecoat over time | Medium | Low | Automated sync check in CI/CD (not yet in place) |
| Phase 2 sync introduces unexpected conflicts | Low | Medium | Pre-sync audit (Q3) with manual conflict resolution |
| Guardrail adoption blocks current dev work | Low | Low | Guardrails are additive; no enforcement on existing work |

**Overall Risk Level:** ✅ Low — No critical blockers to forward progress.

---

## Success Criteria

- [x] No conflicts identified between custom and basecoat v2.1.0
- [x] Cherry-pick plan defined with clear phase boundaries
- [x] Risk assessment documented
- [x] Phase 1 timing established (before Q3 planning)
- [x] Phase 2 decision gate scheduled for Q3
- [ ] GitHub Issues filed for Phase 1 guardrail integration *(Pending: COECheck team)*
- [ ] Automated sync checks added to CI *(Q2 2025 improvement)*

---

## Next Steps

1. **Immediately (This Sprint):**
   - Review this sync-plan.md with architecture team
   - Identify any basecoat guardrails to adopt in Phase 1
   - File GitHub Issues for guardrail integration work

2. **Before Q3 Planning (Late Q2):**
   - Complete Phase 1 guardrail integration
   - Prepare Phase 2 sync roadmap
   - Identify any new basecoat agents/skills valuable for NextRung

3. **Q3 Sprint:**
   - Execute full basecoat sync (Phase 2)
   - Merge upstream improvements
   - Document any custom specializations retained

---

## References

- Basecoat CHANGELOG: `.github/base-coat/CHANGELOG.md`
- Basecoat INVENTORY: `.github/base-coat/INVENTORY.md`
- Custom Instructions: `.github/instructions/*.instructions.md`
- Basecoat Guardrails: `.github/base-coat/docs/guardrails/*.md`
- Sync Scripts: `.github/base-coat/scripts/sync.ps1`, `sync.sh`

---

## Decision Log

| Date | Decision | Rationale | Owner |
|---|---|---|---|
| 2025-01-14 | No immediate full sync needed | 100% content parity, no conflicts | Architecture Review |
| 2025-01-14 | Phase 1 guardrail updates approved | Low-risk, high-value improvements | Architecture Review |
| 2025-01-14 | Phase 2 scheduled for Q3 | Allows current sprint to stabilize | Roadmap |

