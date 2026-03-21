---
name: teach-impeccable
category: system
---

# /teach-impeccable — Project Context Setup

One-time setup that gathers design context for the project and saves it to `.impeccable.md` at the project root. Run once to establish persistent design guidelines that all other commands reference.

## When to Run
- First time using Impeccable on a project
- When project direction changes significantly
- When brand identity is updated

## Workflow

### 1. Gather Context (ask the user)

**Required:**
- **Target audience**: Who uses this product and in what context?
- **Use cases**: What jobs are they trying to get done?
- **Brand personality/tone**: How should the interface feel?

**Recommended:**
- **Aesthetic direction**: What style are you going for? (e.g., refined utilitarian, playful, editorial)
- **Reference sites**: Any existing designs you admire?
- **Anti-patterns**: Anything you specifically want to avoid?
- **Technical constraints**: Framework, browser support, accessibility requirements?

### 2. Generate `.impeccable.md`

Create a structured context file at the project root:

```markdown
# Design Context — [Project Name]

## Target Audience
[Who uses this and in what context]

## Use Cases
[Primary jobs to be done]

## Brand Personality
[3-5 adjectives + explanation]

## Aesthetic Direction
[Style description with rationale]

## Technical Constraints
[Framework, browser support, a11y, etc.]

## Anti-Patterns
[What to avoid]
```

### 3. Verify
- File saved to project root as `.impeccable.md`
- Content is specific enough to guide design decisions
- No generic placeholder text
- Committed to version control (so all contributors benefit)

## Notes
- This file is never overwritten by skill updates
- All other Impeccable commands read this file first
- Keep it updated as the project evolves
