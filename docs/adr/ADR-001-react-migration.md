# ADR-001: Use React for the Web Client

## Status

Accepted

## Context

NextRung's original web client used AngularJS 1.8.3, which is end-of-life and no
longer receives security updates. The application needs an actively maintained,
component-based framework with strong TypeScript support and an accessible UI
component ecosystem.

## Decision

Use React 19 with TypeScript, Vite, and MUI 7 for the primary web client in
`app/client/`. The Express server serves the production build from
`app/client/dist/`. Keep legacy assets in `app/public/` only while they remain
necessary for compatibility and migration work.

## Consequences

Positive effects include supported dependencies, first-class TypeScript tooling,
reusable components, and an established Material Design implementation. The
migration also introduces a transition period in which legacy and React assets
coexist, and contributors must understand which client is authoritative.

Removing the legacy assets requires separate verification that no build or
runtime path still consumes them.

## Alternatives Considered

- Upgrade to modern Angular: rejected because it would still require a rewrite
  while providing less continuity with the completed React migration.
- Adopt Vue or Svelte: rejected because changing frameworks again would add
  migration cost without solving a current product constraint.
- Retain AngularJS: rejected because it is end-of-life and unsupported.
