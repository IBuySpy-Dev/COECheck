# Repository Rescue Plan — COECheck / NextRung

**Date:** 2026-08-09  
**Status:** COMPLETE (residuals noted)  
**Owner:** solo-dev / platform  
**Tracking:** #524 (CI incident)

## Problem
Blockers jump the queue while the merge lane is frozen (Secret Scan / deploy / OIDC). Older WIP cannot land.

## Lanes
| Lane | Purpose | Result |
|------|---------|--------|
| L0 | Unblock merge (Gitleaks CLI, action pin, OIDC) | Done via #528 |
| L1 | Land ready PRs (#517, #525, #526→#529, #527, #490) | All merged |
| L2 | Hygiene (dedupe issues, prune worktrees) | Worktrees pruned to main only |
| L3 | Protected older backlog | Unblocked — merge lane open |
| L4 | Intake hold (solo-dev, audits) | Can lift after #524 close |

## Phase 1 fixes (#524)
1. Replace org-licensed `gitleaks-action` with open-source gitleaks CLI in `01-ci.yml` — **done**
2. Pin `azure/webapps-deploy` to full SHA in `21a-deploy-appservice-zip.yml` — **done**
3. Align Azure OIDC: enterprise issuer + `AZURE_CLIENT_ID` — **login succeeds**; ACR push residual (registry not in subscription)
4. New-branch Secret Scan: tree-only `--no-git` fallback (no full-history thrash) — **done** (#529)
5. `database-cicd.yml` `Test-Path` parentheses fix — **done** (#529)
6. Assessments router-scoped `apiLimiter` for CodeQL — **done** (#527)

## Merged during rescue
| PR | Summary |
|----|---------|
| #528 | L0: gitleaks CLI, action pin, OIDC script, rescue plan |
| #525 | AI infra apply concurrency |
| #529 | Deployment-cancel docs + CI follow-ups (supersedes #526) |
| #517 | Frontend Vitest mock restore |
| #527 | Request schema validation + rate-limit visibility |
| #490 | Lockfile/sdk-node metadata alignment |

## Admission control
- Only L0-class items may interrupt
- Audit MEDIUM/LOW never jumps protected backlog
- Prefer ≤3 worktrees; prune closed-issue trees before opening new ones

## Success criteria
- [x] Secret Scan green on PRs (range scan + tree-only fallback)
- [x] Deploy not failing action-pin policy
- [x] Container OIDC **login** succeeds (ACR registry residual — follow-up)
- [x] Open PRs drained (queue empty at completion)
- [x] Worktrees ≤ 3 (main only)

## Residuals / follow-ups
1. **ACR not found** for container push — provision/link registry or point workflow at existing ACR (OIDC identity already works).
2. Historical gitleaks fingerprints remain in `.gitleaks.toml` for deleted-file leaks; do not reintroduce those paths.
3. Restore `feat/273` product WIP from stash only on a clean feature branch — never mix into CI rescue commits.
