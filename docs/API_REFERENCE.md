# NextRung API Reference

> **Base URL:** `/api/v1`
> **Version:** 1.0
> **Authentication:** Azure AD via MSAL (production) / Mock auth (development)

All authenticated endpoints require a valid Bearer token in the `Authorization` header:

```
Authorization: Bearer <access-token>
```

**Role Hierarchy:** `Platform.Admin` > `Assessment.Admin` > `Assessment.Author` > `Assessment.Contributor` > `Assessment.Reader`

> In development mode (`NODE_ENV=development`), authentication is bypassed and mock users are used. Switch roles via `POST /api/v1/dev/switch-user`.

---

## Table of Contents

- [Quick Reference Table](#quick-reference-table)
- [1. System](#1-system)
  - [GET /health](#get-health)
  - [GET /api/v1/environment](#get-apiv1environment)
  - [GET /api/v1/version](#get-apiv1version)
- [2. Assessments](#2-assessments)
  - [GET /api/v1/assessments](#get-apiv1assessments)
  - [GET /api/v1/assessments/:id](#get-apiv1assessmentsid)
  - [POST /api/v1/assessments/my](#post-apiv1assessmentsmy)
  - [POST /api/v1/assessments](#post-apiv1assessments)
  - [PUT /api/v1/assessments/:id](#put-apiv1assessmentsid)
  - [PUT /api/v1/assessments/:id/status](#put-apiv1assessmentsidstatus)
  - [PUT /api/v1/assessments/:id/responses](#put-apiv1assessmentsidresponses)
  - [GET /api/v1/assessments/:id/summary](#get-apiv1assessmentsidsummary)
  - [POST /api/v1/assessments/:id/duplicate](#post-apiv1assessmentsidduplicate)
  - [PUT /api/v1/assessments/:id/unlock](#put-apiv1assessmentsidunlock)
  - [DELETE /api/v1/assessments/:id](#delete-apiv1assessmentsid)
- [3. Assessment Instances](#3-assessment-instances)
  - [GET /api/v1/assessment-instances](#get-apiv1assessment-instances)
  - [GET /api/v1/assessment-instances/:id](#get-apiv1assessment-instancesid)
  - [POST /api/v1/assessment-instances](#post-apiv1assessment-instances)
  - [PUT /api/v1/assessment-instances/:id](#put-apiv1assessment-instancesid)
  - [DELETE /api/v1/assessment-instances/:id](#delete-apiv1assessment-instancesid)
  - [POST /api/v1/assessment-instances/:id/submit](#post-apiv1assessment-instancesidsubmit)
- [4. Assessment Types](#4-assessment-types)
  - [GET /api/v1/assessment-types](#get-apiv1assessment-types)
  - [GET /api/v1/assessment-types/available](#get-apiv1assessment-typesavailable)
  - [GET /api/v1/assessment-types/default](#get-apiv1assessment-typesdefault)
  - [GET /api/v1/assessment-types/:typeKey](#get-apiv1assessment-typestypekey)
  - [POST /api/v1/assessment-types](#post-apiv1assessment-types)
  - [PUT /api/v1/assessment-types/:typeKey](#put-apiv1assessment-typestypekey)
  - [PUT /api/v1/assessment-types/:id/set-default](#put-apiv1assessment-typesidset-default)
  - [POST /api/v1/assessment-types/:typeKey/publish](#post-apiv1assessment-typestypekeypublish)
  - [GET /api/v1/assessment-types/:typeKey/analytics](#get-apiv1assessment-typestypekeyanalytics)
  - [GET /api/v1/assessment-types/:typeKey/export](#get-apiv1assessment-typestypekeyexport)
  - [POST /api/v1/assessment-types/import](#post-apiv1assessment-typesimport)
  - [GET /api/v1/assessment-types/:id/schema](#get-apiv1assessment-typesidschema)
- [5. Assessment Type Authoring](#5-assessment-type-authoring)
  - [POST /api/v1/admin/assessment-types](#post-apiv1adminassessment-types)
  - [PUT /api/v1/admin/assessment-types/:id](#put-apiv1adminassessment-typesid)
  - [DELETE /api/v1/admin/assessment-types/:id](#delete-apiv1adminassessment-typesid)
  - [POST /api/v1/admin/assessment-types/:id/publish](#post-apiv1adminassessment-typesidpublish)
  - [GET /api/v1/admin/assessment-types/:id/draft](#get-apiv1adminassessment-typesiddraft)
  - [POST /api/v1/admin/assessment-types/:id/sections](#post-apiv1adminassessment-typesidsections)
  - [PUT /api/v1/admin/assessment-types/:id/sections/:sectionId](#put-apiv1adminassessment-typesidsectionssectionid)
  - [DELETE /api/v1/admin/assessment-types/:id/sections/:sectionId](#delete-apiv1adminassessment-typesidsectionssectionid)
  - [POST /api/v1/admin/assessment-types/:id/sections/:sectionId/questions](#post-apiv1adminassessment-typesidsectionssectionidquestions)
  - [PUT /api/v1/admin/assessment-types/:id/sections/:sectionId/questions/:questionId](#put-apiv1adminassessment-typesidsectionssectionidquestionsquestionid)
  - [DELETE /api/v1/admin/assessment-types/:id/sections/:sectionId/questions/:questionId](#delete-apiv1adminassessment-typesidsectionssectionidquestionsquestionid)
  - [GET /api/v1/admin/assessment-types/:id/versions](#get-apiv1adminassessment-typesidversions)
  - [GET /api/v1/admin/assessment-types/:id/versions/:version](#get-apiv1adminassessment-typesidversionsversion)
  - [POST /api/v1/admin/assessment-types/:id/rollback/:version](#post-apiv1adminassessment-typesidrollbackversion)
- [6. Groups](#6-groups)
  - [GET /api/v1/groups](#get-apiv1groups)
  - [POST /api/v1/groups](#post-apiv1groups)
  - [GET /api/v1/groups/:id](#get-apiv1groupsid)
  - [PUT /api/v1/groups/:id](#put-apiv1groupsid)
  - [DELETE /api/v1/groups/:id](#delete-apiv1groupsid)
  - [POST /api/v1/groups/:id/invite](#post-apiv1groupsidinvite)
  - [DELETE /api/v1/groups/:id/members/:userId](#delete-apiv1groupsidmembersuserid)
  - [GET /api/v1/groups/:id/metrics](#get-apiv1groupsidmetrics)
- [7. AI Generation](#7-ai-generation)
  - [POST /api/v1/ai/generate](#post-apiv1aigenerate)
- [8. Documentation](#8-documentation)
  - [GET /api/v1/documentation/help](#get-apiv1documentationhelp)
  - [GET /api/v1/documentation/faqs](#get-apiv1documentationfaqs)
  - [GET /api/v1/documentation/guides](#get-apiv1documentationguides)
  - [GET /api/v1/documentation/getting-started](#get-apiv1documentationgetting-started)
- [9. UI Definitions](#9-ui-definitions)
  - [GET /api/v1/ui/:pageKey](#get-apiv1uipagekey)
  - [POST /api/v1/ui/:pageKey](#post-apiv1uipagekey)
  - [PUT /api/v1/ui/:pageKey](#put-apiv1uipagekey)
  - [DELETE /api/v1/ui/:pageKey](#delete-apiv1uipagekey)
- [10. User](#10-user)
  - [GET /api/v1/user](#get-apiv1user)
  - [GET /api/v1/user-obo](#get-apiv1user-obo)
  - [GET /api/v1/user-obo/photo](#get-apiv1user-obophoto)
  - [GET /api/v1/user-obo/calendar](#get-apiv1user-obocalendar)
- [11. Admin — Users](#11-admin--users)
  - [GET /api/v1/admin/users](#get-apiv1adminusers)
  - [GET /api/v1/admin/users/:id](#get-apiv1adminusersid)
  - [PUT /api/v1/admin/users/:id/role](#put-apiv1adminusersidrole)
  - [GET /api/v1/admin/users/:id/groups](#get-apiv1adminusersidgroups)
  - [PUT /api/v1/admin/users/:id/status](#put-apiv1adminusersidstatus)
  - [GET /api/v1/admin/activity](#get-apiv1adminactivity)
- [12. Admin — Teams](#12-admin--teams)
  - [GET /api/v1/admin/teams](#get-apiv1adminteams)
  - [POST /api/v1/admin/teams](#post-apiv1adminteams)
  - [GET /api/v1/admin/teams/:id](#get-apiv1adminteamsid)
  - [PUT /api/v1/admin/teams/:id](#put-apiv1adminteamsid)
  - [DELETE /api/v1/admin/teams/:id](#delete-apiv1adminteamsid)
  - [POST /api/v1/admin/teams/:id/members](#post-apiv1adminteamsidmembers)
  - [DELETE /api/v1/admin/teams/:id/members/:userId](#delete-apiv1adminteamsidmembersuserid)
- [13. Admin — Config](#13-admin--config)
  - [GET /api/v1/admin/config](#get-apiv1adminconfig)
  - [PUT /api/v1/admin/config](#put-apiv1adminconfig)
  - [GET /api/v1/admin/config/:section](#get-apiv1adminconfigsection)
  - [PUT /api/v1/admin/config/:section](#put-apiv1adminconfigsection)
- [14. Admin — Data](#14-admin--data)
  - [GET /api/v1/admin/database-status](#get-apiv1admindatabase-status)
  - [GET /api/v1/admin/seed/status](#get-apiv1adminseedstatus)
  - [POST /api/v1/admin/seed](#post-apiv1adminseed)
  - [POST /api/v1/admin/seed/assessment-types](#post-apiv1adminseedassessment-types)
  - [POST /api/v1/admin/seed/ui-definitions](#post-apiv1adminseedui-definitions)
  - [POST /api/v1/admin/reset-defaults](#post-apiv1adminreset-defaults)
  - [GET /api/v1/admin/app-insights-status](#get-apiv1adminapp-insights-status)
- [15. Admin — FAQs](#15-admin--faqs)
  - [GET /api/v1/admin/faqs](#get-apiv1adminfaqs)
  - [POST /api/v1/admin/faqs](#post-apiv1adminfaqs)
  - [PUT /api/v1/admin/faqs/:id](#put-apiv1adminfaqsid)
  - [DELETE /api/v1/admin/faqs/:id](#delete-apiv1adminfaqsid)
  - [PUT /api/v1/admin/faqs (bulk reorder)](#put-apiv1adminfaqs-bulk-reorder)
- [16. Admin — Group Mappings](#16-admin--group-mappings)
  - [GET /api/v1/admin/group-mappings](#get-apiv1admingroup-mappings)
  - [POST /api/v1/admin/group-mappings](#post-apiv1admingroup-mappings)
  - [PUT /api/v1/admin/group-mappings/:groupId](#put-apiv1admingroup-mappingsgroupid)
  - [DELETE /api/v1/admin/group-mappings/:groupId](#delete-apiv1admingroup-mappingsgroupid)
  - [GET /api/v1/admin/group-mappings/settings](#get-apiv1admingroup-mappingssettings)
  - [PUT /api/v1/admin/group-mappings/settings](#put-apiv1admingroup-mappingssettings)
- [17. Feature Flags](#17-feature-flags)
  - [GET /api/v1/flags](#get-apiv1flags)
  - [GET /api/v1/flags/admin](#get-apiv1flagsadmin)
  - [PUT /api/v1/flags/admin/:flagId](#put-apiv1flagsadminflagid)
- [18. Telemetry](#18-telemetry)
  - [POST /api/v1/telemetry](#post-apiv1telemetry)
- [19. Schema](#19-schema)
  - [GET /api/v1/schema](#get-apiv1schema)
  - [GET /api/v1/schema/:assessmentType](#get-apiv1schemaassessmenttype)
- [Common Error Responses](#common-error-responses)

---

## Quick Reference Table

| # | Method | Path | Auth | Description |
|---|--------|------|------|-------------|
| | **System** | | | |
| 1 | `GET` | `/health` | None | Health check with subsystem status |
| 2 | `GET` | `/api/v1/environment` | None | Client configuration (AAD, App Insights) |
| 3 | `GET` | `/api/v1/version` | None | API version info |
| | **Assessments** | | | |
| 4 | `GET` | `/api/v1/assessments` | Authenticated | List assessments |
| 5 | `GET` | `/api/v1/assessments/:id` | Authenticated | Get assessment by ID |
| 6 | `POST` | `/api/v1/assessments/my` | Authenticated | Get current user's assessments |
| 7 | `POST` | `/api/v1/assessments` | Authenticated | Create assessment |
| 8 | `PUT` | `/api/v1/assessments/:id` | Authenticated | Update assessment |
| 9 | `PUT` | `/api/v1/assessments/:id/status` | Authenticated | Update assessment status |
| 10 | `PUT` | `/api/v1/assessments/:id/responses` | Authenticated | Save assessment responses |
| 11 | `GET` | `/api/v1/assessments/:id/summary` | Authenticated | Get assessment summary with scores |
| 12 | `POST` | `/api/v1/assessments/:id/duplicate` | Authenticated | Duplicate assessment |
| 13 | `PUT` | `/api/v1/assessments/:id/unlock` | Admin | Unlock completed assessment |
| 14 | `DELETE` | `/api/v1/assessments/:id` | Authenticated | Delete assessment |
| | **Assessment Instances** | | | |
| 15 | `GET` | `/api/v1/assessment-instances` | Authenticated | List instances |
| 16 | `GET` | `/api/v1/assessment-instances/:id` | Authenticated | Get instance by ID |
| 17 | `POST` | `/api/v1/assessment-instances` | Authenticated | Create instance |
| 18 | `PUT` | `/api/v1/assessment-instances/:id` | Authenticated | Update instance |
| 19 | `DELETE` | `/api/v1/assessment-instances/:id` | Authenticated | Delete instance |
| 20 | `POST` | `/api/v1/assessment-instances/:id/submit` | Authenticated | Submit instance |
| | **Assessment Types** | | | |
| 21 | `GET` | `/api/v1/assessment-types` | Authenticated | List all assessment types |
| 22 | `GET` | `/api/v1/assessment-types/available` | Authenticated | List active assessment types |
| 23 | `GET` | `/api/v1/assessment-types/default` | Authenticated | Get default assessment type |
| 24 | `GET` | `/api/v1/assessment-types/:typeKey` | Authenticated | Get assessment type by key |
| 25 | `POST` | `/api/v1/assessment-types` | Admin | Create assessment type |
| 26 | `PUT` | `/api/v1/assessment-types/:typeKey` | Admin | Update assessment type |
| 27 | `PUT` | `/api/v1/assessment-types/:id/set-default` | Admin | Set default assessment type |
| 28 | `POST` | `/api/v1/assessment-types/:typeKey/publish` | Admin | Publish assessment type |
| 29 | `GET` | `/api/v1/assessment-types/:typeKey/analytics` | Admin | Get type analytics |
| 30 | `GET` | `/api/v1/assessment-types/:typeKey/export` | Admin | Export assessment type |
| 31 | `POST` | `/api/v1/assessment-types/import` | Admin | Import assessment type |
| 32 | `GET` | `/api/v1/assessment-types/:id/schema` | Authenticated | Get type schema |
| | **Assessment Type Authoring** | | | |
| 33 | `POST` | `/api/v1/admin/assessment-types` | Author+ | Create draft assessment type |
| 34 | `PUT` | `/api/v1/admin/assessment-types/:id` | Author+ | Update draft assessment type |
| 35 | `DELETE` | `/api/v1/admin/assessment-types/:id` | Author+ | Delete assessment type |
| 36 | `POST` | `/api/v1/admin/assessment-types/:id/publish` | Author+ | Publish assessment type |
| 37 | `GET` | `/api/v1/admin/assessment-types/:id/draft` | Author+ | Get draft with schema |
| 38 | `POST` | `/api/v1/admin/assessment-types/:id/sections` | Author+ | Add section |
| 39 | `PUT` | `/api/v1/admin/assessment-types/:id/sections/:sectionId` | Author+ | Update section |
| 40 | `DELETE` | `/api/v1/admin/assessment-types/:id/sections/:sectionId` | Author+ | Delete section |
| 41 | `POST` | `/api/v1/admin/assessment-types/:id/sections/:sectionId/questions` | Author+ | Add question |
| 42 | `PUT` | `/api/v1/admin/assessment-types/:id/sections/:sectionId/questions/:questionId` | Author+ | Update question |
| 43 | `DELETE` | `/api/v1/admin/assessment-types/:id/sections/:sectionId/questions/:questionId` | Author+ | Delete question |
| 44 | `GET` | `/api/v1/admin/assessment-types/:id/versions` | Author+ | List versions |
| 45 | `GET` | `/api/v1/admin/assessment-types/:id/versions/:version` | Author+ | Get version snapshot |
| 46 | `POST` | `/api/v1/admin/assessment-types/:id/rollback/:version` | Author+ | Rollback to version |
| | **Groups** | | | |
| 47 | `GET` | `/api/v1/groups` | Contributor+ | List groups with metrics |
| 48 | `POST` | `/api/v1/groups` | Contributor+ | Create group |
| 49 | `GET` | `/api/v1/groups/:id` | Contributor+ | Get group details |
| 50 | `PUT` | `/api/v1/groups/:id` | Contributor+ | Update group |
| 51 | `DELETE` | `/api/v1/groups/:id` | Contributor+ | Delete group |
| 52 | `POST` | `/api/v1/groups/:id/invite` | Contributor+ | Invite members by email |
| 53 | `DELETE` | `/api/v1/groups/:id/members/:userId` | Contributor+ | Remove group member |
| 54 | `GET` | `/api/v1/groups/:id/metrics` | Contributor+ | Get group metrics |
| | **AI Generation** | | | |
| 55 | `POST` | `/api/v1/ai/generate` | Author+ | Generate assessment from prompt |
| | **Documentation** | | | |
| 56 | `GET` | `/api/v1/documentation/help` | None | Get help content |
| 57 | `GET` | `/api/v1/documentation/faqs` | None | Get FAQs |
| 58 | `GET` | `/api/v1/documentation/guides` | None | Get guide list |
| 59 | `GET` | `/api/v1/documentation/getting-started` | None | Get getting-started content |
| | **UI Definitions** | | | |
| 60 | `GET` | `/api/v1/ui/:pageKey` | None | Get UI definition |
| 61 | `POST` | `/api/v1/ui/:pageKey` | Authenticated | Create UI definition |
| 62 | `PUT` | `/api/v1/ui/:pageKey` | Authenticated | Update UI definition |
| 63 | `DELETE` | `/api/v1/ui/:pageKey` | Authenticated | Delete UI definition |
| | **User** | | | |
| 64 | `GET` | `/api/v1/user` | Authenticated | Get current user profile |
| 65 | `GET` | `/api/v1/user-obo` | OBO Token | Get AAD user profile (On-Behalf-Of) |
| 66 | `GET` | `/api/v1/user-obo/photo` | OBO Token | Get user photo |
| 67 | `GET` | `/api/v1/user-obo/calendar` | OBO Token | Get user calendar events |
| | **Admin — Users** | | | |
| 68 | `GET` | `/api/v1/admin/users` | Admin | List users (paginated) |
| 69 | `GET` | `/api/v1/admin/users/:id` | Admin | Get user by ID |
| 70 | `PUT` | `/api/v1/admin/users/:id/role` | Admin | Update user role |
| 71 | `GET` | `/api/v1/admin/users/:id/groups` | Admin | Get user group memberships |
| 72 | `PUT` | `/api/v1/admin/users/:id/status` | Admin | Update user status |
| 73 | `GET` | `/api/v1/admin/activity` | Admin | Get activity log |
| | **Admin — Teams** | | | |
| 74 | `GET` | `/api/v1/admin/teams` | Admin | List teams |
| 75 | `POST` | `/api/v1/admin/teams` | Admin | Create team |
| 76 | `GET` | `/api/v1/admin/teams/:id` | Admin | Get team details |
| 77 | `PUT` | `/api/v1/admin/teams/:id` | Admin | Update team |
| 78 | `DELETE` | `/api/v1/admin/teams/:id` | Admin | Delete team |
| 79 | `POST` | `/api/v1/admin/teams/:id/members` | Admin | Add team member |
| 80 | `DELETE` | `/api/v1/admin/teams/:id/members/:userId` | Admin | Remove team member |
| | **Admin — Config** | | | |
| 81 | `GET` | `/api/v1/admin/config` | Admin | Get full system config |
| 82 | `PUT` | `/api/v1/admin/config` | Admin | Update full system config |
| 83 | `GET` | `/api/v1/admin/config/:section` | Admin | Get config section |
| 84 | `PUT` | `/api/v1/admin/config/:section` | Admin | Update config section |
| | **Admin — Data** | | | |
| 85 | `GET` | `/api/v1/admin/database-status` | Admin | Get database status |
| 86 | `GET` | `/api/v1/admin/seed/status` | Admin | Get seed status |
| 87 | `POST` | `/api/v1/admin/seed` | Admin | Seed all data |
| 88 | `POST` | `/api/v1/admin/seed/assessment-types` | Admin | Seed assessment types |
| 89 | `POST` | `/api/v1/admin/seed/ui-definitions` | Admin | Seed UI definitions |
| 90 | `POST` | `/api/v1/admin/reset-defaults` | Admin | Reset to defaults |
| 91 | `GET` | `/api/v1/admin/app-insights-status` | Admin | Get App Insights status |
| | **Admin — FAQs** | | | |
| 92 | `GET` | `/api/v1/admin/faqs` | Admin | List FAQs |
| 93 | `POST` | `/api/v1/admin/faqs` | Admin | Create FAQ |
| 94 | `PUT` | `/api/v1/admin/faqs/:id` | Admin | Update FAQ |
| 95 | `DELETE` | `/api/v1/admin/faqs/:id` | Admin | Delete FAQ |
| 96 | `PUT` | `/api/v1/admin/faqs` | Admin | Bulk reorder FAQs |
| | **Admin — Group Mappings** | | | |
| 97 | `GET` | `/api/v1/admin/group-mappings` | Admin | List group mappings |
| 98 | `POST` | `/api/v1/admin/group-mappings` | Admin | Create mapping |
| 99 | `PUT` | `/api/v1/admin/group-mappings/:groupId` | Admin | Update mapping |
| 100 | `DELETE` | `/api/v1/admin/group-mappings/:groupId` | Admin | Delete mapping |
| 101 | `GET` | `/api/v1/admin/group-mappings/settings` | Admin | Get mapping settings |
| 102 | `PUT` | `/api/v1/admin/group-mappings/settings` | Admin | Update mapping settings |
| | **Feature Flags** | | | |
| 103 | `GET` | `/api/v1/flags` | None | List evaluated flags |
| 104 | `GET` | `/api/v1/flags/admin` | None | List all flags (admin view) |
| 105 | `PUT` | `/api/v1/flags/admin/:flagId` | None | Update flag |
| | **Telemetry** | | | |
| 106 | `POST` | `/api/v1/telemetry` | None | Post telemetry events |
| | **Schema** | | | |
| 107 | `GET` | `/api/v1/schema` | Authenticated | Get latest schema |
| 108 | `GET` | `/api/v1/schema/:assessmentType` | Authenticated | Get schema by type |

---

## 1. System

### GET /health

Health check endpoint with subsystem status checks.

**Auth:** None

**Response `200 OK`:**

```json
{
  "status": "OK",
  "timestamp": "2025-01-15T10:30:00.000Z",
  "uptime": 3600.5,
  "environment": "production",
  "checks": {
    "auth": {
      "status": "OK",
      "clientId": true,
      "tenantId": true,
      "authority": "https://login.microsoftonline.com/<tenant-id>"
    },
    "database": {
      "status": "OK",
      "type": "Cosmos DB",
      "message": "Client initialized"
    },
    "dependencies": {
      "status": "OK",
      "message": "All critical modules available"
    }
  }
}
```

**Response `503 Service Unavailable`:**

Returned when one or more subsystem checks fail. The `status` field changes to `"DEGRADED"` and individual check objects include error details.

```json
{
  "status": "DEGRADED",
  "timestamp": "2025-01-15T10:30:00.000Z",
  "uptime": 3600.5,
  "environment": "production",
  "checks": {
    "auth": { "status": "ERROR", "message": "Missing AAD configuration" },
    "database": { "status": "OK", "type": "Cosmos DB", "message": "Client initialized" },
    "dependencies": { "status": "OK", "message": "All critical modules available" }
  }
}
```

---

### GET /api/v1/environment

Returns client-side configuration for MSAL and App Insights initialization.

**Auth:** None

**Response `200 OK`:**

```json
{
  "aad_client_id": "<client-id>",
  "aad_tenant_id": "<tenant-id>",
  "appinsights_instrumentationkey": "<instrumentation-key>",
  "version": "1.0",
  "api_url": "/api/v1",
  "env": "production",
  "timestamp": "2025-01-15T10:30:00.000Z",
  "msal_ready": true,
  "auth_method": "msal"
}
```

---

### GET /api/v1/version

Returns API version information.

**Auth:** None

**Response `200 OK`:**

```json
{
  "version": "1.0",
  "supported": ["1.0"],
  "deprecated": [],
  "latest": "1.0"
}
```

---

## 2. Assessments

All assessment endpoints require authentication. In production, `authenticate` and `enrichRoles` middleware are applied at the mount level.

### GET /api/v1/assessments

List all assessments.

**Auth:** Authenticated

**Query Parameters:**

| Parameter | Type | Required | Description |
|-----------|------|----------|-------------|
| `status` | string | No | Filter by status (e.g., `active`, `completed`) |
| `category` | string | No | Filter by category |

**Response `200 OK`:**

```json
[
  {
    "id": "assess-001",
    "title": "Cloud Maturity Assessment",
    "status": "active",
    "assessmentType": "coecheck",
    "createdBy": "user@example.com",
    "created": "2025-01-10T08:00:00.000Z",
    "lastUpdated": "2025-01-14T16:30:00.000Z"
  }
]
```

---

### GET /api/v1/assessments/:id

Get a single assessment by ID.

**Auth:** Authenticated

**Path Parameters:**

| Parameter | Type | Required | Description |
|-----------|------|----------|-------------|
| `id` | string | Yes | Assessment ID |

**Response `200 OK`:**

```json
{
  "id": "assess-001",
  "title": "Cloud Maturity Assessment",
  "status": "active",
  "assessmentType": "coecheck",
  "sections": [],
  "responses": {},
  "createdBy": "user@example.com",
  "created": "2025-01-10T08:00:00.000Z",
  "lastUpdated": "2025-01-14T16:30:00.000Z"
}
```

**Errors:**

| Status | Description |
|--------|-------------|
| `404` | Assessment not found |

---

### POST /api/v1/assessments/my

Get all assessments belonging to the current user.

**Auth:** Authenticated

**Request Body (optional):**

```json
{
  "upn": "user@example.com"
}
```

| Field | Type | Required | Description |
|-------|------|----------|-------------|
| `upn` | string | No | User principal name (defaults to authenticated user) |

**Response `200 OK`:**

```json
[
  {
    "id": "assess-001",
    "title": "Cloud Maturity Assessment",
    "status": "active",
    "assessmentType": "coecheck"
  }
]
```

**Errors:**

| Status | Description |
|--------|-------------|
| `401` | Not authenticated |

---

### POST /api/v1/assessments

Create a new assessment.

**Auth:** Authenticated

**Request Body:**

```json
{
  "title": "My Assessment",
  "assessmentType": "coecheck",
  "groupName": "Engineering Team",
  "sections": [],
  "responses": {}
}
```

| Field | Type | Required | Description |
|-------|------|----------|-------------|
| `title` | string | Yes | Assessment title |
| `assessmentType` | string | Yes | Assessment type key |
| `groupName` | string | No | Associated group name |
| `sections` | array | No | Section definitions |
| `responses` | object | No | Initial responses |

**Response `200 OK`:**

```json
{
  "id": "assess-002",
  "title": "My Assessment",
  "assessmentType": "coecheck",
  "status": "active",
  "createdBy": "user@example.com",
  "created": "2025-01-15T10:00:00.000Z"
}
```

**Errors:**

| Status | Description |
|--------|-------------|
| `401` | Not authenticated |
| `500` | Server error |

---

### PUT /api/v1/assessments/:id

Update an existing assessment.

**Auth:** Authenticated

**Path Parameters:**

| Parameter | Type | Required | Description |
|-----------|------|----------|-------------|
| `id` | string | Yes | Assessment ID |

**Request Body:** Partial assessment object with fields to update.

```json
{
  "title": "Updated Title",
  "responses": {}
}
```

**Response `200 OK`:** Updated assessment object.

**Errors:**

| Status | Description |
|--------|-------------|
| `403` | Assessment is locked (completed/submitted) |
| `404` | Assessment not found |
| `500` | Server error |

---

### PUT /api/v1/assessments/:id/status

Update assessment status.

**Auth:** Authenticated

**Path Parameters:**

| Parameter | Type | Required | Description |
|-----------|------|----------|-------------|
| `id` | string | Yes | Assessment ID |

**Request Body:**

```json
{
  "status": "completed"
}
```

| Field | Type | Required | Description |
|-------|------|----------|-------------|
| `status` | string | Yes | New status value |

**Response `200 OK`:** Updated assessment object.

**Errors:**

| Status | Description |
|--------|-------------|
| `400` | Invalid status value |
| `403` | Assessment is locked |
| `404` | Assessment not found |
| `500` | Server error |

---

### PUT /api/v1/assessments/:id/responses

Save assessment responses.

**Auth:** Authenticated

**Path Parameters:**

| Parameter | Type | Required | Description |
|-----------|------|----------|-------------|
| `id` | string | Yes | Assessment ID |

**Request Body:**

```json
{
  "sections": {
    "section-1": {
      "question-1": { "value": 200, "comment": "Good progress" }
    }
  }
}
```

| Field | Type | Required | Description |
|-------|------|----------|-------------|
| `sections` | object | No | Section-keyed response data |
| `responses` | object | No | Alternative flat response format |

> Either `sections` or `responses` may be provided.

**Response `200 OK`:** Updated assessment object.

**Errors:**

| Status | Description |
|--------|-------------|
| `403` | Assessment is locked |
| `404` | Assessment not found |
| `500` | Server error |

---

### GET /api/v1/assessments/:id/summary

Get a summary of an assessment with computed scores.

**Auth:** Authenticated

**Path Parameters:**

| Parameter | Type | Required | Description |
|-----------|------|----------|-------------|
| `id` | string | Yes | Assessment ID |

**Response `200 OK`:**

```json
{
  "id": "assess-001",
  "title": "Cloud Maturity Assessment",
  "status": "completed",
  "overallScore": 275,
  "sections": [
    {
      "key": "devops",
      "title": "DevOps Practices",
      "score": 300
    }
  ],
  "sectionCount": 5,
  "created": "2025-01-10T08:00:00.000Z",
  "lastUpdated": "2025-01-14T16:30:00.000Z"
}
```

**Errors:**

| Status | Description |
|--------|-------------|
| `404` | Assessment not found |

---

### POST /api/v1/assessments/:id/duplicate

Duplicate an existing assessment.

**Auth:** Authenticated

**Path Parameters:**

| Parameter | Type | Required | Description |
|-----------|------|----------|-------------|
| `id` | string | Yes | Assessment ID to duplicate |

**Response `200 OK`:** New assessment object (copy of original with new ID and `active` status).

**Errors:**

| Status | Description |
|--------|-------------|
| `404` | Assessment not found |
| `500` | Server error |

---

### PUT /api/v1/assessments/:id/unlock

Unlock a completed or submitted assessment for further editing.

**Auth:** Admin

**Path Parameters:**

| Parameter | Type | Required | Description |
|-----------|------|----------|-------------|
| `id` | string | Yes | Assessment ID |

**Response `200 OK`:** Updated assessment object with unlocked status.

**Errors:**

| Status | Description |
|--------|-------------|
| `400` | Assessment is not in completed/submitted status |
| `403` | User is not an admin |
| `404` | Assessment not found |
| `500` | Server error |

---

### DELETE /api/v1/assessments/:id

Delete an assessment.

**Auth:** Authenticated

**Path Parameters:**

| Parameter | Type | Required | Description |
|-----------|------|----------|-------------|
| `id` | string | Yes | Assessment ID |

**Response `200 OK`:**

```json
true
```

---

## 3. Assessment Instances

Assessment instances track individual user participation in group assessments. All endpoints require authentication.

### GET /api/v1/assessment-instances

List assessment instances.

**Auth:** Authenticated

**Query Parameters:**

| Parameter | Type | Required | Description |
|-----------|------|----------|-------------|
| `status` | string | No | Filter by status |
| `assessmentType` | string | No | Filter by assessment type key |
| `limit` | number | No | Max results to return |
| `offset` | number | No | Results offset for pagination |

**Response `200 OK`:**

```json
[
  {
    "id": "inst-001",
    "assessmentTypeKey": "coecheck",
    "assessmentVersion": "1.0.0",
    "status": "in_progress",
    "groupId": "grp-001",
    "groupName": "Engineering",
    "userId": "user-001",
    "created": "2025-01-12T09:00:00.000Z"
  }
]
```

**Errors:**

| Status | Description |
|--------|-------------|
| `500` | Server error |

---

### GET /api/v1/assessment-instances/:id

Get an assessment instance by ID.

**Auth:** Authenticated

**Path Parameters:**

| Parameter | Type | Required | Description |
|-----------|------|----------|-------------|
| `id` | string | Yes | Instance ID |

**Response `200 OK`:** Full assessment instance object.

**Errors:**

| Status | Description |
|--------|-------------|
| `403` | Not authorized to view this instance |
| `404` | Instance not found |
| `500` | Server error |

---

### POST /api/v1/assessment-instances

Create a new assessment instance.

**Auth:** Authenticated

**Request Body:**

```json
{
  "assessmentTypeKey": "coecheck",
  "assessmentVersion": "1.0.0",
  "groupId": "grp-001",
  "groupName": "Engineering"
}
```

| Field | Type | Required | Description |
|-------|------|----------|-------------|
| `assessmentTypeKey` | string | Yes | Assessment type key |
| `assessmentVersion` | string | No | Specific version to use |
| `groupId` | string | No | Associated group ID |
| `groupName` | string | No | Associated group name |

**Response `200 OK`:**

```json
{
  "message": "Instance created",
  "instance": {
    "id": "inst-002",
    "assessmentTypeKey": "coecheck",
    "status": "in_progress"
  }
}
```

**Errors:**

| Status | Description |
|--------|-------------|
| `400` | Missing required fields or unpublished assessment type |
| `404` | Assessment type not found |
| `500` | Server error |

---

### PUT /api/v1/assessment-instances/:id

Update an assessment instance.

**Auth:** Authenticated

**Path Parameters:**

| Parameter | Type | Required | Description |
|-----------|------|----------|-------------|
| `id` | string | Yes | Instance ID |

**Request Body:**

```json
{
  "responses": {},
  "status": "in_progress",
  "groupId": "grp-001",
  "groupName": "Engineering",
  "timeSpent": 1800
}
```

| Field | Type | Required | Description |
|-------|------|----------|-------------|
| `responses` | object | No | Assessment responses |
| `status` | string | No | Updated status |
| `groupId` | string | No | Group ID |
| `groupName` | string | No | Group name |
| `timeSpent` | number | No | Time spent in seconds |

**Response `200 OK`:**

```json
{
  "message": "Instance updated",
  "instance": { }
}
```

**Errors:**

| Status | Description |
|--------|-------------|
| `403` | Not authorized to update this instance |
| `404` | Instance not found |
| `500` | Server error |

---

### DELETE /api/v1/assessment-instances/:id

Delete an assessment instance.

**Auth:** Authenticated

**Path Parameters:**

| Parameter | Type | Required | Description |
|-----------|------|----------|-------------|
| `id` | string | Yes | Instance ID |

**Response `200 OK`:**

```json
{
  "message": "Instance deleted"
}
```

**Errors:**

| Status | Description |
|--------|-------------|
| `403` | Not authorized to delete this instance |
| `404` | Instance not found |
| `500` | Server error |

---

### POST /api/v1/assessment-instances/:id/submit

Submit a completed assessment instance.

**Auth:** Authenticated

**Path Parameters:**

| Parameter | Type | Required | Description |
|-----------|------|----------|-------------|
| `id` | string | Yes | Instance ID |

**Response `200 OK`:**

```json
{
  "message": "Instance submitted",
  "instance": {
    "id": "inst-002",
    "status": "submitted"
  }
}
```

**Errors:**

| Status | Description |
|--------|-------------|
| `400` | Instance already submitted |
| `403` | Not authorized |
| `404` | Instance not found |
| `500` | Server error |

---

## 4. Assessment Types

Assessment type endpoints manage the catalog of available assessment definitions. Read endpoints require authentication; write endpoints require admin role.

### GET /api/v1/assessment-types

List all assessment types.

**Auth:** Authenticated

**Query Parameters:**

| Parameter | Type | Required | Description |
|-----------|------|----------|-------------|
| `status` | string | No | Filter by status (e.g., `active`, `draft`) |
| `category` | string | No | Filter by category |
| `includeAnalytics` | boolean | No | Include analytics data |

**Response `200 OK`:**

```json
[
  {
    "id": "coecheck",
    "typeKey": "coecheck",
    "title": "COE Check Assessment",
    "description": "Evaluate your Center of Excellence maturity",
    "status": "active",
    "version": "2.0.0",
    "isDefault": true,
    "isActive": true,
    "sections": []
  }
]
```

**Errors:**

| Status | Description |
|--------|-------------|
| `500` | Server error |

---

### GET /api/v1/assessment-types/available

List only active (published) assessment types.

**Auth:** Authenticated

**Response `200 OK`:** Array of active assessment type objects.

**Errors:**

| Status | Description |
|--------|-------------|
| `500` | Server error |

---

### GET /api/v1/assessment-types/default

Get the default assessment type.

**Auth:** Authenticated

**Response `200 OK`:** Default assessment type object, or `null` if none is set.

**Errors:**

| Status | Description |
|--------|-------------|
| `500` | Server error |

---

### GET /api/v1/assessment-types/:typeKey

Get a specific assessment type by key.

**Auth:** Authenticated

**Path Parameters:**

| Parameter | Type | Required | Description |
|-----------|------|----------|-------------|
| `typeKey` | string | Yes | Assessment type key |

**Query Parameters:**

| Parameter | Type | Required | Description |
|-----------|------|----------|-------------|
| `version` | string | No | Specific version to retrieve |
| `includeVersions` | boolean | No | Include version history |

**Response `200 OK`:** Assessment type object. May include `versions` array if `includeVersions=true`.

**Errors:**

| Status | Description |
|--------|-------------|
| `404` | Assessment type not found |
| `500` | Server error |

---

### POST /api/v1/assessment-types

Create a new assessment type.

**Auth:** Admin

**Request Body:**

```json
{
  "typeKey": "custom-assessment",
  "name": "Custom Assessment",
  "description": "A custom assessment type",
  "category": "engineering",
  "isDefault": false,
  "isActive": true,
  "sections": [],
  "metadata": {},
  "settings": {},
  "schemaDefinition": {}
}
```

| Field | Type | Required | Description |
|-------|------|----------|-------------|
| `typeKey` | string | Yes | Unique type key identifier |
| `name` | string | Yes | Display name |
| `description` | string | Yes | Type description |
| `category` | string | No | Category classification |
| `schema` | object | No | Schema definition |
| `isDefault` | boolean | No | Set as default type |
| `isActive` | boolean | No | Set active status |
| `sections` | array | No | Section definitions |
| `metadata` | object | No | Additional metadata |
| `settings` | object | No | Type-specific settings |
| `schemaDefinition` | object | No | Schema structure |

**Response `201 Created`:**

```json
{
  "message": "Assessment type created",
  "assessmentType": { },
  "version": "1.0.0"
}
```

**Errors:**

| Status | Description |
|--------|-------------|
| `400` | Missing required fields |
| `409` | Duplicate type key |
| `500` | Server error |

---

### PUT /api/v1/assessment-types/:typeKey

Update an existing assessment type.

**Auth:** Admin

**Path Parameters:**

| Parameter | Type | Required | Description |
|-----------|------|----------|-------------|
| `typeKey` | string | Yes | Assessment type key |

**Request Body:** Partial assessment type object with fields to update.

**Response `200 OK`:**

```json
{
  "message": "Assessment type updated",
  "assessmentType": { }
}
```

**Errors:**

| Status | Description |
|--------|-------------|
| `404` | Assessment type not found |
| `500` | Server error |

---

### PUT /api/v1/assessment-types/:id/set-default

Set an assessment type as the default.

**Auth:** Admin

**Path Parameters:**

| Parameter | Type | Required | Description |
|-----------|------|----------|-------------|
| `id` | string | Yes | Assessment type ID |

**Response `200 OK`:** Updated assessment type object with `isDefault: true`.

**Errors:**

| Status | Description |
|--------|-------------|
| `404` | Assessment type not found |
| `500` | Server error |

---

### POST /api/v1/assessment-types/:typeKey/publish

Publish an assessment type, making it available for use.

**Auth:** Admin

**Path Parameters:**

| Parameter | Type | Required | Description |
|-----------|------|----------|-------------|
| `typeKey` | string | Yes | Assessment type key |

**Response `200 OK`:**

```json
{
  "message": "Assessment type published",
  "assessmentType": { }
}
```

**Errors:**

| Status | Description |
|--------|-------------|
| `400` | Assessment type already published |
| `404` | Assessment type not found |
| `500` | Server error |

---

### GET /api/v1/assessment-types/:typeKey/analytics

Get analytics for a specific assessment type.

**Auth:** Admin

**Path Parameters:**

| Parameter | Type | Required | Description |
|-----------|------|----------|-------------|
| `typeKey` | string | Yes | Assessment type key |

**Query Parameters:**

| Parameter | Type | Required | Description |
|-----------|------|----------|-------------|
| `period` | string | No | Time period for analytics |
| `aggregationType` | string | No | Aggregation method |

**Response `200 OK`:** Array of analytics data points.

**Errors:**

| Status | Description |
|--------|-------------|
| `500` | Server error |

---

### GET /api/v1/assessment-types/:typeKey/export

Export an assessment type definition.

**Auth:** Admin

**Path Parameters:**

| Parameter | Type | Required | Description |
|-----------|------|----------|-------------|
| `typeKey` | string | Yes | Assessment type key |

**Response `200 OK`:**

```json
{
  "exportVersion": "1.0",
  "exportedAt": "2025-01-15T10:00:00.000Z",
  "assessmentType": { },
  "versions": []
}
```

**Errors:**

| Status | Description |
|--------|-------------|
| `404` | Assessment type not found |
| `500` | Server error |

---

### POST /api/v1/assessment-types/import

Import an assessment type definition.

**Auth:** Admin

**Request Body:** Exported assessment type JSON (either the full export object or `{ assessmentType: ... }`).

```json
{
  "exportVersion": "1.0",
  "assessmentType": {
    "typeKey": "imported-type",
    "name": "Imported Assessment",
    "description": "An imported assessment type",
    "sections": []
  }
}
```

**Response `201 Created`:**

```json
{
  "message": "Assessment type imported",
  "assessmentType": { },
  "version": "1.0.0"
}
```

**Errors:**

| Status | Description |
|--------|-------------|
| `400` | Invalid import data |
| `500` | Server error |

---

### GET /api/v1/assessment-types/:id/schema

Get the schema for an assessment type.

**Auth:** Authenticated

**Path Parameters:**

| Parameter | Type | Required | Description |
|-----------|------|----------|-------------|
| `id` | string | Yes | Assessment type ID |

**Query Parameters:**

| Parameter | Type | Required | Description |
|-----------|------|----------|-------------|
| `version` | string | No | Specific schema version |

**Response `200 OK`:**

```json
{
  "id": "coecheck",
  "version": "2.0.0",
  "schema": { },
  "sections": []
}
```

**Errors:**

| Status | Description |
|--------|-------------|
| `404` | Assessment type not found |
| `500` | Server error |

---

## 5. Assessment Type Authoring

Authoring endpoints for creating and managing assessment type drafts, sections, questions, and versioning. All endpoints require Author or Admin role.

**Base path:** `/api/v1/admin/assessment-types`

### POST /api/v1/admin/assessment-types

Create a new draft assessment type.

**Auth:** Author+

**Request Body:**

```json
{
  "title": "New Assessment Type",
  "description": "Assessment description",
  "icon": "assessment",
  "sections": [],
  "schema": {},
  "allowEditAfterCompletion": false
}
```

| Field | Type | Required | Description |
|-------|------|----------|-------------|
| `title` | string | Yes | Assessment type title |
| `description` | string | Yes | Description |
| `icon` | string | No | Icon identifier |
| `sections` | array | No | Initial sections |
| `schema` | object | No | Schema definition |
| `allowEditAfterCompletion` | boolean | No | Allow post-completion edits |
| `id` | string | No | Custom ID (auto-generated if omitted) |

**Response `201 Created`:** Created assessment type object.

**Errors:**

| Status | Description |
|--------|-------------|
| `400` | Missing or invalid required fields |
| `409` | Duplicate ID |
| `500` | Server error |

---

### PUT /api/v1/admin/assessment-types/:id

Update a draft assessment type.

**Auth:** Author+

**Path Parameters:**

| Parameter | Type | Required | Description |
|-----------|------|----------|-------------|
| `id` | string | Yes | Assessment type ID |

**Request Body:** Partial assessment type object with fields to update.

**Response `200 OK`:** Updated assessment type object.

**Errors:**

| Status | Description |
|--------|-------------|
| `400` | Empty title or invalid `allowEditAfterCompletion` |
| `404` | Assessment type not found |
| `500` | Server error |

---

### DELETE /api/v1/admin/assessment-types/:id

Delete an assessment type.

**Auth:** Author+

**Path Parameters:**

| Parameter | Type | Required | Description |
|-----------|------|----------|-------------|
| `id` | string | Yes | Assessment type ID |

**Response `200 OK`:**

```json
{
  "message": "Assessment type deleted"
}
```

**Errors:**

| Status | Description |
|--------|-------------|
| `404` | Assessment type not found |
| `500` | Server error |

---

### POST /api/v1/admin/assessment-types/:id/publish

Publish a draft assessment type.

**Auth:** Author+

**Path Parameters:**

| Parameter | Type | Required | Description |
|-----------|------|----------|-------------|
| `id` | string | Yes | Assessment type ID |

**Request Body (optional):**

```json
{
  "changeNotes": "Added new DevOps section"
}
```

| Field | Type | Required | Description |
|-------|------|----------|-------------|
| `changeNotes` | string | No | Notes describing changes in this version |

**Response `200 OK`:** Published assessment type object.

**Errors:**

| Status | Description |
|--------|-------------|
| `400` | Assessment type is not in a publishable state |
| `404` | Assessment type not found |
| `500` | Server error |

---

### GET /api/v1/admin/assessment-types/:id/draft

Get the current draft of an assessment type with normalized schema.

**Auth:** Author+

**Path Parameters:**

| Parameter | Type | Required | Description |
|-----------|------|----------|-------------|
| `id` | string | Yes | Assessment type ID |

**Response `200 OK`:** Draft assessment type object with schema.

**Errors:**

| Status | Description |
|--------|-------------|
| `404` | Assessment type not found |
| `500` | Server error |

---

### POST /api/v1/admin/assessment-types/:id/sections

Add a section to an assessment type.

**Auth:** Author+

**Path Parameters:**

| Parameter | Type | Required | Description |
|-----------|------|----------|-------------|
| `id` | string | Yes | Assessment type ID |

**Request Body:**

```json
{
  "key": "devops-practices",
  "title": "DevOps Practices",
  "description": "Evaluate DevOps maturity"
}
```

| Field | Type | Required | Description |
|-------|------|----------|-------------|
| `key` | string | No | Section key (auto-generated if omitted) |
| `title` | string | Yes | Section title |
| `description` | string | Yes | Section description |

**Response `201 Created`:** Created section object.

**Errors:**

| Status | Description |
|--------|-------------|
| `400` | Missing required fields |
| `404` | Assessment type not found |
| `409` | Duplicate section key |
| `500` | Server error |

---

### PUT /api/v1/admin/assessment-types/:id/sections/:sectionId

Update a section in an assessment type.

**Auth:** Author+

**Path Parameters:**

| Parameter | Type | Required | Description |
|-----------|------|----------|-------------|
| `id` | string | Yes | Assessment type ID |
| `sectionId` | string | Yes | Section ID or key |

**Request Body:** Partial section object with fields to update.

**Response `200 OK`:** Updated section object.

**Errors:**

| Status | Description |
|--------|-------------|
| `404` | Assessment type or section not found |
| `500` | Server error |

---

### DELETE /api/v1/admin/assessment-types/:id/sections/:sectionId

Delete a section from an assessment type.

**Auth:** Author+

**Path Parameters:**

| Parameter | Type | Required | Description |
|-----------|------|----------|-------------|
| `id` | string | Yes | Assessment type ID |
| `sectionId` | string | Yes | Section ID or key |

**Response `200 OK`:**

```json
{
  "message": "Section deleted"
}
```

**Errors:**

| Status | Description |
|--------|-------------|
| `404` | Assessment type or section not found |
| `500` | Server error |

---

### POST /api/v1/admin/assessment-types/:id/sections/:sectionId/questions

Add a question to a section.

**Auth:** Author+

**Path Parameters:**

| Parameter | Type | Required | Description |
|-----------|------|----------|-------------|
| `id` | string | Yes | Assessment type ID |
| `sectionId` | string | Yes | Section ID or key |

**Request Body:**

```json
{
  "key": "ci-cd-pipeline",
  "name": "CI/CD Pipeline",
  "description": "Evaluate CI/CD maturity",
  "level_100": "Manual deployments with no automation",
  "level_200": "Basic CI pipeline with automated builds",
  "level_300": "Full CI/CD with automated testing",
  "level_400": "Advanced pipeline with canary deployments"
}
```

| Field | Type | Required | Description |
|-------|------|----------|-------------|
| `key` | string | No | Question key (auto-generated if omitted) |
| `name` | string | Yes | Question name/title |
| `description` | string | No | Question description |
| `level_100` | string | No | Level 100 rubric description |
| `level_200` | string | No | Level 200 rubric description |
| `level_300` | string | No | Level 300 rubric description |
| `level_400` | string | No | Level 400 rubric description |

**Response `201 Created`:**

```json
{
  "key": "ci-cd-pipeline",
  "name": "CI/CD Pipeline",
  "description": "Evaluate CI/CD maturity",
  "level_100": "Manual deployments with no automation",
  "level_200": "Basic CI pipeline with automated builds",
  "level_300": "Full CI/CD with automated testing",
  "level_400": "Advanced pipeline with canary deployments"
}
```

**Errors:**

| Status | Description |
|--------|-------------|
| `400` | Missing required fields |
| `404` | Assessment type or section not found |
| `409` | Duplicate question key |
| `500` | Server error |

---

### PUT /api/v1/admin/assessment-types/:id/sections/:sectionId/questions/:questionId

Update a question in a section.

**Auth:** Author+

**Path Parameters:**

| Parameter | Type | Required | Description |
|-----------|------|----------|-------------|
| `id` | string | Yes | Assessment type ID |
| `sectionId` | string | Yes | Section ID or key |
| `questionId` | string | Yes | Question ID or key |

**Request Body:** Partial question object with fields to update.

**Response `200 OK`:** Updated question object.

**Errors:**

| Status | Description |
|--------|-------------|
| `404` | Assessment type, section, or question not found |
| `500` | Server error |

---

### DELETE /api/v1/admin/assessment-types/:id/sections/:sectionId/questions/:questionId

Delete a question from a section.

**Auth:** Author+

**Path Parameters:**

| Parameter | Type | Required | Description |
|-----------|------|----------|-------------|
| `id` | string | Yes | Assessment type ID |
| `sectionId` | string | Yes | Section ID or key |
| `questionId` | string | Yes | Question ID or key |

**Response `200 OK`:**

```json
{
  "message": "Question deleted"
}
```

**Errors:**

| Status | Description |
|--------|-------------|
| `404` | Assessment type, section, or question not found |
| `500` | Server error |

---

### GET /api/v1/admin/assessment-types/:id/versions

List all versions of an assessment type.

**Auth:** Author+

**Path Parameters:**

| Parameter | Type | Required | Description |
|-----------|------|----------|-------------|
| `id` | string | Yes | Assessment type ID |

**Response `200 OK`:**

```json
{
  "id": "coecheck",
  "currentVersion": "2.1.0",
  "publishedVersion": "2.0.0",
  "status": "draft",
  "versions": [
    {
      "version": "2.0.0",
      "publishedAt": "2025-01-10T08:00:00.000Z",
      "changeNotes": "Added cloud section"
    },
    {
      "version": "1.0.0",
      "publishedAt": "2024-12-01T08:00:00.000Z",
      "changeNotes": "Initial release"
    }
  ]
}
```

**Errors:**

| Status | Description |
|--------|-------------|
| `404` | Assessment type not found |
| `500` | Server error |

---

### GET /api/v1/admin/assessment-types/:id/versions/:version

Get a specific version snapshot.

**Auth:** Author+

**Path Parameters:**

| Parameter | Type | Required | Description |
|-----------|------|----------|-------------|
| `id` | string | Yes | Assessment type ID |
| `version` | string | Yes | Version number (e.g., `1.0.0`) |

**Response `200 OK`:** Full assessment type snapshot at the specified version.

**Errors:**

| Status | Description |
|--------|-------------|
| `400` | Invalid version format |
| `404` | Assessment type or version not found |
| `500` | Server error |

---

### POST /api/v1/admin/assessment-types/:id/rollback/:version

Rollback an assessment type draft to a previous version.

**Auth:** Author+

**Path Parameters:**

| Parameter | Type | Required | Description |
|-----------|------|----------|-------------|
| `id` | string | Yes | Assessment type ID |
| `version` | string | Yes | Version to rollback to |

**Response `200 OK`:** Assessment type object restored to the specified version (as a new draft).

**Errors:**

| Status | Description |
|--------|-------------|
| `400` | Invalid version format or missing version snapshot |
| `404` | Assessment type not found |
| `500` | Server error |

---

## 6. Groups

Group coordinator endpoints for managing assessment groups. All endpoints require Contributor role or higher.

### GET /api/v1/groups

List all groups with summary metrics.

**Auth:** Contributor+

**Response `200 OK`:**

```json
[
  {
    "id": "grp-001",
    "name": "Engineering Team",
    "description": "Backend engineering group assessment",
    "assessmentTypeKey": "coecheck",
    "dueDate": "2025-02-15T00:00:00.000Z",
    "memberCount": 12,
    "completedCount": 8,
    "createdBy": "user@example.com",
    "created": "2025-01-05T08:00:00.000Z"
  }
]
```

**Errors:**

| Status | Description |
|--------|-------------|
| `500` | Server error |

---

### POST /api/v1/groups

Create a new assessment group.

**Auth:** Contributor+

**Request Body:**

```json
{
  "name": "Engineering Team",
  "description": "Backend engineering group assessment",
  "assessmentTypeKey": "coecheck",
  "dueDate": "2025-02-15T00:00:00.000Z"
}
```

| Field | Type | Required | Description |
|-------|------|----------|-------------|
| `name` | string | Yes | Group name |
| `description` | string | No | Group description |
| `assessmentTypeKey` | string | Yes | Assessment type for the group |
| `dueDate` | string (ISO 8601) | No | Due date for completion |

**Response `201 Created`:** Created group object.

**Errors:**

| Status | Description |
|--------|-------------|
| `400` | Missing required fields |
| `500` | Server error |

---

### GET /api/v1/groups/:id

Get group details with computed metrics.

**Auth:** Contributor+

**Path Parameters:**

| Parameter | Type | Required | Description |
|-----------|------|----------|-------------|
| `id` | string | Yes | Group ID |

**Response `200 OK`:** Group object with metrics and member details.

**Errors:**

| Status | Description |
|--------|-------------|
| `404` | Group not found |
| `500` | Server error |

---

### PUT /api/v1/groups/:id

Update a group.

**Auth:** Contributor+

**Path Parameters:**

| Parameter | Type | Required | Description |
|-----------|------|----------|-------------|
| `id` | string | Yes | Group ID |

**Request Body:**

```json
{
  "name": "Updated Team Name",
  "description": "Updated description",
  "dueDate": "2025-03-01T00:00:00.000Z"
}
```

| Field | Type | Required | Description |
|-------|------|----------|-------------|
| `name` | string | No | Updated group name |
| `description` | string | No | Updated description |
| `dueDate` | string (ISO 8601) | No | Updated due date |

**Response `200 OK`:** Updated group object.

**Errors:**

| Status | Description |
|--------|-------------|
| `400` | Invalid fields |
| `404` | Group not found |
| `500` | Server error |

---

### DELETE /api/v1/groups/:id

Delete a group.

**Auth:** Contributor+

**Path Parameters:**

| Parameter | Type | Required | Description |
|-----------|------|----------|-------------|
| `id` | string | Yes | Group ID |

**Response `200 OK`:**

```json
{
  "success": true
}
```

**Errors:**

| Status | Description |
|--------|-------------|
| `404` | Group not found |
| `500` | Server error |

---

### POST /api/v1/groups/:id/invite

Invite members to a group by email.

**Auth:** Contributor+

**Path Parameters:**

| Parameter | Type | Required | Description |
|-----------|------|----------|-------------|
| `id` | string | Yes | Group ID |

**Request Body:**

```json
{
  "emails": ["user1@example.com", "user2@example.com"]
}
```

| Field | Type | Required | Description |
|-------|------|----------|-------------|
| `emails` | string[] | Yes | Array of email addresses to invite |

**Response `201 Created`:**

```json
{
  "added": ["user1@example.com"],
  "skipped": ["user2@example.com"]
}
```

**Errors:**

| Status | Description |
|--------|-------------|
| `400` | Missing or invalid emails |
| `404` | Group not found |
| `500` | Server error |

---

### DELETE /api/v1/groups/:id/members/:userId

Remove a member from a group.

**Auth:** Contributor+

**Path Parameters:**

| Parameter | Type | Required | Description |
|-----------|------|----------|-------------|
| `id` | string | Yes | Group ID |
| `userId` | string | Yes | User ID to remove |

**Response `200 OK`:**

```json
{
  "success": true
}
```

**Errors:**

| Status | Description |
|--------|-------------|
| `404` | Group or member not found |
| `500` | Server error |

---

### GET /api/v1/groups/:id/metrics

Get metrics for a group.

**Auth:** Contributor+

**Path Parameters:**

| Parameter | Type | Required | Description |
|-----------|------|----------|-------------|
| `id` | string | Yes | Group ID |

**Response `200 OK`:** Metrics object with completion rates, scores, and member statistics.

**Errors:**

| Status | Description |
|--------|-------------|
| `404` | Group not found |
| `500` | Server error |

---

## 7. AI Generation

AI-powered assessment generation from natural language prompts. Currently uses a mock generator with Azure AI Foundry integration planned.

### POST /api/v1/ai/generate

Generate an assessment type definition from a text prompt.

**Auth:** Author+

**Request Body:**

```json
{
  "prompt": "Create a DevOps maturity assessment covering CI/CD, infrastructure as code, monitoring, and incident management",
  "options": {
    "sectionCount": 4,
    "questionsPerSection": 4,
    "rubricLevels": 4
  }
}
```

| Field | Type | Required | Description |
|-------|------|----------|-------------|
| `prompt` | string | Yes | Assessment description (10–5000 characters) |
| `options` | object | No | Generation options |
| `options.sectionCount` | number | No | Number of sections (2–8, default varies) |
| `options.questionsPerSection` | number | No | Questions per section (2–6, default varies) |
| `options.rubricLevels` | number | No | Rubric levels per question (3–5, default varies) |

**Response `200 OK`:**

```json
{
  "assessment": {
    "id": "generated-abc123",
    "typeKey": "devops-maturity",
    "title": "DevOps Maturity Assessment",
    "name": "DevOps Maturity Assessment",
    "description": "Comprehensive DevOps maturity evaluation",
    "status": "draft",
    "version": "1.0.0",
    "isActive": false,
    "isDefault": false,
    "metadata": {
      "author": "AI Generator",
      "createdAt": "2025-01-15T10:00:00.000Z",
      "updatedAt": "2025-01-15T10:00:00.000Z",
      "generatedFrom": "Create a DevOps maturity assessment...",
      "theme": "devops"
    },
    "settings": {
      "allowPartialCompletion": true,
      "showProgressBar": true,
      "requireComments": false
    },
    "sections": [
      {
        "id": "section-001",
        "key": "ci-cd",
        "title": "CI/CD Pipeline",
        "description": "Continuous integration and deployment practices",
        "weight": 1,
        "questions": [
          {
            "id": "q-001",
            "key": "build-automation",
            "text": "Build Automation",
            "description": "",
            "weight": 1,
            "rubricLevels": [
              { "level": 1, "label": "Initial", "description": "Manual builds" },
              { "level": 2, "label": "Developing", "description": "Scripted builds" },
              { "level": 3, "label": "Defined", "description": "CI server with automated builds" },
              { "level": 4, "label": "Optimizing", "description": "Fully automated with quality gates" }
            ]
          }
        ]
      }
    ],
    "schemaDefinition": {
      "sections": []
    }
  },
  "generationTime": 150,
  "tokensUsed": 0,
  "model": "mock-generator",
  "theme": "devops"
}
```

**Errors:**

| Status | Description |
|--------|-------------|
| `400` | `"A non-empty prompt string is required"` — Missing or empty prompt |
| `400` | `"Prompt must be at least 10 characters long"` — Prompt too short |
| `400` | `"Prompt must not exceed 5000 characters"` — Prompt too long |
| `400` | `"sectionCount must be between 2 and 8"` — Invalid section count |
| `400` | `"questionsPerSection must be between 2 and 6"` — Invalid questions count |
| `400` | `"rubricLevels must be between 3 and 5"` — Invalid rubric levels |
| `403` | `"Author or Admin role required"` — Insufficient permissions |
| `500` | `"Failed to generate assessment"` — Server error |

---

### POST /api/v1/ai/generate-assessment

Generate an assessment schema from a natural-language prompt with structured metadata. This endpoint provides a more flexible input format and includes generation metadata in the response.

**Auth:** Author+ (optional in development mode)

**Request Body:**

```json
{
  "assessmentType": "maturity",
  "context": {
    "industry": "technology",
    "teamSize": 50,
    "organization": "ACME Corp"
  },
  "customPrompt": "Create a comprehensive DevOps maturity assessment covering CI/CD, infrastructure as code, monitoring, and incident management for enterprise teams"
}
```

| Field | Type | Required | Description |
|-------|------|----------|-------------|
| `customPrompt` | string | Yes | Assessment description (10–5000 characters) |
| `assessmentType` | string | No | Assessment category or type identifier |
| `context` | object | No | Additional context data (organization, team size, industry, etc.) |

**Response `200 OK`:**

```json
{
  "schema": {
    "name": "DevOps Maturity Assessment",
    "description": "Comprehensive DevOps maturity evaluation",
    "sections": [
      {
        "title": "CI/CD Pipeline",
        "description": "Continuous integration and deployment practices",
        "questions": [
          {
            "id": "q1",
            "text": "How automated is your build and deployment pipeline?",
            "type": "likert",
            "options": ["Initial", "Developing", "Defined", "Optimized"]
          }
        ]
      }
    ],
    "rubric": {
      "scoringType": "weighted",
      "sections": {
        "CI/CD Pipeline": {
          "weight": 0.4,
          "levels": {
            "low": { "min": 0, "max": 3, "description": "Limited automation" },
            "medium": { "min": 4, "max": 7, "description": "Moderate automation" },
            "high": { "min": 8, "max": 10, "description": "Extensive automation" }
          }
        }
      }
    }
  },
  "metadata": {
    "assessmentType": "maturity",
    "context": {
      "industry": "technology",
      "teamSize": 50,
      "organization": "ACME Corp"
    },
    "generatedAt": "2025-01-15T10:30:45.123Z",
    "processingTimeMs": 1200
  },
  "generatedAt": "2025-01-15T10:30:45.123Z"
}
```

**Response Fields:**

| Field | Type | Description |
|-------|------|-------------|
| `schema` | object | Generated assessment schema with sections, questions, and rubric |
| `schema.name` | string | Assessment title |
| `schema.description` | string | Assessment description |
| `schema.sections` | array | Array of assessment sections with questions |
| `schema.rubric` | object | Scoring rubric and levels |
| `metadata` | object | Generation metadata |
| `metadata.assessmentType` | string | Assessment type from request or inferred from prompt |
| `metadata.context` | object | Context data from request |
| `metadata.generatedAt` | string | ISO 8601 timestamp of generation |
| `metadata.processingTimeMs` | number | Time taken to generate schema (milliseconds) |
| `generatedAt` | string | ISO 8601 timestamp of generation (duplicates metadata field) |

**Operation Modes:**

- **Mock Mode** (development, no Azure credentials): Returns deterministic, keyword-aware mock schemas
- **Production Mode** (Azure OpenAI configured): Integrates with Azure AI Foundry for real AI-powered generation

**Errors:**

| Status | Description |
|--------|-------------|
| `400` | `"customPrompt is required and must be a non-empty string"` — Missing or empty prompt |
| `400` | `"customPrompt must be at least 10 characters long"` — Prompt too short |
| `400` | `"customPrompt must not exceed 5000 characters"` — Prompt too long |
| `400` | `"assessmentType must be a string if provided"` — Invalid type |
| `400` | `"context must be an object if provided"` — Invalid context |
| `403` | `"Author or Admin role required"` — Insufficient permissions (production) |
| `500` | `"Failed to generate assessment schema"` — Server error |

**Example Usage:**

```bash
# Basic usage with only prompt
curl -X POST http://localhost:3000/api/v1/ai/generate-assessment \
  -H "Content-Type: application/json" \
  -d '{
    "customPrompt": "Create a security maturity assessment for cloud infrastructure"
  }'

# Advanced usage with type and context
curl -X POST http://localhost:3000/api/v1/ai/generate-assessment \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer <token>" \
  -d '{
    "assessmentType": "security",
    "context": {
      "industry": "healthcare",
      "compliance": ["HIPAA", "HITRUST"],
      "teamSize": 100
    },
    "customPrompt": "Design a comprehensive cloud security maturity assessment considering HIPAA and HITRUST compliance requirements"
  }'
```

---

## 8. Documentation

Public documentation endpoints. No authentication required.

### GET /api/v1/documentation/help

Get help content, optionally filtered by assessment type.

**Auth:** None

**Query Parameters:**

| Parameter | Type | Required | Description |
|-----------|------|----------|-------------|
| `type` | string | No | Assessment type key for type-specific help |

**Response `200 OK`:**

```json
{
  "content": "<help-content>",
  "source": "local",
  "type": "coecheck"
}
```

> May return HTML string directly for external documentation sources.

**Errors:**

| Status | Description |
|--------|-------------|
| `500` | Server error |

---

### GET /api/v1/documentation/faqs

Get frequently asked questions.

**Auth:** None

**Response `200 OK`:**

```json
[
  {
    "id": "faq-001",
    "q": "How do I start an assessment?",
    "a": "Navigate to the dashboard and click 'New Assessment'.",
    "order": 1
  }
]
```

**Errors:**

| Status | Description |
|--------|-------------|
| `500` | Server error |

---

### GET /api/v1/documentation/guides

Get available guides.

**Auth:** None

**Response `200 OK`:** Array of guide objects.

**Errors:**

| Status | Description |
|--------|-------------|
| `500` | Server error |

---

### GET /api/v1/documentation/getting-started

Get getting-started content.

**Auth:** None

**Response `200 OK`:** JSON array or object with getting-started information.

**Errors:**

| Status | Description |
|--------|-------------|
| `500` | Server error |

---

## 9. UI Definitions

JSON-driven UI definition endpoints. GET is public; write operations require authentication.

### GET /api/v1/ui/:pageKey

Get a UI definition by page key. Falls back to local JSON files if not found in database.

**Auth:** None

**Path Parameters:**

| Parameter | Type | Required | Description |
|-----------|------|----------|-------------|
| `pageKey` | string | Yes | Page identifier (e.g., `home`, `dashboard`, `assessment`) |

**Response `200 OK`:** UI definition JSON object (structure varies by page).

**Errors:**

| Status | Description |
|--------|-------------|
| `404` | UI definition not found (no database or file fallback) |
| `500` | Server error |

---

### POST /api/v1/ui/:pageKey

Create a UI definition.

**Auth:** Authenticated

**Path Parameters:**

| Parameter | Type | Required | Description |
|-----------|------|----------|-------------|
| `pageKey` | string | Yes | Page identifier |

**Request Body:** Full UI definition JSON object.

**Response `200 OK`:**

```json
{
  "success": true
}
```

**Errors:**

| Status | Description |
|--------|-------------|
| `500` | Server error |

---

### PUT /api/v1/ui/:pageKey

Update a UI definition.

**Auth:** Authenticated

**Path Parameters:**

| Parameter | Type | Required | Description |
|-----------|------|----------|-------------|
| `pageKey` | string | Yes | Page identifier |

**Request Body:** Full UI definition JSON object.

**Response `200 OK`:**

```json
{
  "success": true
}
```

**Errors:**

| Status | Description |
|--------|-------------|
| `500` | Server error |

---

### DELETE /api/v1/ui/:pageKey

Delete a UI definition.

**Auth:** Authenticated

**Path Parameters:**

| Parameter | Type | Required | Description |
|-----------|------|----------|-------------|
| `pageKey` | string | Yes | Page identifier |

**Response `200 OK`:**

```json
{
  "success": true
}
```

**Errors:**

| Status | Description |
|--------|-------------|
| `500` | Server error |

---

## 10. User

### GET /api/v1/user

Get the current authenticated user's profile.

**Auth:** Authenticated

**Response `200 OK`:**

```json
{
  "id": "user-001",
  "displayName": "Jane Smith",
  "upn": "jane.smith@example.com",
  "email": "jane.smith@example.com",
  "roles": ["Assessment.Contributor"],
  "profile": {}
}
```

**Errors:**

| Status | Description |
|--------|-------------|
| `401` | Not authenticated |

---

### GET /api/v1/user-obo

Get the current user's Azure AD profile via On-Behalf-Of flow (Microsoft Graph).

**Auth:** OBO Token

**Response `200 OK`:**

```json
{
  "displayName": "Jane Smith",
  "mail": "jane.smith@example.com",
  "userPrincipalName": "jane.smith@example.com",
  "id": "<aad-object-id>",
  "authMethod": "obo"
}
```

> In development mode, returns a mock user object with `authMethod: "mock"`.

**Errors:**

| Status | Description |
|--------|-------------|
| `500` | Server error or OBO token acquisition failure |

---

### GET /api/v1/user-obo/photo

Get the current user's profile photo.

**Auth:** OBO Token

**Response `200 OK`:**

```json
{
  "photo": "data:image/jpeg;base64,<base64-encoded-image>",
  "authMethod": "obo"
}
```

> Returns `{ "message": "No photo available", "authMethod": "obo" }` with status `404` if no photo exists.

**Errors:**

| Status | Description |
|--------|-------------|
| `404` | No photo available |
| `500` | Server error |

---

### GET /api/v1/user-obo/calendar

Get the current user's calendar events.

**Auth:** OBO Token

**Response `200 OK`:**

```json
{
  "value": [
    {
      "subject": "Team Standup",
      "start": { "dateTime": "2025-01-15T09:00:00.000Z" },
      "end": { "dateTime": "2025-01-15T09:30:00.000Z" }
    }
  ],
  "authMethod": "obo"
}
```

> In development mode, returns mock calendar data with `authMethod: "mock"`.

**Errors:**

| Status | Description |
|--------|-------------|
| `500` | Server error |

---

## 11. Admin — Users

User management endpoints. All require Admin role.

### GET /api/v1/admin/users

List all users with pagination and search.

**Auth:** Admin

**Query Parameters:**

| Parameter | Type | Required | Description |
|-----------|------|----------|-------------|
| `page` | number | No | Page number (default: 1) |
| `pageSize` | number | No | Results per page (default: 20) |
| `search` | string | No | Search by name or email |

**Response `200 OK`:**

```json
{
  "items": [
    {
      "id": "user-001",
      "displayName": "Jane Smith",
      "upn": "jane.smith@example.com",
      "roles": ["Assessment.Contributor"],
      "status": "active",
      "lastLogin": "2025-01-14T16:00:00.000Z"
    }
  ],
  "total": 150,
  "page": 1,
  "pageSize": 20,
  "totalPages": 8
}
```

**Errors:**

| Status | Description |
|--------|-------------|
| `500` | Server error |

---

### GET /api/v1/admin/users/:id

Get a specific user by ID.

**Auth:** Admin

**Path Parameters:**

| Parameter | Type | Required | Description |
|-----------|------|----------|-------------|
| `id` | string | Yes | User ID |

**Response `200 OK`:** User object with full profile details.

**Errors:**

| Status | Description |
|--------|-------------|
| `404` | User not found |
| `500` | Server error |

---

### PUT /api/v1/admin/users/:id/role

Update a user's role.

**Auth:** Admin

**Path Parameters:**

| Parameter | Type | Required | Description |
|-----------|------|----------|-------------|
| `id` | string | Yes | User ID |

**Request Body:**

```json
{
  "role": "Assessment.Contributor"
}
```

| Field | Type | Required | Description |
|-------|------|----------|-------------|
| `role` | string | Yes | New role (`Assessment.Reader`, `Assessment.Contributor`, `Assessment.Author`, `Assessment.Admin`, `Platform.Admin`) |

**Response `200 OK`:** Updated user object. May include a `warning` field if role change has implications.

**Errors:**

| Status | Description |
|--------|-------------|
| `400` | Invalid role value |
| `404` | User not found |
| `500` | Server error |

---

### GET /api/v1/admin/users/:id/groups

Get Azure AD group memberships for a user.

**Auth:** Admin

**Path Parameters:**

| Parameter | Type | Required | Description |
|-----------|------|----------|-------------|
| `id` | string | Yes | User ID |

**Response `200 OK`:**

```json
{
  "userId": "user-001",
  "displayName": "Jane Smith",
  "currentRole": "Assessment.Contributor",
  "groupMappings": [],
  "source": "direct"
}
```

**Errors:**

| Status | Description |
|--------|-------------|
| `404` | User not found |
| `500` | Server error |

---

### PUT /api/v1/admin/users/:id/status

Update a user's account status.

**Auth:** Admin

**Path Parameters:**

| Parameter | Type | Required | Description |
|-----------|------|----------|-------------|
| `id` | string | Yes | User ID |

**Request Body:**

```json
{
  "status": "active"
}
```

| Field | Type | Required | Description |
|-------|------|----------|-------------|
| `status` | string | Yes | `active` or `inactive` |

**Response `200 OK`:** Updated user object.

**Errors:**

| Status | Description |
|--------|-------------|
| `400` | Invalid status value |
| `404` | User not found |
| `500` | Server error |

---

### GET /api/v1/admin/activity

Get activity log with filtering and pagination.

**Auth:** Admin

**Query Parameters:**

| Parameter | Type | Required | Description |
|-----------|------|----------|-------------|
| `page` | number | No | Page number |
| `pageSize` | number | No | Results per page |
| `userId` | string | No | Filter by user ID |
| `action` | string | No | Filter by action type |
| `startDate` | string (ISO 8601) | No | Filter from date |
| `endDate` | string (ISO 8601) | No | Filter to date |

**Response `200 OK`:** Paginated activity log object.

**Errors:**

| Status | Description |
|--------|-------------|
| `500` | Server error |

---

## 12. Admin — Teams

Team management endpoints. All require Admin role.

### GET /api/v1/admin/teams

List all teams.

**Auth:** Admin

**Response `200 OK`:**

```json
[
  {
    "id": "team-001",
    "name": "Platform Engineering",
    "description": "Core platform team",
    "memberCount": 8
  }
]
```

**Errors:**

| Status | Description |
|--------|-------------|
| `500` | Server error |

---

### POST /api/v1/admin/teams

Create a new team.

**Auth:** Admin

**Request Body:**

```json
{
  "name": "Platform Engineering",
  "description": "Core platform team"
}
```

| Field | Type | Required | Description |
|-------|------|----------|-------------|
| `name` | string | Yes | Team name |
| `description` | string | No | Team description |

**Response `201 Created`:** Created team object.

**Errors:**

| Status | Description |
|--------|-------------|
| `400` | Missing team name |
| `500` | Server error |

---

### GET /api/v1/admin/teams/:id

Get team details.

**Auth:** Admin

**Path Parameters:**

| Parameter | Type | Required | Description |
|-----------|------|----------|-------------|
| `id` | string | Yes | Team ID |

**Response `200 OK`:** Full team object with member list.

**Errors:**

| Status | Description |
|--------|-------------|
| `404` | Team not found |
| `500` | Server error |

---

### PUT /api/v1/admin/teams/:id

Update a team.

**Auth:** Admin

**Path Parameters:**

| Parameter | Type | Required | Description |
|-----------|------|----------|-------------|
| `id` | string | Yes | Team ID |

**Request Body:**

```json
{
  "name": "Updated Team Name",
  "description": "Updated description"
}
```

| Field | Type | Required | Description |
|-------|------|----------|-------------|
| `name` | string | No | Updated name (cannot be empty) |
| `description` | string | No | Updated description |

**Response `200 OK`:** Updated team object.

**Errors:**

| Status | Description |
|--------|-------------|
| `400` | Empty team name |
| `404` | Team not found |
| `500` | Server error |

---

### DELETE /api/v1/admin/teams/:id

Delete a team.

**Auth:** Admin

**Path Parameters:**

| Parameter | Type | Required | Description |
|-----------|------|----------|-------------|
| `id` | string | Yes | Team ID |

**Response `200 OK`:**

```json
{
  "success": true
}
```

**Errors:**

| Status | Description |
|--------|-------------|
| `404` | Team not found |
| `500` | Server error |

---

### POST /api/v1/admin/teams/:id/members

Add a member to a team.

**Auth:** Admin

**Path Parameters:**

| Parameter | Type | Required | Description |
|-----------|------|----------|-------------|
| `id` | string | Yes | Team ID |

**Request Body:**

```json
{
  "userId": "user-001"
}
```

| Field | Type | Required | Description |
|-------|------|----------|-------------|
| `userId` | string | Yes | User ID to add |

**Response `201 Created`:** Member object.

**Errors:**

| Status | Description |
|--------|-------------|
| `400` | Missing user ID |
| `404` | Team not found |
| `409` | User already a member |
| `500` | Server error |

---

### DELETE /api/v1/admin/teams/:id/members/:userId

Remove a member from a team.

**Auth:** Admin

**Path Parameters:**

| Parameter | Type | Required | Description |
|-----------|------|----------|-------------|
| `id` | string | Yes | Team ID |
| `userId` | string | Yes | User ID to remove |

**Response `200 OK`:**

```json
{
  "success": true
}
```

**Errors:**

| Status | Description |
|--------|-------------|
| `404` | Team or member not found |
| `500` | Server error |

---

## 13. Admin — Config

System configuration management. All require Admin role.

### GET /api/v1/admin/config

Get the full system configuration.

**Auth:** Admin

**Response `200 OK`:** System configuration object with all sections.

**Errors:**

| Status | Description |
|--------|-------------|
| `500` | Server error |

---

### PUT /api/v1/admin/config

Update the full system configuration.

**Auth:** Admin

**Request Body:** Complete configuration object.

**Response `200 OK`:**

```json
{
  "message": "Configuration updated",
  "config": { }
}
```

**Errors:**

| Status | Description |
|--------|-------------|
| `400` | Invalid configuration body |
| `500` | Server error |

---

### GET /api/v1/admin/config/:section

Get a specific configuration section.

**Auth:** Admin

**Path Parameters:**

| Parameter | Type | Required | Description |
|-----------|------|----------|-------------|
| `section` | string | Yes | Configuration section name |

**Response `200 OK`:** Configuration section object.

**Errors:**

| Status | Description |
|--------|-------------|
| `400` | Invalid section name |
| `500` | Server error |

---

### PUT /api/v1/admin/config/:section

Update a specific configuration section.

**Auth:** Admin

**Path Parameters:**

| Parameter | Type | Required | Description |
|-----------|------|----------|-------------|
| `section` | string | Yes | Configuration section name |

**Request Body:** Section configuration object.

**Response `200 OK`:**

```json
{
  "message": "Section updated",
  "section": { }
}
```

**Errors:**

| Status | Description |
|--------|-------------|
| `400` | Invalid section name or body |
| `500` | Server error |

---

## 14. Admin — Data

Database management and seeding endpoints. All require Admin role.

### GET /api/v1/admin/database-status

Get the current database status and available collections.

**Auth:** Admin

**Response `200 OK`:**

```json
{
  "mode": "cosmos",
  "collections": ["Assessments", "AssessmentTypes", "Users"],
  "discoveredTypes": ["coecheck", "ghskills"]
}
```

**Errors:**

| Status | Description |
|--------|-------------|
| `500` | Server error |

---

### GET /api/v1/admin/seed/status

Get the current seed status.

**Auth:** Admin

**Response `200 OK`:** Seed status object from the seeding service.

**Errors:**

| Status | Description |
|--------|-------------|
| `500` | Server error |

---

### POST /api/v1/admin/seed

Seed all data (assessment types, UI definitions, etc.).

**Auth:** Admin

**Request Body:**

```json
{
  "type": "coecheck",
  "dryRun": true
}
```

| Field | Type | Required | Description |
|-------|------|----------|-------------|
| `type` | string | No | Specific type to seed (seeds all if omitted) |
| `dryRun` | boolean | No | Preview changes without applying |

**Response `200 OK`:**

```json
{
  "message": "Seed completed",
  "seeded": ["coecheck", "ghskills"],
  "errors": [],
  "summary": { }
}
```

**Errors:**

| Status | Description |
|--------|-------------|
| `500` | Server error |

---

### POST /api/v1/admin/seed/assessment-types

Seed assessment type data only.

**Auth:** Admin

**Request Body:**

```json
{
  "type": "coecheck",
  "dryRun": false
}
```

| Field | Type | Required | Description |
|-------|------|----------|-------------|
| `type` | string | No | Specific type to seed |
| `dryRun` | boolean | No | Preview changes without applying |

**Response `200 OK`:**

```json
{
  "message": "Assessment types seeded",
  "seeded": [],
  "errors": [],
  "summary": { }
}
```

**Errors:**

| Status | Description |
|--------|-------------|
| `500` | Server error |

---

### POST /api/v1/admin/seed/ui-definitions

Seed UI definition data only.

**Auth:** Admin

**Request Body:**

```json
{
  "type": "coecheck",
  "dryRun": false
}
```

| Field | Type | Required | Description |
|-------|------|----------|-------------|
| `type` | string | No | Specific type to seed |
| `dryRun` | boolean | No | Preview changes without applying |

**Response `200 OK`:**

```json
{
  "message": "UI definitions seeded",
  "seeded": [],
  "errors": [],
  "summary": { }
}
```

**Errors:**

| Status | Description |
|--------|-------------|
| `500` | Server error |

---

### POST /api/v1/admin/reset-defaults

Reset all data to factory defaults.

**Auth:** Admin

**Response `200 OK`:**

```json
{
  "message": "Defaults restored",
  "seeded": [],
  "errors": [],
  "summary": { }
}
```

**Errors:**

| Status | Description |
|--------|-------------|
| `500` | Server error |

---

### GET /api/v1/admin/app-insights-status

Get Application Insights configuration status.

**Auth:** Admin

**Response `200 OK`:**

```json
{
  "configured": true,
  "instrumentationKey": "<masked>"
}
```

---

## 15. Admin — FAQs

FAQ management endpoints. All require Admin role.

### GET /api/v1/admin/faqs

List all FAQs sorted by order.

**Auth:** Admin

**Response `200 OK`:**

```json
[
  {
    "id": "faq-001",
    "q": "How do I start an assessment?",
    "a": "Navigate to the dashboard and click 'New Assessment'.",
    "order": 1
  }
]
```

---

### POST /api/v1/admin/faqs

Create a new FAQ.

**Auth:** Admin

**Request Body:**

```json
{
  "q": "How do I start an assessment?",
  "a": "Navigate to the dashboard and click 'New Assessment'."
}
```

| Field | Type | Required | Description |
|-------|------|----------|-------------|
| `id` | string | No | Custom ID (auto-generated if omitted) |
| `q` | string | Yes | Question text |
| `a` | string | Yes | Answer text |

**Response `201 Created`:** Created FAQ object.

**Errors:**

| Status | Description |
|--------|-------------|
| `400` | Missing `q` or `a` field |
| `409` | Duplicate FAQ ID |
| `500` | Server error |

---

### PUT /api/v1/admin/faqs/:id

Update an existing FAQ.

**Auth:** Admin

**Path Parameters:**

| Parameter | Type | Required | Description |
|-----------|------|----------|-------------|
| `id` | string | Yes | FAQ ID |

**Request Body:**

```json
{
  "q": "Updated question?",
  "a": "Updated answer.",
  "order": 2
}
```

| Field | Type | Required | Description |
|-------|------|----------|-------------|
| `q` | string | No | Updated question |
| `a` | string | No | Updated answer |
| `order` | number | No | Display order |

**Response `200 OK`:** Updated FAQ object.

**Errors:**

| Status | Description |
|--------|-------------|
| `404` | FAQ not found |
| `500` | Server error |

---

### DELETE /api/v1/admin/faqs/:id

Delete a FAQ.

**Auth:** Admin

**Path Parameters:**

| Parameter | Type | Required | Description |
|-----------|------|----------|-------------|
| `id` | string | Yes | FAQ ID |

**Response `200 OK`:**

```json
{
  "success": true
}
```

**Errors:**

| Status | Description |
|--------|-------------|
| `404` | FAQ not found |
| `500` | Server error |

---

### PUT /api/v1/admin/faqs (bulk reorder)

Bulk update FAQ ordering.

**Auth:** Admin

**Request Body:**

```json
{
  "faqs": [
    { "id": "faq-001", "order": 1 },
    { "id": "faq-002", "order": 2 }
  ]
}
```

| Field | Type | Required | Description |
|-------|------|----------|-------------|
| `faqs` | array | Yes | Array of FAQ objects with updated order |

**Response `200 OK`:** Updated FAQ array.

**Errors:**

| Status | Description |
|--------|-------------|
| `400` | Missing or invalid `faqs` array |
| `500` | Server error |

---

## 16. Admin — Group Mappings

Azure AD group-to-role mapping management. All require Admin role. Gated by the `user-management` feature flag.

### GET /api/v1/admin/group-mappings

List all group-to-role mappings.

**Auth:** Admin

**Response `200 OK`:**

```json
[
  {
    "groupId": "<aad-group-id>",
    "groupName": "Engineering Admins",
    "role": "Assessment.Admin",
    "description": "Maps AAD group to admin role"
  }
]
```

**Errors:**

| Status | Description |
|--------|-------------|
| `500` | Server error |

---

### POST /api/v1/admin/group-mappings

Create a new group-to-role mapping.

**Auth:** Admin

**Request Body:**

```json
{
  "groupId": "<aad-group-id>",
  "groupName": "Engineering Admins",
  "role": "Assessment.Admin",
  "description": "Maps AAD group to admin role"
}
```

| Field | Type | Required | Description |
|-------|------|----------|-------------|
| `groupId` | string | Yes | Azure AD group ID |
| `groupName` | string | Yes | Display name for the group |
| `role` | string | Yes | Role to assign (`Assessment.Reader`, `Assessment.Contributor`, `Assessment.Author`, `Assessment.Admin`, `Platform.Admin`) |
| `description` | string | No | Mapping description |

**Response `201 Created`:** Created mapping object.

**Errors:**

| Status | Description |
|--------|-------------|
| `400` | Missing or invalid `groupId`, `groupName`, or `role` |
| `409` | Duplicate mapping for group ID |
| `500` | Server error |

---

### PUT /api/v1/admin/group-mappings/:groupId

Update a group mapping.

**Auth:** Admin

**Path Parameters:**

| Parameter | Type | Required | Description |
|-----------|------|----------|-------------|
| `groupId` | string | Yes | Azure AD group ID |

**Request Body:**

```json
{
  "groupName": "Updated Group Name",
  "role": "Assessment.Contributor",
  "description": "Updated description"
}
```

| Field | Type | Required | Description |
|-------|------|----------|-------------|
| `groupName` | string | No | Updated group name |
| `role` | string | No | Updated role |
| `description` | string | No | Updated description |

**Response `200 OK`:** Updated mapping object.

**Errors:**

| Status | Description |
|--------|-------------|
| `400` | Invalid role value |
| `404` | Mapping not found |
| `500` | Server error |

---

### DELETE /api/v1/admin/group-mappings/:groupId

Delete a group mapping.

**Auth:** Admin

**Path Parameters:**

| Parameter | Type | Required | Description |
|-----------|------|----------|-------------|
| `groupId` | string | Yes | Azure AD group ID |

**Response `200 OK`:**

```json
{
  "success": true
}
```

**Errors:**

| Status | Description |
|--------|-------------|
| `404` | Mapping not found |
| `500` | Server error |

---

### GET /api/v1/admin/group-mappings/settings

Get group mapping settings.

**Auth:** Admin

**Response `200 OK`:**

```json
{
  "enabled": true,
  "source": "azure-ad",
  "fallbackToDirectRoles": true
}
```

**Errors:**

| Status | Description |
|--------|-------------|
| `500` | Server error |

---

### PUT /api/v1/admin/group-mappings/settings

Update group mapping settings.

**Auth:** Admin

**Request Body:**

```json
{
  "enabled": true,
  "source": "azure-ad",
  "fallbackToDirectRoles": true
}
```

| Field | Type | Required | Description |
|-------|------|----------|-------------|
| `enabled` | boolean | No | Enable/disable group mapping |
| `source` | string | No | Mapping source |
| `fallbackToDirectRoles` | boolean | No | Fall back to direct role assignments |

**Response `200 OK`:** Updated settings object.

**Errors:**

| Status | Description |
|--------|-------------|
| `500` | Server error |

---

## 17. Feature Flags

Feature flag management. List endpoints are public; admin endpoints have no additional auth enforcement in the route file.

### GET /api/v1/flags

List all feature flags with evaluated values for the current context.

**Auth:** None

**Response `200 OK`:**

```json
[
  {
    "id": "user-management",
    "label": "User Management",
    "enabled": true,
    "status": "active"
  }
]
```

**Errors:**

| Status | Description |
|--------|-------------|
| `500` | Server error |

---

### GET /api/v1/flags/admin

List all feature flags with full admin details.

**Auth:** None (no route-level enforcement)

**Response `200 OK`:**

```json
{
  "flags": [
    {
      "id": "user-management",
      "label": "User Management",
      "enabled": true,
      "status": "active",
      "description": "Enables user management features"
    }
  ]
}
```

**Errors:**

| Status | Description |
|--------|-------------|
| `500` | Server error |

---

### PUT /api/v1/flags/admin/:flagId

Update a feature flag.

**Auth:** None (no route-level enforcement)

**Path Parameters:**

| Parameter | Type | Required | Description |
|-----------|------|----------|-------------|
| `flagId` | string | Yes | Feature flag ID |

**Request Body:**

```json
{
  "enabled": true,
  "status": "active",
  "label": "User Management"
}
```

| Field | Type | Required | Description |
|-------|------|----------|-------------|
| `enabled` | boolean | No | Enable/disable flag |
| `status` | string | No | Flag status |
| `label` | string | No | Display label |

**Response `200 OK`:**

```json
{
  "message": "Flag updated",
  "flag": { }
}
```

**Errors:**

| Status | Description |
|--------|-------------|
| `400` | Invalid body or status value |
| `404` | Flag not found |
| `500` | Server error |

---

## 18. Telemetry

Client-side telemetry ingestion. No authentication required.

### POST /api/v1/telemetry

Submit telemetry events.

**Auth:** None

**Request Body:**

```json
{
  "events": [
    {
      "type": "pageView",
      "name": "Dashboard",
      "timestamp": "2025-01-15T10:00:00.000Z",
      "properties": {
        "duration": 1500,
        "referrer": "/home"
      }
    }
  ]
}
```

| Field | Type | Required | Description |
|-------|------|----------|-------------|
| `events` | array | Yes | Array of event objects |
| `events[].type` | string | Yes | Event type (e.g., `pageView`, `action`, `error`) |
| `events[].name` | string | Yes | Event name |
| `events[].timestamp` | string | No | ISO 8601 timestamp |
| `events[].properties` | object | No | Additional event properties |

**Response `200 OK`:**

```json
{
  "accepted": 1
}
```

**Errors:**

| Status | Description |
|--------|-------------|
| `400` | Empty, non-array, or too many events |

---

## 19. Schema

Schema endpoints for retrieving assessment scoring schemas. Require authentication in production.

### GET /api/v1/schema

Get the latest assessment schema.

**Auth:** Authenticated

**Response `200 OK`:** Schema document object.

---

### GET /api/v1/schema/:assessmentType

Get schema for a specific assessment type.

**Auth:** Authenticated

**Path Parameters:**

| Parameter | Type | Required | Description |
|-----------|------|----------|-------------|
| `assessmentType` | string | Yes | Assessment type key (e.g., `coecheck`, `ghskills`) |

**Response `200 OK`:** Schema JSON for the specified assessment type. Falls back to `coecheck` schema if not found.

**Errors:**

| Status | Description |
|--------|-------------|
| `404` | Schema not found |
| `500` | Server error |

---

## Common Error Responses

All error responses follow a consistent JSON format:

### 400 Bad Request

```json
{
  "error": "Descriptive error message"
}
```

### 401 Unauthorized

```json
{
  "error": "Authentication required"
}
```

### 403 Forbidden

```json
{
  "error": "Insufficient permissions"
}
```

### 404 Not Found

```json
{
  "error": "Resource not found"
}
```

### 409 Conflict

```json
{
  "error": "Resource already exists"
}
```

### 500 Internal Server Error

```json
{
  "error": "Internal server error"
}
```

### API Version Errors

Requests to unsupported API versions return:

```json
{
  "error": "API version not supported"
}
```

### Global 404 (API routes)

Any unmatched `/api/*` path returns:

- **Status:** `404`
- **Body:** `"No content could be located at this URL."`

---

*Generated from source code analysis. 108 endpoints across 19 groups.*
