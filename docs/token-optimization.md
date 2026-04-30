# Token Optimization & Context Handling

Strategies for managing token budgets, compressing context, and handing off state between agents in a multi-agent system.

---

## 1. Context Window Management Strategies

Every model has a finite context window. Treating it as unlimited leads to degraded output quality, truncated responses, and wasted spend.

### Know Your Limits

| Model | Context Window | Effective Limit | Notes |
|-------|---------------|-----------------|-------|
| claude-opus-4.6 | 200K tokens | ~160K usable | Reserve 20% for output generation |
| claude-sonnet-4.6 | 200K tokens | ~160K usable | Same reservation applies |
| gpt-5.3-codex | 200K tokens | ~160K usable | Code-optimized; large inputs degrade non-code reasoning |
| claude-haiku-4.5 | 200K tokens | ~160K usable | Fast but quality drops sharply past ~80K input |
| gpt-5.4-mini | 128K tokens | ~100K usable | Budget model; keep inputs under 60K for reliable output |

**Rule of thumb:** Reserve 20% of the context window for output.

### Layered Context Loading

Load context in priority order:

1. **System instructions** — governance rules, role definition (~1–2K tokens)
2. **Task-specific instructions** — the immediate objective (~0.5–1K tokens)
3. **Critical reference files** — only files the agent must read to complete the task
4. **Supporting context** — examples, history, related docs (load only if budget remains)

Stop loading when you reach 60% of the effective limit.

---

## 2. Token Budget Allocation per Agent Role

| Agent Role | Model Tier | Recommended Input Budget | Max Output Budget | Rationale |
|------------|-----------|--------------------------|-------------------|-----------|
| architect | Premium | 80K | 40K | Deep reasoning needs room for chain-of-thought |
| security_analyst | Premium | 80K | 40K | Must analyze full code paths without truncation |
| reviewer / code-review | Reasoning | 60K | 20K | Diffs + context; output is structured comments |
| backend-dev / frontend-dev | Code | 60K | 40K | Code generation needs generous output budget |
| sprint-planner | Reasoning | 40K | 20K | Structured decomposition, not large inputs |
| merge-coordinator | Fast | 20K | 10K | Small diffs, merge commands, status checks |
| config-auditor | Fast | 30K | 5K | Scan-and-report; output is a short checklist |

---

## 3. Prompt Compression Techniques

### Summarization

Replace large blocks with concise summaries. Use a fast-tier model to generate summaries before passing to a higher-tier model.

### Selective Inclusion

| Agent Task | Include | Exclude |
|-----------|---------|---------|
| Code review | Changed files, diff hunks, test results | Unrelated source files, full history |
| Architecture | Interface definitions, dependency graph | Implementation bodies, test fixtures |
| Security scan | Auth code, input handling, config | UI components, styling, docs |
| Sprint planning | Issue list, velocity data, blockers | Source code, CI logs |

### Truncation with Markers

```
[FILE: src/auth/jwt.ts — 340 lines, showing lines 1-50 and 280-340]
[TRUNCATED: lines 51-279 contain helper functions — request full file if needed]
```

### Reference by Pointer

Instead of inlining large files, reference them by path.

---

## 4. Context Handoff Between Agents

### Handoff Template

```markdown
## Agent Handoff: {source-role} → {target-role}

### Completed
- {what was done, 1-2 lines each}

### Artifacts
- `path/to/file.ts` — {what it contains}

### Decisions Made
- {decision}: {rationale in one line}

### Open Items
- {anything the next agent must address}

### Context Files Needed
- {only files the next agent should load}
```

**Target size:** 500–1,500 tokens.

---

## 5. Caching Strategies

### System Prompt Caching

Structure prompts so the stable prefix stays constant:

```
[CACHED — identical across all calls for this agent role]
  System instructions
  Role definition

[VARIABLE — changes per invocation]
  Task-specific context
  File contents
```

---

## 6. Instruction File Sizing

| File Type | Target Size | Max Size | Tokens (est.) |
|-----------|-------------|----------|---------------|
| `.instructions.md` | 1–3 KB | 5 KB | ~500–1,500 |
| `.agent.md` | 2–4 KB | 6 KB | ~800–2,000 |
| Governance instructions | 3–5 KB | 8 KB | ~1,200–2,500 |

---

## Related References

- [`docs/MODEL_OPTIMIZATION.md`](MODEL_OPTIMIZATION.md) — Model tier matrix and cost considerations
- [`.github/instructions/governance.instructions.md`](/.github/instructions/governance.instructions.md) — Section 10: Token and Model Awareness
