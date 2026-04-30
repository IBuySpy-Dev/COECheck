# ADR-001: Migrate Frontend from AngularJS to React 19

## Status

Accepted

## Context

The original NextRung frontend was built with AngularJS 1.8.3. AngularJS reached end-of-life in December 2021 and no longer receives security patches. The application needed a modern framework with active community support, strong TypeScript integration, and a component-based architecture that supports Material Design 3 (MUI).

## Decision

Migrate the frontend to React 19 with Material UI (MUI) v6. The Express server continues to serve the React build from `app/client/dist/`. Legacy AngularJS assets remain in `app/public/` for Docker build compatibility during the transition period.

## Consequences

**Positive:**
- Active framework with long-term community and corporate support
- First-class TypeScript support
- Rich component ecosystem via MUI
- Modern tooling (Vite, React Router, MSAL React)
- Improved developer experience and hiring pool

**Negative:**
- Dual frontend assets during transition (legacy in `app/public/`, React in `app/client/`)
- Learning curve for contributors familiar only with AngularJS
- Initial development investment for migration

**Neutral:**
- Express backend remains unchanged — API contracts preserved
- Authentication approach migrated from custom to MSAL React

## Alternatives Considered

| Option | Rejected Because |
|--------|-----------------|
| Angular (latest) | Heavier framework, steeper learning curve, less flexible component ecosystem |
| Vue.js | Smaller enterprise adoption, fewer MUI-equivalent component libraries |
| Svelte | Less mature ecosystem for enterprise applications, smaller talent pool |
| Stay on AngularJS | End-of-life, no security patches, increasingly difficult to hire for |

## Follow-up Actions

- Remove legacy `app/public/` assets once all Docker builds use React build exclusively
- Complete migration of remaining AngularJS pages to React components
