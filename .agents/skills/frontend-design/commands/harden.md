---
name: harden
category: quality
combines-with: [optimize]
---

# /harden — Error Handling & Edge Cases

Improve interface resilience through better error handling, i18n support, text overflow handling, and edge case management. Make interfaces robust and production-ready.

## Prerequisites

1. Read `.impeccable.md` for context on target audience and use cases

## Workflow

### 1. Error Handling
- Add error boundaries around key sections
- Handle API failure states gracefully (not just console.error)
- Show user-friendly error messages (not stack traces)
- Add retry mechanisms for transient failures
- Handle timeout scenarios

### 2. Text Overflow
- Long usernames, titles, descriptions — do they truncate or wrap?
- Add `text-overflow: ellipsis` where appropriate
- Test with 1-char and 200-char inputs
- Verify tooltip on truncated text
- Check multi-line truncation (`-webkit-line-clamp`)

### 3. Empty & Edge States
- Zero items in lists/grids
- Single item (no plural/singular issues)
- Maximum items (pagination, virtualization)
- Null/undefined data fields
- Stale data / loading states

### 4. Input Validation
- Required field indicators
- Inline validation messages
- Character limits with counters
- Paste handling for formatted text
- Special characters in user input

### 5. Network Resilience
- Offline indicators
- Slow connection handling (skeleton screens)
- Concurrent request management
- Stale-while-revalidate patterns

### 6. Accessibility Edge Cases
- Screen reader announcements for dynamic content
- Focus management after modals/dialogs close
- Keyboard trap prevention
- High contrast mode compatibility

## Output
Implement hardening fixes directly. Show what edge cases were addressed.
