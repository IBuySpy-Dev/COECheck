# Multi-Assessment System Implementation Guide

This guide covers the implementation and deployment of the comprehensive multi-assessment system for Milepost.

## 🎯 Overview

The multi-assessment system extends Milepost to support multiple assessment types with:
- **Terraform-based security groups** for role-based access control
- **Assessment type management** with versioning and publishing workflow
- **User dashboard** for assessment discovery and progress tracking
- **Analytics and telemetry** for usage insights
- **Admin publishing controls** with approval-free workflow

## 🏗️ Architecture Components

### 1. Infrastructure (Terraform)
```
iac/TF/modules/security/
├── entra_groups.tf          # Entra ID security groups
├── variables.tf             # Module variables (updated)
└── outputs.tf              # Group outputs
```

### 2. Database Schema
```
config/database/
└── multi-assessment-schema.json    # Cosmos DB collections design
```

### 3. Backend APIs
```
routes/
├── assessment-types.js      # Assessment type CRUD operations
└── assessment-instances.js  # User assessment instances
```

### 4. Frontend Components
```
public/app/
├── admin/assessment-types/  # Admin management interface
│   ├── assessment-types.controller.js
│   ├── assessment-types.html
│   └── assessment-types-ui.json
└── dashboard/               # User dashboard
    ├── assessment-dashboard.controller.js
    ├── assessment-dashboard.html
    └── assessment-dashboard-ui.json
```

## 🚀 Deployment Steps

### Step 1: Infrastructure Deployment

1. **Update Terraform Configuration**
   ```bash
   cd iac/TF
   terraform plan
   terraform apply
   ```

2. **Verify Entra ID Groups**
   - Groups created: `acheck_{deployment_id}_admin` and `acheck_{deployment_id}_user`
   - Deployment ID generated from resource group name (first 8 alphanumeric chars)

### Step 2: Database Setup

1. **Create Cosmos DB Collections**
   ```bash
   # Use Azure CLI or portal to create collections based on schema
   az cosmosdb sql container create \
     --account-name your-cosmos-account \
     --database-name your-database \
     --name AssessmentTypes \
     --partition-key-path "/category"
   ```

2. **Import Schema**
   - Use `config/database/multi-assessment-schema.json` as reference
   - Create all 5 collections: AssessmentTypes, AssessmentVersions, AssessmentInstances, AssessmentAnalytics, UserRoles

### Step 3: Application Deployment

1. **Deploy Application**
   ```bash
   cd app/
   # Standard deployment process
   az webapp deploy --resource-group your-rg --name your-app --src-path .
   ```

2. **Verify Routes**
   - `/api/assessment-types` - Assessment type management
   - `/api/assessment-instances` - User assessment instances
   - `/admin/assessment-types` - Admin interface
   - `/dashboard` - User dashboard

## 🔐 Security Configuration

### Entra ID Group Management

**Admin Group**: `acheck_{deployment_id}_admin`
- Full assessment type management
- Publishing controls
- Analytics access
- User role management

**User Group**: `acheck_{deployment_id}_user`
- Assessment discovery
- Taking assessments
- Progress tracking
- View own results

### Permission Matrix

| Feature | Admin | User |
|---------|-------|------|
| Create assessment types | ✅ | ❌ |
| Publish assessments | ✅ | ❌ |
| View analytics | ✅ | ❌ |
| Take assessments | ✅ | ✅ |
| View own progress | ✅ | ✅ |
| Delete own assessments | ✅ | ✅ |

## 📊 Data Model

### Assessment Types Collection
```json
{
  "id": "coe-assessment-v2",
  "name": "Centers of Excellence Assessment",
  "category": "coe",
  "description": "Evaluate organizational CoE maturity",
  "metadata": {
    "estimatedDuration": 30,
    "targetAudience": ["IT Leaders", "Business Analysts"],
    "tags": ["governance", "maturity"]
  },
  "schema": { /* assessment definition */ },
  "status": "published",
  "createdBy": "admin@company.com",
  "publishedDate": "2024-01-15T00:00:00Z"
}
```

### Assessment Instances Collection
```json
{
  "id": "instance-001",
  "assessmentTypeId": "coe-assessment-v2",
  "userId": "user@company.com",
  "groupId": "finance-team",
  "responses": { /* user answers */ },
  "progress": {
    "completedSections": ["section1", "section2"],
    "totalSections": 5,
    "percentComplete": 40
  },
  "scores": {
    "overall": 2.8,
    "categories": { "governance": 3.2, "processes": 2.4 }
  },
  "status": "in_progress"
}
```

## 🎮 User Workflows

### Admin Workflow: Publishing an Assessment

1. **Navigate to Admin Interface**
   ```
   /admin/assessment-types
   ```

2. **Create New Assessment Type**
   - Click "Add Assessment Type"
   - Fill in basic information
   - Upload or define assessment schema
   - Save as draft

3. **Test and Publish**
   - Review assessment definition
   - Test with sample data
   - Click "Publish" to make available

4. **Monitor Usage**
   - View analytics dashboard
   - Track completion rates
   - Monitor user feedback

### User Workflow: Taking an Assessment

1. **Access Dashboard**
   ```
   /dashboard
   ```

2. **Discover Assessments**
   - Browse available assessments
   - Filter by category or type
   - View estimated duration

3. **Start Assessment**
   - Click "Start Assessment"
   - Select appropriate group
   - Begin answering questions

4. **Track Progress**
   - Save progress anytime
   - Resume from dashboard
   - View completion status

5. **Review Results**
   - View scores and recommendations
   - Compare with previous assessments
   - Export or share results

## 🔧 Configuration Options

### Assessment Type Settings
```json
{
  "features": {
    "allowSaveProgress": true,
    "requireGroupSelection": true,
    "enableScoring": true,
    "allowRetakes": false,
    "showResultsImmediately": true
  },
  "scoring": {
    "method": "weighted_average",
    "scale": 4,
    "passingScore": 2.5
  },
  "notifications": {
    "sendCompletionEmail": true,
    "notifyAdminsOnCompletion": false
  }
}
```

### UI Customization
```json
{
  "branding": {
    "primaryColor": "#007cba",
    "logoUrl": "/images/logo.png",
    "customCSS": "/stylesheets/custom.css"
  },
  "layout": {
    "showProgressBar": true,
    "questionsPerPage": 5,
    "enableNavigation": true
  }
}
```

## 📈 Analytics and Reporting

### Built-in Metrics
- **Completion Rates**: Overall and per-assessment type
- **Average Scores**: Trends over time
- **User Engagement**: Session duration, return rates
- **Performance Data**: Response times, error rates

### Custom Analytics
- Extend `AssessmentAnalytics` collection
- Add custom telemetry events
- Integrate with external BI tools

## 🔄 Migration from Legacy System

### Existing Milepost Assessments
1. **Data Export**: Export current assessment data
2. **Schema Mapping**: Map to new assessment type format
3. **Import Process**: Create assessment type and import instances
4. **Validation**: Verify data integrity

### Maintaining Backward Compatibility
- Keep existing routes active during transition
- Gradual migration of user workflows
- Feature flags for new vs. old system

## 🧪 Testing Strategy

### Unit Tests
```bash
cd app/
npm test
```

### E2E Testing
```bash
npm run test:e2e
```

### Performance Testing
- Load test assessment APIs
- Monitor database performance
- Validate UI responsiveness

## 🚨 Troubleshooting

### Common Issues

**1. Entra ID Group Access**
```
Error: User not in admin group
Solution: Verify group membership in Azure AD
```

**2. Database Connection**
```
Error: Cannot connect to Cosmos DB
Solution: Check connection strings and firewall rules
```

**3. Assessment Not Loading**
```
Error: Failed to load assessment type
Solution: Verify assessment status is "published"
```

### Debugging Tools
- Application Insights for telemetry
- Cosmos DB metrics and logs
- Browser developer tools
- API response monitoring

## 📝 Best Practices

### Security
- ✅ Always validate user permissions
- ✅ Sanitize all user inputs
- ✅ Use HTTPS for all communications
- ✅ Implement rate limiting on APIs
- ✅ Log security events

### Performance
- ✅ Implement pagination for large datasets
- ✅ Use caching for static content
- ✅ Optimize database queries
- ✅ Compress API responses
- ✅ Monitor response times

### User Experience
- ✅ Provide clear progress indicators
- ✅ Implement auto-save functionality
- ✅ Ensure mobile responsiveness
- ✅ Include helpful error messages
- ✅ Support keyboard navigation

## 🔮 Future Enhancements

### Planned Features
- **Multi-language Support**: i18n for global deployment
- **Advanced Analytics**: ML-powered insights
- **API Integration**: Third-party system connections
- **Workflow Engine**: Custom approval processes
- **Mobile App**: Native mobile experience

### Extensibility
- Plugin architecture for custom assessment types
- Webhook support for external integrations
- Custom scoring algorithms
- Dynamic UI components
- Advanced role management

---

## 📞 Support

For implementation assistance or questions:
- Review this documentation
- Check existing GitHub issues
- Create new issues with detailed descriptions
- Include logs and error messages
- Specify environment details

**System Requirements:**
- Node.js 16+
- React 18+ (frontend)
- Azure Cosmos DB
- Azure Entra ID
- Modern web browser

**Compatibility:**
- Existing Milepost installations
- Azure App Service
- Azure Static Web Apps
- Docker containers
