# New Assessment Template

This is a complete template for creating new assessment types in COECheck. 

## Instructions

1. Copy this entire `NEW_ASSESSMENT_TEMPLATE` directory
2. Rename it to your assessment name (e.g., `myskills`)
3. Replace all placeholder values:
   - `{ASSESSMENT_NAME}` with your assessment name
   - `{SKILL_AREA}` with your skill area description
4. Customize all files with your specific content
5. Test your assessment thoroughly
6. Delete this README.md file when done

## Complete File Structure (12 UI Files + Schema + Data)

### Required UI Files to Customize:
- `ui/admin-ui.json` - Administrative dashboard and management
- `ui/assessment-print-ui.json` - Print-friendly results format
- `ui/assessment-review-ui.json` - Review and retake interface
- `ui/assessment-ui.json` - Main assessment taking interface
- `ui/help-ui.json` - Help documentation and support
- `ui/home-ui.json` - Dashboard and landing page
- `ui/login-ui.json` - Authentication interface
- `ui/login-ui-refactored.json` - Streamlined login with common components
- `ui/new-assessment-ui.json` - Assessment creation form
- `ui/results-ui.json` - Results display and recommendations
- `ui/topnav-ui.json` - Top navigation bar
- `ui/ui_definitions.json` - Page definitions and routing

### Required Schema and Data:
- `schemas/schema.json` - Main assessment schema with skill levels
- `data/template_goals.md` - Learning goals and objectives (optional)

## Next Steps

After copying and customizing:
1. Test in development environment
2. Review with stakeholders
3. Commit to repository
4. Deploy to production

See `ASSESSMENT_CREATION_GUIDE.md` for detailed instructions.
