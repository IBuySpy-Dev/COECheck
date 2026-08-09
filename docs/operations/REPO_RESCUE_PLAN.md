# Repository Rescue Plan — COECheck / NextRung

**Date:** 2026-08-09  
**Status:** ACTIVE  
**Owner:** solo-dev / platform  
**Tracking:** #524 (CI incident)

## Problem
Blockers jump the queue while the merge lane is frozen (Secret Scan / deploy / OIDC). Older WIP cannot land.

## Lanes
| Lane | Purpose |
|------|---------|
| L0 | Unblock merge (Gitleaks CLI, action pin, OIDC) |
| L1 | Land ready PRs (#517, #525, #526, #527) |
| L2 | Hygiene (dedupe issues, prune worktrees) |
| L3 | Protected older backlog |
| L4 | Intake hold (solo-dev, audits) |

## Phase 1 fixes (#524)
1. Replace org-licensed `gitleaks-action` with open-source gitleaks CLI in `01-ci.yml`
2. Pin `azure/webapps-deploy` to full SHA in `21a-deploy-appservice-zip.yml`
3. Align Azure OIDC: enterprise issuer `https://token.actions.githubusercontent.com/ibuyspy` + `AZURE_CLIENT_ID` → COECheck app

## Admission control
- Only L0-class items may interrupt
- Audit MEDIUM/LOW never jumps protected backlog
- No new worktrees until closed-issue worktrees pruned

## Success criteria
- [ ] Secret Scan green on PRs
- [ ] Deploy not failing action-pin policy
- [ ] Container OIDC login succeeds
- [ ] Open PRs drained or parked
- [ ] Worktrees ≤ 3
