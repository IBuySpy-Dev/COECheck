# Agent Model Optimization Guide

Choosing the right LLM for each agent role is a cost-performance tradeoff. This guide provides a principled tier matrix so every agent runs on the model that matches its cognitive demand.

---

## Tier Matrix

| Role | Recommended Model | Tier | Rationale |
|------|------------------|------|-----------|
| architect | claude-opus-4.6 | Premium | High-stakes design decisions requiring deep, multi-step reasoning |
| security_analyst | claude-opus-4.6 | Premium | Security analysis requires thorough reasoning and cannot afford shortcuts |
| reviewer / code-review | claude-sonnet-4.6 | Reasoning | Nuanced code analysis but not premium-tier complexity |
| researcher | claude-sonnet-4.6 | Reasoning | Analysis and synthesis require good reasoning depth |
| qa / manual-test-strategy / exploratory-charter / strategy-to-automation | claude-sonnet-4.6 | Reasoning | Structured thinking, edge case identification, test design |
| backend-dev / frontend-dev / middleware-dev / data-tier / code | gpt-5.3-codex | Code | Code-optimized model tuned for generation, refactoring, and debugging |
| sprint-planner / release-manager / project-onboarding | claude-sonnet-4.6 | Reasoning | Planning and decomposition need good reasoning, not raw code output |
| new-customization | claude-sonnet-4.6 | Reasoning | Deciding between customization types requires structured reasoning |
| merge-coordinator / rollout-basecoat / config-auditor | claude-haiku-4.5 | Fast | Routine automation with well-defined steps — speed and cost matter most |

---

## Tier Definitions

### Premium — `claude-opus-4.6`

Use for tasks where a mistake is expensive or irreversible: architecture decisions, security reviews, threat modeling, compliance analysis. These tasks require deep multi-step reasoning, weighing tradeoffs, and producing output that will be trusted without a second opinion.

**Cost:** ~5× Sonnet. Use deliberately.

### Reasoning — `claude-sonnet-4.6`

The workhorse tier. Use for tasks that require genuine analysis — code review, test strategy, planning, research — but where the output will be reviewed by a human or validated by CI before it matters. Good balance of quality and cost.

**Cost:** Baseline reference tier.

### Code — `gpt-5.3-codex`

Use for code generation, refactoring, migration, and debugging. This model is specifically optimized for code tasks and outperforms general-purpose models on implementation work. Not ideal for prose-heavy analysis or strategic reasoning.

**Cost:** Comparable to Sonnet. Value comes from code-specific optimization.

### Fast — `claude-haiku-4.5` / `gpt-5.4-mini`

Use for well-defined, repetitive tasks: file scanning, config auditing, branch operations, rollout scripts, simple automation. The task should have clear inputs, deterministic steps, and easily validated output. If the agent needs to "think," it probably needs a higher tier.

**Cost:** ~10× cheaper than Sonnet. Use aggressively for routine work.

---

## When to Override the Default

Override the recommended model when:

| Situation | Override Direction | Example |
|-----------|-------------------|---------|
| Task is unusually complex for the role | ↑ Upgrade one tier | A backend-dev task involving a complex distributed transaction → claude-sonnet-4.6 |
| Task is unusually simple for the role | ↓ Downgrade one tier | A code-review of a single-line typo fix → claude-haiku-4.5 |
| Output will not be human-reviewed | ↑ Upgrade one tier | Automated security scan running unattended → claude-opus-4.6 |
| Output will be heavily reviewed | ↓ Downgrade one tier | Draft PR description that a human will rewrite anyway → claude-haiku-4.5 |
| Budget is constrained | ↓ Use minimum viable tier | See the Minimum column in each agent's `## Model` section |
| Task requires cross-domain reasoning | ↑ Upgrade one tier | A backend-dev task that also requires security analysis → claude-sonnet-4.6 |

---

## Cost Considerations

Rough relative cost per million tokens (input + output blended):

| Model | Relative Cost | Best For |
|-------|--------------|----------|
| claude-opus-4.6 | 5.0× | Architecture, security, high-stakes reasoning |
| claude-sonnet-4.6 | 1.0× (baseline) | Analysis, review, planning, test strategy |
| gpt-5.3-codex | ~1.0× | Code generation, refactoring, debugging |
| claude-haiku-4.5 | 0.1× | Routine automation, scanning, simple tasks |
| gpt-5.4-mini | 0.08× | Simple automation, monitoring, formatting |

**Rule of thumb:** If 10 Haiku runs cost less than 1 Sonnet run _and_ the Haiku output is good enough, use Haiku. If a single Opus run saves you from a production incident, use Opus.

---

## Related References

- [`docs/token-optimization.md`](token-optimization.md) — Context window strategy and token budgets
- [`.github/instructions/governance.instructions.md`](/.github/instructions/governance.instructions.md) — Section 10: Token and Model Awareness
- Individual agent files in `.github/agents/` — each contains a `## Model` section
