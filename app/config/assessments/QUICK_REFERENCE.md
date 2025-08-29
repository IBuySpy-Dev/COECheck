# Assessment Creation Quick Reference

## ✅ Pre-Creation Checklist

Before starting, gather:
- [ ] Assessment name and description
- [ ] List of skill categories to assess
- [ ] Target audience and skill levels
- [ ] Learning resources and documentation links

## 📁 Required Directory Structure

```
{assessment-name}/
├── data/
│   ├── {name}_goals.md (optional)
│   └── README.md (optional)
├── schemas/
│   └── schema.json ⭐ REQUIRED
└── ui/
    ├── new-assessment-ui.json ⭐ REQUIRED
    ├── assessment-ui.json ⭐ REQUIRED
    ├── results-ui.json ⭐ REQUIRED
    ├── assessment-review-ui.json ⭐ REQUIRED
    └── assessment-print-ui.json ⭐ REQUIRED
```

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
