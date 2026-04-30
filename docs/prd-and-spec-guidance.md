# PRD and Spec Guidance

Use this guide when proposing, planning, or implementing non-trivial changes.

## When to Write a PRD

Write a PRD when a change affects user behavior, product scope, cross-team alignment, or prioritization.

Typical triggers:

- New feature or major enhancement
- Behavior change that affects existing workflows
- Cross-team dependency or handoff
- Initiative with measurable business outcomes

## PRD Template

See `docs/documentation-heading-scaffolds.md` for the full PRD scaffold.

Key sections:

| Section | Purpose |
|---------|---------|
| Problem Statement | What user pain or business gap exists |
| Goals | Measurable outcomes this change delivers |
| Non-Goals | What is explicitly out of scope |
| Functional Requirements | What the system must do |
| Success Metrics | How we measure achievement |
| Rollout Plan | How we ship and adopt |

## When to Write a Technical Spec

Write a technical spec when implementation choices, interfaces, data contracts, or operational risk need explicit design review.

Typical triggers:

- New service, API, or integration
- Data model or schema changes
- Security, compliance, or reliability-sensitive changes
- Complex migration or staged rollout

## Technical Spec Template

See `docs/documentation-heading-scaffolds.md` for the full spec scaffold.

Key sections:

| Section | Purpose |
|---------|---------|
| Architecture Overview | How components interact |
| Data Model | Schema and storage changes |
| API Contracts | Interface definitions |
| Security | Trust boundaries and mitigations |
| Testing Strategy | How correctness is verified |
| Rollout Plan | How to ship safely and roll back |

## Quality Bar

- Requirements are testable and unambiguous
- Assumptions and constraints are explicit
- Success metrics are measurable
- Security, privacy, and reliability concerns are addressed
- Rollout and rollback paths are defined before implementation starts

## PRD-Spec Traceability

Keep these links explicit:

- PRD requirement → spec section → test coverage
- PRD success metric → telemetry or report source
- Spec risk → mitigation owner and validation step

## File Locations

- PRDs: `docs/prd/`
- Technical specs: `docs/spec/`
- ADRs: `docs/adrs/`

## References

- [`docs/documentation-heading-scaffolds.md`](documentation-heading-scaffolds.md) — heading templates
- [`docs/adrs/`](adrs/) — Architecture Decision Records
