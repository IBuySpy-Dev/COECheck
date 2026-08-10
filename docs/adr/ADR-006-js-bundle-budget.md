# ADR-006: JavaScript bundle size budget

**Status:** Accepted  
**Date:** 2026-08-10  
**Tracking:** #605 (parent audit #235)

## Context

Quality gates set **JS bundle (gzip) ≤ 250 KB**. A production audit measured **~393 KB** for *all* `dist/assets/*.js` chunks combined. The SPA shell already depends on React 19, MUI 7 + Emotion, and MSAL — shared vendors alone approach or exceed 200 KB gzip even with route-level `React.lazy` splitting.

Interpreting the 250 KB cap as “sum of every route chunk” forces either removing MUI or inventing a second micro-frontend. That is not proportional to product scope.

## Decision

1. **Primary budget (enforced for #605):** *critical-path* JS gzip ≤ **250 KB**, defined as chunks required for first authenticated shell paint on `/` (entry + shared vendors + layout/home route modules). Admin/authoring routes may load additional async chunks.
2. **Secondary watch metric:** total of all JS assets gzip — report in `docs/PERFORMANCE_BASELINES.md`; reduce when cheap (drop dead deps, thinner HTTP client, better tree-shake). No hard fail on total until a dedicated redesign.
3. **Build practices:** route-level code splitting (already), vendor `manualChunks` (react / mui / msal), no unused npm deps in the client package, prefer path imports for icons.

## Consequences

- Lighthouse “unused JavaScript” on home may still flag admin chunks that are not preloaded; that is acceptable if they are not on the critical path.
- CI may add a script later that sums only critical-path filenames from the Vite manifest.
- Revisiting MUI → lighter UI kit would be a separate ADR.

## Alternatives considered

| Option | Why not |
|--------|---------|
| Keep 250 KB for all chunks | Infeasible with current stack without product cut |
| Raise global budget only | Hides initial-load regressions |
| Drop MUI now | Large UX rewrite; out of scope for #605 |
