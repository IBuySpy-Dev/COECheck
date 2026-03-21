---
name: onboard
category: enhancement
combines-with: [clarify, delight]
---

# /onboard — Onboarding & Empty States

Design or improve onboarding flows, empty states, and first-time user experiences. Help users get started successfully and understand value quickly.

## Prerequisites

1. Read `.impeccable.md` for target audience and use cases
2. Read [interaction reference](../reference/interaction-design.md) for progressive disclosure patterns

## Workflow

### 1. Map the First-Time Experience
- What does a brand-new user see?
- What's their first action?
- How many steps to first value?
- What might confuse them?

### 2. Empty States

Every empty state should answer three questions:
1. **What is this?** — Explain the purpose of this section
2. **Why is it empty?** — Context for the current state
3. **What should I do?** — Clear call-to-action

**Patterns:**
```
[Illustration/Icon]
[Headline: What this section is for]
[Description: Why it's empty + what value it provides]
[CTA Button: Primary action to populate it]
```

**Anti-patterns:**
- ❌ "No data found" (unhelpful)
- ❌ "Nothing here yet" (no guidance)
- ❌ Empty table with just headers (confusing)
- ❌ Blank white space (broken-looking)

### 3. Onboarding Flows

**Progressive Disclosure**
- Show essentials first, advanced later
- Don't front-load configuration
- Let users explore, don't force a tour

**Contextual Guidance**
- Tooltips on first encounter (dismissible)
- Inline hints near relevant UI
- Sample data that demonstrates features
- Checklists for setup completion

**Welcome Experience**
- Brief value proposition (1 sentence)
- 2-3 key actions to get started
- Skip option for experienced users
- Progress indicator if multi-step

### 4. Verify
- Test as a completely new user (no data, no history)
- Every section has a meaningful empty state
- First-time flow is ≤3 steps to value
- Returning users aren't re-shown onboarding

## Combines With
- `/clarify` — Better copy in onboarding flows
- `/delight` — Make first experience memorable
