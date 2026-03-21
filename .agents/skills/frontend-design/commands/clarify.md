---
name: clarify
category: adaptation
combines-with: [normalize, adapt]
---

# /clarify — Improve UX Copy

Improve unclear UX copy, error messages, microcopy, labels, and instructions. Make interfaces easier to understand and use. Every word should earn its place.

## Prerequisites

1. Read `.impeccable.md` for brand tone and target audience

## Workflow

### 1. Audit All Copy
Scan for:
- Page titles and headings
- Button labels and CTAs
- Form labels and placeholders
- Error messages
- Empty state messages
- Tooltip text
- Navigation labels
- Confirmation dialogs
- Success/failure notifications

### 2. Apply UX Writing Principles
→ *Consult [ux-writing reference](../reference/ux-writing.md)*

- **Be concise**: Cut unnecessary words
- **Be specific**: "Save assessment" not "Submit"
- **Be human**: "Something went wrong" not "Error 500"
- **Be actionable**: Tell users what to do next
- **Be consistent**: Same action = same label everywhere

### 3. Fix Common Issues
- Placeholder text that disappears (use labels instead)
- Generic "Submit" buttons (use specific verbs)
- Technical jargon in user-facing text
- Double negatives ("Don't you not want to…")
- Passive voice in instructions
- Redundant text (heading restates what's visible)

### 4. Error Messages
Transform: `"Error: Invalid input"` → `"Please enter a valid email address"`
Pattern: `[What happened] + [What to do about it]`

### 5. Microcopy Audit
- Confirmation dialogs: Clear consequence + action labels
- Loading states: Set expectations ("Loading your assessments…")
- Success states: Confirm what happened + what's next

## Output
Make copy changes directly in component files. Show before/after for significant changes.
