# COECheck – Issues to Create

Create the following GitHub issues with the titles and descriptions below.

1. title: Remove Group from Assessment Review
   body:
   - Remove the “Group” row from `assessment-review.html` details table. We no longer support groups.
   - Ensure email subject uses assessment type instead of group.
   - Verify print view mirrors this change.
   acceptance:
   - Review page shows Created, Author, Assessment Type, and Overall Score only.

2. title: Section and Overall Scores Missing/Inconsistent on Review
   body:
   - Some assessments show “No Experience (L0)” for all sections or no section scores at all.
   - Implement robust score labeling that supports both legacy (1–4) and new (0–400 normalized) scales.
   - Add safe fallbacks so empty scores render as “No Score”.
   files:
   - `public/app/assessments/review/assessment-review.controller.js`
   - `public/app/assessments/review/assessment-review.html`
   acceptance:
   - For newly created Azure SE Skills assessments, section and overall scores display with correct labels.

3. title: Replace Duplicate Action with Delete on Home List
   body:
   - Replace the “Duplicate” button in the home assessment list with a “Delete” button.
   - Wire to `AssessmentFactory.deleteAssessment` and update the UI after deletion.
   files:
   - `public/app/home/home.html`
   - `public/app/home/home.controller.js`
   acceptance:
   - Row-level delete removes the item and no longer shows a duplicate action.

4. title: Assessment Type Missing on Review Page
   body:
   - Add an “Assessment Type” row to the review details.
   - Use `assessment.assessmentType.title || assessment.assessmentType.name || assessment.assessmentTitle || type`.
   acceptance:
   - Review page shows a readable assessment type for legacy and new records.

5. title: Assessment Review Missing Content for New Schemas
   body:
   - New schemas (e.g., Azure SE Skills) use `suggestedActions` and plain URL strings for resources.
   - Update review table rendering to handle `suggestedActions` and string resources.
   acceptance:
   - Suggested actions and resources render for Azure SE Skills sections.

Note: Keep secrets out of commits. See `.github/copilot-instructions.md` for security rules.