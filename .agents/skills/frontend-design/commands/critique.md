---
name: critique
category: diagnostic
leads-to: [polish, distill, bolder, quieter, typeset, arrange]
---

# /critique — UX & Design Effectiveness Review

Evaluate design effectiveness from a UX perspective. Assess visual hierarchy, information architecture, emotional resonance, and overall design quality with actionable feedback.

## Prerequisites

1. Read `.impeccable.md` for project design context
2. Read `SKILL.md` for design principles and anti-patterns

## Workflow

### 1. Gather Context
- Read the theme/token system to understand design intent
- Examine layout structure (sidebar, navbar, content areas)
- Review each page's visual composition
- Check component usage patterns

### 2. Evaluate Against Impeccable Principles

**Visual Hierarchy**
- Is there a clear reading order?
- Do headings, body text, and labels create distinct levels?
- Are primary actions visually dominant?

**Information Architecture**
- Is navigation intuitive?
- Are related items grouped logically?
- Can users find what they need in ≤3 clicks?

**Emotional Resonance**
- Does the interface match the brand personality (from `.impeccable.md`)?
- Does it feel professional, trustworthy, modern?
- Are there moments of delight or is it purely functional?

**Layout & Composition**
- Cards-in-cards? (Anti-pattern)
- Same spacing everywhere? (Anti-pattern)
- Everything centered? (Anti-pattern)
- Identical card grids repeated? (Anti-pattern)

**Typography**
- Are overused fonts in play (Inter, Roboto, Arial)?
- Is there sufficient weight/size variation?
- Does the type scale create rhythm?

**Color**
- Pure black/white used? (Anti-pattern)
- Gray text on colored backgrounds?
- AI color palette (cyan-on-dark, purple gradients)?
- Cohesive palette or scattered colors?

### 3. Output Format

Rate each category 1-5 and provide specific, actionable feedback:

```markdown
# Design Critique — [App/Page Name]

## Overall Score: X/5

### Visual Hierarchy: X/5
- What works: ...
- What doesn't: ...
- Recommendation: ...

### [Category]: X/5
...

## Critical Issues (fix immediately)
1. ...

## Moderate Issues (fix soon)
1. ...

## Quick Wins
1. ...
```

### 4. Follow-up
Based on critique findings, suggest:
- Spacing/layout issues → `/arrange`
- Typography issues → `/typeset`
- Too bland → `/bolder`
- Too noisy → `/quieter` or `/distill`
- Pre-ship quality → `/polish`
