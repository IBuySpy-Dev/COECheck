# Common UI Components Documentation

This folder contains reusable UI configuration components that can be shared across different assessment types (COECheck, GitHub Skills, etc.).

## File Structure

```
common/
├── ui/
│   ├── admin-common.json        # Common admin interface patterns
│   ├── form-common.json         # Shared form validation and structure
│   ├── help-common.json         # Common help documentation patterns
│   ├── login-common.json        # Authentication and security components
│   ├── navigation-common.json   # Navigation structure and accessibility
│   ├── print-common.json        # Print layout and formatting standards
│   └── theme-common.json        # Design system and styling constants
```

## Usage Pattern

Assessment-specific UI files should extend common components using this pattern:

```javascript
// In assessment-specific UI file (e.g., coecheck/ui/login-ui.json)
{
  "extends": "/common/ui/login-common.json",
  "title": "Sign In to COECheck",
  "branding": {
    "logo": "/images/coe-logo.png",
    "title": "COECheck"
  },
  "welcome_message": {
    "title": "Welcome to COECheck",
    "content": ["Assessment-specific welcome content"]
  }
  // Common authentication, security, footer, etc. inherited
}
```

## Common Components

### 1. **login-common.json**
- Azure AD authentication structure
- Security notices and privacy information
- System requirements
- Error handling patterns
- Accessibility features

### 2. **navigation-common.json**
- Standard navigation structure (primary/secondary)
- Breadcrumbs configuration
- User profile dropdown
- Mobile responsiveness
- Accessibility compliance

### 3. **admin-common.json**
- Dashboard widget templates
- User management patterns
- Assessment management actions
- Permission systems
- Export functionality

### 4. **print-common.json**
- A4 print layout specifications
- Header/footer templates
- Typography standards
- Page break controls
- Color schemes for print

### 5. **form-common.json**
- Standard form validation patterns
- Common field types and structures
- Privacy consent templates
- Button configurations
- Error message standards

### 6. **help-common.json**
- Help section structure
- FAQ patterns
- Scoring guides
- Learning resource categories
- Support contact information

### 7. **theme-common.json**
- Microsoft design system colors
- Typography scale
- Component styling
- Breakpoints
- Accessibility standards

## Implementation Strategy

### Phase 1: Create Common Base
✅ **COMPLETED** - Common components extracted and documented

### Phase 2: Refactor Existing Assessments
Update existing assessment UI files to extend common components:

1. **COECheck Assessment**
   - Modify existing UI files to use `"extends": "/common/ui/{component}-common.json"`
   - Keep assessment-specific branding and content
   - Remove duplicated common functionality

2. **GitHub Skills Assessment**  
   - Update recently created UI files to extend common components
   - Maintain GitHub-specific branding and content
   - Leverage common authentication, navigation, and print layouts

### Phase 3: Benefits Realized
- **Consistency**: All assessments use the same UI patterns
- **Maintainability**: Common changes update all assessments
- **Efficiency**: New assessments require minimal UI configuration
- **Accessibility**: Centralized accessibility standards
- **Branding**: Easy to maintain Microsoft design system compliance

## File Size Reduction

By consolidating common patterns:
- **Before**: ~2.5KB average per UI file × 13 files × 2 assessments = ~65KB total
- **After**: ~1KB assessment-specific + 15KB common base = ~41KB total
- **Savings**: ~37% reduction in configuration size and maintenance

## Next Steps

1. Update assessment routing to support the `extends` pattern
2. Implement UI inheritance logic in the Dynamic UI system
3. Refactor existing UI files to use common components
4. Create documentation for adding new assessment types
5. Add validation to ensure consistency across assessments

This common component system enables scalable assessment management while maintaining consistency and reducing duplication across the COECheck platform.
