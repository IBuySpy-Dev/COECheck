# PRD and Technical Specification Guidance

Use this guide when a proposed change is large enough that product intent and
implementation decisions need durable review artifacts.

## When to Write a PRD

Write a product requirements document when a change affects user behavior,
product scope, cross-team alignment, or prioritization. Typical triggers include:

- a new assessment type or major assessment workflow;
- a behavior change affecting admins, contributors, or readers;
- a cross-team dependency or handoff; or
- an initiative with measurable adoption or productivity outcomes.

Use the [PRD scaffold](documentation-heading-scaffolds.md#prd-scaffold) and store
the result in `docs/prd/`.

## PRD Quality Bar

- State the user or business problem without prescribing the implementation.
- Define measurable goals and explicit non-goals.
- Make functional and non-functional requirements testable.
- Identify assumptions, constraints, dependencies, and unresolved questions.
- Define rollout and adoption measures before implementation starts.

For example, a PRD for a new assessment should name the intended users, the
outcome being measured, the supported RBAC roles, and the success metric. It
should not select the API route or Cosmos DB container design.

## When to Write a Technical Specification

Write a technical specification when implementation choices, interfaces, data
contracts, or operational risk need explicit design review. Typical triggers
include:

- a new API, service, or external integration;
- an assessment schema or persistence change;
- authentication, authorization, privacy, or reliability-sensitive behavior;
- a migration with compatibility requirements; or
- a staged rollout that needs a tested rollback path.

Use the [technical spec scaffold](documentation-heading-scaffolds.md#technical-spec-scaffold)
and store the result in `docs/spec/`.

## Technical Specification Quality Bar

- Show component interactions and trust boundaries.
- Define data, API, and compatibility contracts precisely.
- Explain authorization checks and sensitive-data handling.
- Identify failure modes, recovery behavior, and observability signals.
- Map each risk to a mitigation and a validation step.
- Define implementation order, rollout gates, and rollback conditions.

For example, a specification for assessment persistence should describe the API
contract, Cosmos DB access through identity-based RBAC, local fallback behavior,
schema compatibility, tests, telemetry, and rollback conditions.

## PRD and Specification Traceability

Keep these links explicit in both documents:

| From | To |
|------|----|
| PRD requirement | Technical specification section and acceptance test |
| PRD success metric | Telemetry event, query, or report owner |
| Specification risk | Mitigation owner and validation evidence |
| Rollout gate | Observable pass/fail criterion and rollback action |

Link related ADRs from `docs/adr/` when the specification depends on an accepted
architecture decision. An ADR records why a durable choice was made; a technical
specification explains how a scoped change will be implemented.

## Review Sequence

1. Review and approve the PRD before committing to implementation scope.
2. Review the technical specification against approved requirements.
3. Accept any required ADR before merging dependent implementation.
4. Keep requirement-to-test traceability current as implementation changes.
