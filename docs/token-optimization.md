# Token Optimization

Treat context as a bounded working set. Load the smallest amount of trustworthy information that identifies the owning code path, supports one falsifiable hypothesis, and defines a check that can disprove it.

## Context Loading Order

1. Read the user request, applicable repository instructions, and existing session or repository memory.
2. Start from the named issue, PR, file, symbol, failing command, or behavior.
3. Search for the owning implementation and one nearby test or call site.
4. Read only the relevant sections needed to choose a small edit and focused check.
5. Expand one dependency boundary at a time only when current evidence is ambiguous.

For NextRung, prefer these boundaries:

| Work | Initial context |
|---|---|
| React UI | Component, theme token or state owner, and focused test |
| Express API | Route, middleware or service called by the route, and focused Jest test |
| Cosmos DB | Repository or connection manager method, its caller, and fallback behavior |
| Terraform | Root call site, touched module inputs and outputs, and validation command |
| GitHub Actions | Trigger, permissions, changed job, and referenced script |

## Compression

Summarize large evidence sets before continuing or handing work to another agent. Preserve:

- Current objective and issue or PR number.
- Exact files and symbols that control behavior.
- Current hypothesis and evidence that supports or contradicts it.
- Changes already made.
- Commands run and their material results.
- Remaining blockers and the next discriminating action.

Omit repeated logs, full dependency trees, generated output, and unrelated repository history. Never compress away failed checks, security constraints, or user-owned changes.

## Reuse And Caching

- Reuse unchanged file content already present in the session.
- Store verified repository conventions and commands in repository memory, without secrets or environment-specific identifiers.
- Invalidate a cached fact when the branch, dependency lockfile, generated artifact, or relevant file changes.
- Re-read only the changed hunk or missing section after an edit; rely on the patch result for unchanged context.
- Prefer structured package manifests, lockfiles, schemas, and command output over prose recollection.

## Token Budgets

| Task class | Working-set guideline | Expansion rule |
|---|---|---|
| Routine | Instructions plus one owning file and one check | Expand only if the check fails ambiguously |
| Familiar | Owning file, nearby test or caller, and one dependency boundary | Expand one boundary after evidence changes the hypothesis |
| Novel | Short discovery pass, explicit plan, and scoped reads per phase | Summarize at each phase boundary before loading more |

Turn counts are soft limits, not a reason to skip validation. If progress stalls, change the hypothesis or tool rather than repeatedly loading more context.

## Tool Discipline

- Prefer exact text, symbol, and file searches over broad directory reads.
- Run independent searches or reads in parallel.
- Use executable checks before broad analysis when a failing command is available.
- Send subagents a bounded task with exact deliverables; do not send an entire repository by default.
- Filter command output to the lines needed for the decision, while retaining failures and exit status.

## Security Boundaries

Do not load or reproduce `.env` files, Terraform state, `terraform.tfvars`, `backend.hcl`, credentials, tokens, customer data, Azure identifiers, resource names, or private endpoints. Use placeholders and synthetic configuration in probes and tests. Redact sensitive values before summaries, handoffs, comments, issues, or PR descriptions.

## Completion Check

Before finishing, confirm that the working context contains:

- The requested outcome and acceptance criteria.
- The exact changed files.
- Focused validation evidence and any residual risk.
- A concise handoff if another agent owns merge, deployment, or build recovery.

Discard temporary exploration detail after these facts are captured.