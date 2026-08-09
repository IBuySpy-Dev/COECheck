# Documentation Heading Scaffolds

Use these layouts as starting points. Keep sections that help the intended
reader and remove sections that do not apply. Examples refer to NextRung, but
the headings remain reusable.

## README Scaffold

```markdown
# Project or Component Name

## Purpose
## Architecture Overview
## Prerequisites
## Quick Start
## Configuration
## Development Workflow
## Testing and Validation
## Deployment
## Security Considerations
## Troubleshooting
## Ownership and Support
```

For a NextRung component, state whether commands run from `app/`, whether it
uses mock or Microsoft Entra ID authentication, and which validation command a
contributor should run.

## Runbook Scaffold

```markdown
# Runbook: <System or Service>

## Scope
## Preconditions
## Alerts and Symptoms
## Triage Steps
## Recovery Steps
## Verification
## Escalation
## Rollback
## Post-Incident Follow-up
```

For an API or assessment outage, distinguish local JSON fallback behavior from
Cosmos DB behavior and include role-safe verification steps.

## ADR Scaffold

```markdown
# ADR-<NNN>: <Decision Title>

## Status
## Context
## Decision
## Consequences
## Alternatives Considered
```

Store decision records in `docs/adr/`, number them sequentially, and use the
template in [`docs/adr/ADR-000-template.md`](adr/ADR-000-template.md) when that
file is available on the branch.

## Change Note Scaffold

```markdown
# Change Note: <Feature or Release>

## Summary
## Impact
## Required Actions
## Migration Steps
## Rollback Plan
## Validation Plan
## References
```

For changes to an assessment schema or RBAC behavior, identify affected
assessment types and roles explicitly.

## PRD Scaffold

```markdown
# Product Requirements Document: <Feature Name>

## Problem Statement
## Goals
## Non-Goals
## User Personas and Use Cases
## Functional Requirements
## Non-Functional Requirements
## Success Metrics
## Constraints and Assumptions
## Risks and Open Questions
## Rollout and Adoption Plan
```

## Technical Spec Scaffold

```markdown
# Technical Specification: <Feature Name>

## Context
## Scope
## Out of Scope
## Architecture Overview
## Data Model and Storage Changes
## API and Interface Contracts
## Security and Privacy Considerations
## Reliability and Failure Modes
## Implementation Plan
## Testing Strategy
## Rollout and Rollback Plan
## Observability
## Risks and Mitigations
## Open Questions
```
