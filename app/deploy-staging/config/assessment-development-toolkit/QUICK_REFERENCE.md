# Assessment Creation Quick Reference

## ✅ Pre-Creation Checklist

Before starting, gather:
- [ ] Assessment name and description
- [ ] List of skill categories to assess
- [ ] Target audience and skill levels
- [ ] Learning resources and documentation links

## 📁 Complete Template Structure (Updated 2025-09-13)

The `NEW_ASSESSMENT_TEMPLATE` now includes ALL 12 required UI files:

```
{assessment-name}/
├── data/
│   ├── {name}_goals.md (optional)
│   └── README.md (optional)
├── schemas/
│   └── schema.json ⭐ REQUIRED
└── ui/                      ⭐ 12 REQUIRED UI FILES
    ├── admin-ui.json                   # Administrative dashboard
    ├── assessment-print-ui.json        # Print-friendly results
    ├── assessment-review-ui.json       # Review/retake interface
    ├── assessment-ui.json              # Main assessment interface
    ├── help-ui.json                    # Help documentation
    ├── home-ui.json                    # Dashboard/landing page
    ├── login-ui.json                   # Authentication interface
    ├── login-ui-refactored.json        # Streamlined login
    ├── new-assessment-ui.json          # Assessment creation form
    ├── results-ui.json                 # Results display
    ├── topnav-ui.json                  # Top navigation
    └── ui_definitions.json             # Page definitions
```

## 🚀 Quick Start Instructions

1. **Copy Template:**
   ```bash
   cd app/config/assessment-development-toolkit/
   cp -r NEW_ASSESSMENT_TEMPLATE ../assessment-types/myskills
   ```

2. **Customize Template:**
   - Replace `{ASSESSMENT_NAME}` with your assessment name
   - Replace `{SKILL_AREA}` with your skill area description
   - Update all 12 UI files with your specific content
   - Edit `schemas/schema.json` with your skill categories

3. **Test & Deploy:**
   - Test thoroughly in development mode
   - Run `npm test` to ensure no regressions
   - Deploy to production when ready

## 🔧 Required Files Template

### 1. `schemas/schema.json`
```json
{
  "version": 1,
  "assessmentInfo": {
    "name": "Your Assessment Name",
    "description": "What this assessment measures",
    "version": "1.0",
    "category": "skills",
    "estimatedDuration": "15-20 minutes"
  },
  "values": {
    "skill_category_name": {
      "name": "Display Name",
      "description": "What this skill covers",
      "level_100": { "value": 100, "description": "...", "suggestedActions": [...], "resources": [...] },
      "level_200": { "value": 200, "description": "...", "suggestedActions": [...], "resources": [...] },
      "level_300": { "value": 300, "description": "...", "suggestedActions": [...], "resources": [...] },
      "level_400": { "value": 400, "description": "...", "suggestedActions": [...], "resources": [...] }
    }
  }
}
```

### 2. UI Files Requirements
- **new-assessment-ui.json**: Form to create new assessment
- **assessment-ui.json**: Interface for taking assessment  
- **results-ui.json**: Display assessment results
- **assessment-review-ui.json**: Review/retake interface
- **assessment-print-ui.json**: Print-friendly version

## 🎯 Skill Level Guidelines

| Level | Description | Typical Actions |
|-------|-------------|-----------------|
| **100** | Beginner - Learning basics | Training, documentation, guided practice |
| **200** | Intermediate - Guided work | Labs, mentoring, supervised projects |
| **300** | Advanced - Independent work | Customer facing, complex implementations |
| **400** | Expert - Teaching others | Architecture, training creation, optimization |

## ✅ Final Checklist

### Before Committing:
- [ ] All required files present
- [ ] JSON files are valid (use JSON validator)
- [ ] Skill categories have consistent naming
- [ ] All 4 skill levels defined for each category
- [ ] Suggested actions are specific and actionable
- [ ] Resource links are current and accessible
- [ ] UI text is professional and complete

### Testing:
- [ ] Create test assessment
- [ ] Take assessment as different user types
- [ ] Review results display
- [ ] Test print functionality
- [ ] Verify all UI flows work

## 🔗 Quick Commands

```bash
# Create directory structure
mkdir {assessment-name}/{data,schemas,ui}

# Validate JSON files
python -m json.tool schemas/schema.json
python -m json.tool ui/assessment-ui.json

# Check git status
git status
git add .
git commit -m "feat: add {assessment-name} assessment"
```

## 📚 Reference Examples

- Look at `ghskills/` for a complete working example
- Check `coecheck/` for standard structure
- Review `ASSESSMENT_CREATION_GUIDE.md` for detailed instructions

## 🆘 Common Issues

| Issue | Solution |
|-------|----------|
| Invalid JSON | Use online JSON validator |
| Missing UI text | Copy from working assessment, then customize |
| Broken skill levels | Ensure all 4 levels (100,200,300,400) exist |
| Assessment not appearing | Check file naming and directory structure |

---
*Quick reference for the full [Assessment Creation Guide](ASSESSMENT_CREATION_GUIDE.md)*
