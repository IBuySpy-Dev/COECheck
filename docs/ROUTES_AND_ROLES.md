# NextRung Application Routes and Role Requirements

## Overview
This document lists all routes in the NextRung application and their minimum required roles for access.The application uses Azure AD app roles for authorization:

- **Assessment.Admin** - Full administrative access
- **Assessment.Contributor** - Can create and edit assessments  
- **Assessment.Reader** - Can view assessments and data

## Role Hierarchy
- `Assessment.Admin` inherits all `Assessment.Contributor` permissions
- `Assessment.Contributor` inherits all `Assessment.Reader` permissions

---

## API Versioning

All API endpoints are served under a versioned prefix. The current (and only) version is **v1**.

### Base URL

All requests should use the `/api/v1/` prefix:

```
GET /api/v1/assessments
POST /api/v1/assessments
GET /api/v1/version
```

### Backward Compatibility (Deprecated)

Unversioned `/api/*` requests are automatically redirected to `/api/v1/*`:
- **GET/HEAD** requests receive a `302` redirect
- **POST/PUT/DELETE** requests receive a `307` redirect (preserves HTTP method)

> ⚠️ **Deprecated**: Unversioned `/api/*` access is deprecated and will be removed in a future release. Migrate all clients to use the `/api/v1/` prefix.

Redirected responses include a `Deprecation` header indicating the deprecation status.

### Response Headers

| Header | Description |
|--------|-------------|
| `X-API-Version` | Indicates the API version serving the request (e.g., `1`) |
| `Deprecation` | Present on redirected unversioned calls; signals deprecated usage |

### Version Endpoint

```
GET /api/v1/version
```

Returns version metadata (no authentication required):

```json
{
  "version": 1,
  "supported": [1],
  "deprecated": [],
  "latest": 1
}
```

### Future Versions

Future API versions will be mounted at `/api/v2/`, `/api/v3/`, etc. Unsupported version prefixes (e.g., `/api/v99/`) return a `404` with a list of supported versions.

---

## Frontend Routes (Legacy AngularJS — deprecated, kept for Docker fallback)

| Route | Template | Controller | Min Role Required | Description |
|-------|----------|------------|------------------|-------------|
| `/` | home.html | HomeController | Any Authenticated User | Home page |
| `/login` | login.html | LoginController | None | Login page |
| `/assessments/new` | new-assessment.html | NewAssessmentController | Assessment.Contributor | Create new assessment |
| `/assessments/new/:assessmentKey` | new-assessment.html | NewAssessmentController | Assessment.Contributor | Deep link: pre-select assessment type by id, slug, or normalized title |
| `/assessments/:id` | assessment-review.html | AssessmentReviewController | Assessment.Reader | View assessment details |
| `/assessments/:id/print` | assessment-print.html | AssessmentPrintController | Assessment.Reader | Print assessment |
| `/admin` | admin.html | AdminController | Assessment.Admin | Admin dashboard |
| `/admin/assessment-types` | assessment-types.html | AssessmentTypesController | Assessment.Admin | Manage assessment types |
| `/dashboard` | assessment-dashboard.html | AssessmentDashboardController | Assessment.Reader | Assessment dashboard |
| `/help` | help.html | HelpController | Assessment.Reader | Help documentation |
| `/unauthorized` | Static template | None | None | Access denied page |

---

## Backend API Routes

### Assessment Routes (`/api/assessments`)
| Method | Route | Min Role Required | Middleware | Description |
|--------|-------|------------------|------------|-------------|
| GET | `/api/assessments` | Authentication Required | `authenticate` | List all assessments |
| GET | `/api/assessments/:id` | Authentication Required | `authenticate` | Get specific assessment |
| POST | `/api/assessments/my` | Authentication Required | `authenticate` | Get current user's assessments |
| POST | `/api/assessments` | Assessment.Contributor | `authenticate` | Create new assessment |
| DELETE | `/api/assessments/:id` | Assessment.Admin | `authenticate` | Delete assessment |

### Assessment Types Routes (`/api/assessment-types`)
| Method | Route | Min Role Required | Middleware | Description |
|--------|-------|------------------|------------|-------------|
| GET | `/api/assessment-types` | None (Public) | None | List assessment types |
| GET | `/api/assessment-types/available` | None (Public) | None | Get available types |
| GET | `/api/assessment-types/default` | None (Public) | None | Get default type |
| GET | `/api/assessment-types/:typeKey` | Authentication Required | `authenticate` | Get specific type |
| POST | `/api/assessment-types` | Assessment.Admin | `requireAdmin` | Create assessment type |
| PUT | `/api/assessment-types/:typeKey` | Assessment.Admin | `authenticate`, `requireAdmin` | Update assessment type |
| PUT | `/api/assessment-types/:id/set-default` | Assessment.Admin | `requireAdmin` | Set default type |
| POST | `/api/assessment-types/:typeKey/publish` | Assessment.Admin | `authenticate`, `requireAdmin` | Publish type |
| GET | `/api/assessment-types/:typeKey/analytics` | Assessment.Admin | `authenticate`, `requireAdmin` | View analytics |

### Assessment Instances Routes (`/api/assessment-instances`)
| Method | Route | Min Role Required | Middleware | Description |
|--------|-------|------------------|------------|-------------|
| GET | `/api/assessment-instances` | Authentication Required | `authenticate` | Get user's instances |
| GET | `/api/assessment-instances/:id` | Authentication Required | `authenticate` | Get specific instance |
| POST | `/api/assessment-instances` | Assessment.Contributor | `authenticate` | Create instance |
| PUT | `/api/assessment-instances/:id` | Assessment.Contributor | `authenticate` | Update instance |
| DELETE | `/api/assessment-instances/:id` | Assessment.Admin | `authenticate` | Delete instance |
| POST | `/api/assessment-instances/:id/submit` | Assessment.Contributor | `authenticate` | Submit instance |

### Schema Routes (`/api/schema`)
| Method | Route | Min Role Required | Middleware | Description |
|--------|-------|------------------|------------|-------------|
| GET | `/api/schema` | Authentication Required | `authenticate` | Get default schema |
| GET | `/api/schema/:assessmentType` | Authentication Required | `authenticate` | Get type-specific schema |

### User Information Routes (`/api/user`)
| Method | Route | Min Role Required | Middleware | Description |
|--------|-------|------------------|------------|-------------|
| GET | `/api/user` | Authentication Required | `authenticate` | Get current user info with roles |

### UI Configuration Routes (`/api/ui`)
| Method | Route | Min Role Required | Middleware | Description |
|--------|-------|------------------|------------|-------------|
| GET | `/api/ui/:pageKey` | None (Public) | None | Get page UI configuration |
| POST | `/api/ui/:pageKey` | Assessment.Admin | `authenticate` | Create UI configuration |
| PUT | `/api/ui/:pageKey` | Assessment.Admin | `authenticate` | Update UI configuration |

### Environment Routes (`/api/environment`)
| Method | Route | Min Role Required | Middleware | Description |
|--------|-------|------------------|------------|-------------|
| GET | `/api/environment` | None (Public) | None | Get environment info |

### Documentation Routes (`/api/documentation`)
| Method | Route | Min Role Required | Middleware | Description |
|--------|-------|------------------|------------|-------------|
| GET | `/api/documentation` | None (Public) | None | Get documentation |
| GET | `/api/documentation/help` | None (Public) | None | Get help content |

### Test/Debug Routes
| Method | Route | Min Role Required | Middleware | Description |
|--------|-------|------------------|------------|-------------|
| GET | `/api/test/rbac` | None (Public) | None | RBAC testing endpoint |
| GET | `/api/cdn` | None (Public) | None | CDN diagnostics |
| GET | `/api/debug/*` | Conditional Auth | `conditionalAuth` | Debug endpoints |
| GET | `/test/msal-rbac` | None (Public) | None | MSAL/RBAC test page |
| GET | `/debug-rbac` | None (Public) | None | RBAC debug console |

### OBO (On-Behalf-Of) Routes (`/api/user-obo`)
| Method | Route | Min Role Required | Middleware | Description |
|--------|-------|------------------|------------|-------------|
| GET | `/api/user-obo/*` | Authentication Required | Built-in OBO auth | Microsoft Graph integration |

---

## Development vs Production Mode Differences

### Development Mode (`NODE_ENV=development`)
- Uses simplified routes without authentication
- Mock user data provided via `dev-routes.js`
- All endpoints accessible without role validation
- Mock user switching available via `/api/dev/users` and `/api/dev/switch-user`

### Production Mode (`NODE_ENV=production` or `NODE_ENV=production_local`)
- Full authentication and authorization enforced
- Azure AD integration with real user roles
- Role-based access control strictly enforced
- OBO flow for Microsoft Graph integration

---

## Permission Matrix

| Action | Reader | Contributor | Admin |
|--------|--------|-------------|-------|
| View assessments | ✅ | ✅ | ✅ |
| View dashboard | ✅ | ✅ | ✅ |
| View help | ✅ | ✅ | ✅ |
| Create assessments | ❌ | ✅ | ✅ |
| Edit assessments | ❌ | ✅ | ✅ |
| Submit assessments | ❌ | ✅ | ✅ |
| Delete assessments | ❌ | ❌ | ✅ |
| Manage assessment types | ❌ | ❌ | ✅ |
| Manage users | ❌ | ❌ | ✅ |
| View analytics | ❌ | ❌ | ✅ |
| Export data | ❌ | ✅ | ✅ |
| Access admin panel | ❌ | ❌ | ✅ |

---

## Security Notes

1. **Conditional Authentication**: Debug routes use conditional authentication that bypasses auth in development mode
2. **Role Inheritance**: Higher-level roles inherit permissions from lower-level roles
3. **Fallback Handling**: RBAC service defaults to `Assessment.Reader` role when no roles are found
4. **Environment-Aware**: Authorization behavior changes based on `NODE_ENV` setting
5. **Token-Based**: Production mode uses Azure AD Bearer tokens for authentication
6. **OBO Flow**: Microsoft Graph integration uses On-Behalf-Of flow for secure API access

---

## Deep Link New Assessment Route

The route `/assessments/new/:assessmentKey` enables directly opening the New Assessment page with a specific assessment type pre-selected. Resolution order for `:assessmentKey`:

1. Exact match to assessment type `id`
2. Case-insensitive match to normalized title (alphanumeric + dashes, spaces collapsed)
3. Case-insensitive match to existing `slug`

If a match is found the controller automatically invokes the same selection logic as a manual user click (`performAssessmentTypeSwitch`). Invalid or non-matching keys gracefully fall back to the standard unselected state with no errors.

Examples:

- `/assessments/new/coecheck-foundation` (slug)
- `/assessments/new/COECHECK-FOUNDATION` (case-insensitive slug)
- `/assessments/new/12345` (id)
- `/assessments/new/Coecheck%20Foundation` (title form)

No additional permissions are required beyond the existing `Assessment.Contributor` role needed for creating assessments.

---

## Authentication Middleware Stack

1. **`authenticate`**: Validates Azure AD Bearer token
2. **`requireAdmin`**: Ensures user has `Assessment.Admin` role
3. **`requireContributor`**: Ensures user has `Assessment.Contributor` or `Assessment.Admin` role
4. **`requireReader`**: Ensures user has any valid application role
5. **`conditionalAuth`**: Applies authentication only in production modes
