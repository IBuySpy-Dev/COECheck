# Static Publishing Implementation Roadmap

**Document Date**: May 3, 2026  
**Status**: Ready for Implementation  
**Owner**: Sprint 2 Planning Team  

## Overview

This roadmap defines the phased approach to implementing static publishing for NextRung. Based on the cost analysis, we are adopting a **hybrid approach (Option 3)** that maintains our backend while adding static export and CDN caching layers.

## Phase 1: Export Functionality (Sprint 2)

**Timeline**: Current Sprint  
**Effort**: 8-10 story points  
**Priority**: Critical  

### Deliverables

1. **Export Schema Definition** - `docs/EXPORT_SCHEMA.json`
2. **Example Export Data** - `docs/export-example.json`
3. **Export API Endpoint** - `app/routes/export.js` with:
   - `GET /api/export/assessments`
   - Query filtering: teamIds, assessmentTypes, date range
   - CSV export format support
4. **Route Registration** - Production & development configs updated
5. **Testing** - All 945 tests passing

### Definition of Done

- [x] Export endpoint returns valid JSON matching schema
- [x] All user-accessible data included in export
- [x] Query parameters for filtering work correctly
- [x] Role-based access control enforced
- [x] CSV export format working for results
- [x] Tests passing (unit + integration)
- [x] Documentation complete
- [x] No performance regression

### Security Considerations

- Authentication Required: Only authenticated users can export
- Role-Based Filtering: Users cannot see teams they don't belong to
- Data Classification: Exports marked 'confidential' in metadata
- Audit Trail: Log all export requests with timestamp, user, filters
- Rate Limiting: 5 exports/hour per user (future enhancement)

---

## Phase 2: Static Cache Layer (Sprint 3)

**Timeline**: Sprint 3 (tentative)  
**Effort**: 6-8 story points  
**Priority**: High  

### Deliverables

1. Azure CDN Configuration (30-minute TTL for read-only endpoints)
2. Cache Invalidation Strategy (on-demand for writes)
3. Monitoring & Metrics Dashboard
4. Load test validation

### Caching Policy

| Endpoint | TTL | Notes |
|----------|-----|-------|
| GET /api/assessments | 30 min | Cache hits reduce DB load |
| GET /api/assessments/:id | 1 hr | Stable content |
| POST/PATCH/DELETE | N/A | Invalidate related cache |

### Cost Impact: -$15 to +$25/month (net savings expected)

---

## Phase 3: Evaluate Azure SWA (Q3 2026)

**Timeline**: Q3 2026 or after Phase 2 metrics  
**Priority**: Medium (deferred)  

### Decision Gates

- Does Phase 2 meet performance targets?
- Is 10-15% cost savings worth migration effort?
- Can team commit 2-3 weeks for migration?

### If Proceeding

- Pre-rendered pages for assessments
- Hybrid backend + SWA frontend
- Canary deployment testing (5% traffic first)

---

## Cost Projection

| Phase | Timeline | Cost | Savings |
|-------|----------|------|---------|
| Current | Now | $150/month | - |
| Phase 1 | Sprint 2 | $150/month | No change |
| Phase 2 | Sprint 3 | $125-135/month | -$15-25 |
| Phase 3 | Q3 2026 | $140-150/month | Depends on migration |

---

## Success Metrics

### Phase 1 (Export)
- Export endpoint uptime: 99.9%
- Response time (< 100 items): < 1s
- Schema validation: 100% compliant
- Adoption rate: > 5 exports/week by Sprint 3

### Phase 2 (CDN)
- Cache hit rate: > 75%
- P95 response time: < 100ms (cached)
- Cost reduction: 10-20%
- Availability: 99.95% → 99.99%

---

## Rollback Strategy

| Phase | Rollback Time | Risk Level |
|-------|---------------|-----------|
| Phase 1 | Feature flag | Low |
| Phase 2 | < 5 minutes (DNS switch) | Low |
| Phase 3 | 5-15 minutes (traffic cutover) | Medium |

---

## Next Steps

1. ✅ Phase 1 implementation (Sprint 2)
2. Review metrics from Phase 1
3. Plan Phase 2 for Sprint 3 (if approved)
4. Collect 6+ weeks of production data before Phase 3 decision

**Document Version**: 1.0  
**Last Updated**: May 3, 2026  
**Owner**: Engineering Lead  
