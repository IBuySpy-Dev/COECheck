# Model Optimization

Use the lowest-cost model tier that can reliably complete and verify the task. Model names change over time; the capabilities and escalation signals below are the stable routing contract.

## Tier Matrix

| Tier | Best fit | NextRung examples | Avoid when |
|---|---|---|---|
| Fast | Discovery, formatting, status checks, deterministic edits | Locate a React component, inspect an issue, update a version, summarize test output | The task requires architectural judgment or ambiguous debugging |
| Code | Scoped implementation and refactoring | Add an Express route, update a MUI component, write Jest or Playwright tests | The change crosses trust boundaries or requires a platform decision |
| Reasoning | Planning, review, diagnosis, and multi-file coordination | Diagnose an auth regression, review Terraform changes, plan a Cosmos data migration | The task is a mechanical edit with explicit acceptance criteria |
| Premium | High-risk architecture, security, compliance, and irreversible decisions | Change the Entra authentication model, redesign production data boundaries, assess a broad Azure security change | A cheaper tier can produce and verify the same result |

Current model names for each tier are maintained in `.github/instructions/basecoat-50-security-token-economics.instructions.md`.

## Default Routing

1. Start with Fast for repository discovery and issue or PR bookkeeping.
2. Use Code for implementation after the owning path and a falsifiable check are known.
3. Use Reasoning when requirements are ambiguous, failures span components, or review needs tradeoff analysis.
4. Use Premium only when the decision has a high blast radius, involves security or compliance judgment, or remains ambiguous after targeted investigation.

For this repository, keep work inside the owning surface whenever possible:

| Surface | Typical tier | Required evidence |
|---|---|---|
| React 19 and MUI UI | Code | Focused Vitest test, type check, or production build |
| Express routes and services | Code | Focused Jest test or API behavior check |
| Cosmos DB access and managed identity | Reasoning, then Code | Unit or integration test using synthetic configuration; no keys or live identifiers |
| Terraform and GitHub Actions | Reasoning | Format or validate output plus security and deployment review |
| Architecture, authentication, and authorization | Premium when cross-cutting | Written tradeoffs, threat or risk review, and explicit validation plan |
| Documentation and dependency updates | Fast or Code | Link/path check, build, or runtime compatibility probe |

## Escalation Signals

Move up one tier when any of these conditions is present:

- The task crosses frontend, backend, data, and infrastructure ownership boundaries.
- Competing designs have materially different security, reliability, or migration consequences.
- Available evidence conflicts or the failure cannot be localized after one targeted investigation.
- The change affects Entra ID, RBAC, managed identity, secrets, production data, or deployment rollback.
- A public contract, schema, or irreversible platform decision is changing.

Do not escalate merely because a test failed. First inspect the narrow failure, revise the local hypothesis, and rerun the focused check.

## Cost Controls

- Reuse session context and repository memory before reading files again.
- Give subagents bounded questions, exact paths, and expected output.
- Use one specialist for a single-domain task; reserve orchestration for independent parallel work.
- Stop loading context once the controlling code path and validation check are known.
- Record why a Premium model is needed and what decision it will resolve.
- Return to a lower tier after the high-risk decision is made.

## Configuration Pattern

Consumer repositories should route by capability rather than pinning every task to a model name. Keep the tier recommendation in agent metadata or instructions, and allow an operator override for unusual risk or latency requirements. Never place credentials, Azure identifiers, or customer data in model configuration or prompts.

## Review Checklist

- Is the selected tier justified by task complexity and blast radius?
- Can a cheaper tier complete the task with the same verification evidence?
- Are escalation and de-escalation conditions explicit?
- Is context limited to the files, diffs, and runtime facts needed for the decision?
- Does the output include executable or inspectable verification evidence?
