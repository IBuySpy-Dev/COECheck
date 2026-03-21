---
name: polish
category: quality
---

# /polish — Final Quality Pass

Final quality pass before shipping. Fix alignment, spacing, consistency, and detail issues that separate good from great. This is the last command before shipping.

## Prerequisites

1. Read `.impeccable.md` for design context
2. Ideally run after `/critique` or `/audit` findings have been addressed

## Workflow

### 1. Visual Alignment Scan
- Check all text baselines align properly
- Verify icon-to-text alignment (vertical centering)
- Check button text centering within button bounds
- Ensure form labels align with inputs
- Verify list item alignment consistency

### 2. Spacing Consistency
- Adjacent sections should have consistent gaps
- Card content padding should be uniform
- Margin collapse issues resolved
- No orphaned 1-2px gaps

### 3. Typography Details
- No widows/orphans in key headings
- Consistent text truncation behavior
- Proper em-dash, en-dash usage
- Smart quotes if applicable
- `tabular-nums` on numeric content (tables, stats)

### 4. Interactive States
- All buttons have hover, focus, active, disabled states
- Focus rings visible and consistent
- Disabled states clearly communicate non-interactivity
- Loading states don't cause layout shift

### 5. Visual Consistency
- Icon sizes consistent within context
- Badge/chip styling uniform
- Divider weight and color consistent
- Empty state designs consistent

### 6. Pixel-Perfect Details
- No hairline rendering gaps
- Consistent border widths
- Shadow consistency across elevation levels
- Color consistency (no slightly-off variants)

## Output
Make all fixes directly — this is a "just fix it" command, not a report.
Show a summary of changes made.
