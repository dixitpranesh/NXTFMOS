# Phase 10 — Implementation Roadmap

## FMOS Implementation Plan

**Total Duration:** ~44 weeks (11 months) | **Teams:** 4 parallel squads

---

## Phase 0: Foundation (Weeks 1–6)

### Objectives
Establish monorepo, CI/CD, database, authentication, tenancy, and shared packages.

### Modules
M-01 Identity, M-02 Tenancy, M-03 Billing (skeleton), Shared packages, Infrastructure

### Dependencies
None (greenfield)

### Complexity: Medium

### Development Order
1. Monorepo setup (Turborepo, ESLint, Prettier, TypeScript)
2. Prisma schema v1 (auth + org tables)
3. Fastify bootstrap + middleware chain
4. Auth module (register, login, refresh, logout)
5. RBAC seed (roles + 19 permissions)
6. Organization + member management
7. React app shell (router, auth, layouts)
8. Docker compose (MySQL, Redis, MinIO)
9. CI/CD pipeline (lint, test, migrate)
10. Subscription plan seed + capacity service skeleton

### Parallel Opportunities
- **Team Alpha:** Backend auth + tenancy
- **Team Delta:** Frontend auth pages + layouts
- **DevOps:** Docker, CI/CD, environments

### Deliverables
- Working auth flow end-to-end
- RBAC enforced on all routes
- Prisma migrations 001-002
- CI green on main branch
- Dev environment documented

### Acceptance Criteria
- User can register, login, create org, invite member
- Cross-tenant query returns 403/404
- All 19 permissions seeded and testable

### Risks
- Payment provider selection delay (TD-005) — use stub billing

---

## Phase 1: Spatial Core (Weeks 7–14)

### Objectives
Project management, spatial hierarchy, 2D canvas with wall-first drawing.

### Modules
M-04 Spatial CAD (partial), M-13 Templates (stub)

### Dependencies
Phase 0 complete

### Complexity: **High**

### Development Order
1. Prisma migrations 003 (projects, spatial_nodes)
2. Spatial CRUD APIs
3. Project list/create UI
4. WorkspaceLayout shell (S-006e)
5. Konva.js Canvas2D — wall drawing, snapping
6. Hierarchy tree panel
7. Node properties form
8. Edit lock middleware (stub for BR-011)
9. Optimistic save with debounce

### Parallel Opportunities
- **Team Beta:** Backend spatial + frontend canvas (tight coupling — daily sync)
- **Team Alpha:** Capacity checks on project/module creation

### Deliverables
- Full spatial hierarchy CRUD
- 2D wall-first canvas functional
- Project dashboard

### Acceptance Criteria
- Create building → floor → room → wall → module hierarchy
- Module requires attachment_ref_v3
- Canvas snapping works on wall vectors

### Risks
- Konva learning curve — spike in Week 7
- Q-003 data model decision must be finalized (Gate G-01)

---

## Phase 2: Engineering Core (Weeks 15–22)

### Objectives
Rule engine, panel generation, material assignment, 3D viewport, BOM.

### Modules
M-05 Rules, M-06 Materials, M-07 BOM, M-04 3D sync

### Dependencies
Phase 1 spatial core

### Complexity: **Very High**

### Development Order
1. Prisma migrations 004-006 (materials, rules, panels)
2. Rule registry CRUD (S-006g)
3. JSON schema validation for manufacturing_rule_json
4. Server RuleEngineService (authoritative — Q-010)
5. Panel generation pipeline (F-001)
6. Material resolver (F-002)
7. material_inventory table (Q-001)
8. Three.js Viewport3D + SpatialSyncBridge
9. Client diagnostic rule preview
10. BOMService + tax computation
11. Seed 17 missing rule types (Q-028)

### Parallel Opportunities
- **Team Beta:** 3D viewport + sync bridge
- **Team Gamma:** Panel generation + material resolver
- **Team Delta:** BOM UI + rule manager UI

### Deliverables
- Panel generation within ±0.5mm
- 2D/3D bidirectional sync
- Authoritative BOM with GST
- Rule manager admin UI

### Acceptance Criteria
- AC-F001-01, AC-F002-01, AC-F004-01, AC-F005-01
- Server BOM differs from client preview → logged (BR-054)

### Risks
- Q-010 drift if client calculates panels — enforce server-only
- Q-028 incomplete rules block validation — seed before testing

---

## Phase 3: Commercial Workflow (Weeks 23–28)

### Objectives
Quote lifecycle, external portal, billing integration.

### Modules
M-08 Quotes, M-11 Portal, M-03 Billing (complete)

### Dependencies
Phase 2 BOM + validation

### Complexity: High

### Development Order
1. Prisma migrations 007 (quotes, snapshots)
2. Quote state machine service
3. Structural snapshot job
4. Edit lock enforcement (BR-011)
5. Quote UI panel in workspace
6. External portal (S-008) — token + OTP
7. Email/SMS integration
8. Payment gateway integration (Razorpay MVP)
9. Dunning job skeleton
10. Quote revision history

### Parallel Opportunities
- **Team Delta:** Quote UI + portal frontend
- **Team Alpha:** Billing + payment webhooks
- **Team Beta:** Snapshot job + edit lock middleware

### Deliverables
- Full quote workflow draft → factory
- Client portal with OTP approval
- Subscription billing functional

### Acceptance Criteria
- AC-F006-01 (post-approval edits blocked)
- AC-F009-01 (capacity limits enforced)
- Portal approve triggers quote transition

### Risks
- Payment provider API changes — abstract behind BillingService interface

---

## Phase 4: Manufacturing Pipeline (Weeks 29–36)

### Objectives
Nesting optimization, CNC export, manufacturing dashboard.

### Modules
M-09 Nesting, M-10 CNC Export

### Dependencies
Phase 3 (approved quotes required)

### Complexity: **Very High**

### Development Order
1. Prisma migrations 008 (optimization, cutlist, cnc)
2. BullMQ worker setup
3. Guillotine nesting algorithm (TypeScript)
4. Nesting job producer + processor
5. Optimization status polling + SSE events
6. Manufacturing dashboard UI (S-014)
7. CNC boring validation
8. Cutlist, edge-band, G-code generators
9. S3 file storage for exports
10. Sheet layout visualization

### Parallel Opportunities
- **Team Gamma:** Nesting algorithm + worker (core focus)
- **Team Beta:** Manufacturing UI + SSE
- **Team Delta:** Export download UI

### Deliverables
- Async nesting with guillotine algorithm
- CNC export (cutlist, edge-band, G-code)
- Manufacturing dashboard

### Acceptance Criteria
- AC-F003-01, AC-F007-01
- Nesting completes without UI lockup
- Export blocked without boring points

### Risks
- ILP deferred — guillotine may yield suboptimal layouts (document for stakeholders)
- Nesting performance on 200+ panels — benchmark early

---

## Phase 5: Enterprise Features (Weeks 37–40)

### Objectives
API keys, webhooks, SSE, templates, GDPR, floor plan export.

### Modules
M-12 Integrations, M-13 Templates, M-14 Platform Admin, F-014 Export

### Dependencies
Phase 4 complete

### Complexity: Medium

### Development Order
1. Prisma migrations 009-010
2. API key provisioning
3. Webhook dispatch with HMAC
4. SSE event stream
5. Template CRUD + apply
6. GDPR export/erasure jobs
7. Floor plan export (DXF, SVG, PNG)
8. Platform admin console (S-016)
9. Inventory management UI (S-018)

### Deliverables
- Integration settings page
- GDPR compliance features
- Template library

### Acceptance Criteria
- Webhook delivered with valid signature
- GDPR export produces complete org data
- Floor plan exports in 3 formats

---

## Phase 6: Hardening & UAT (Weeks 41–44)

### Objectives
Performance tuning, security audit, E2E testing, UAT, production deployment.

### Modules
All — cross-cutting

### Development Order
1. k6 load testing against NFR targets
2. OWASP ZAP security scan
3. E2E test suite completion
4. Performance optimization (caching, queries)
5. Accessibility audit (WCAG)
6. Production deployment runbook
7. UAT with stakeholders
8. Bug fix sprint
9. Production go-live

### Deliverables
- Performance test report
- Security audit report
- UAT sign-off
- Production deployment

### Acceptance Criteria
- All P1 acceptance criteria pass
- NFR targets met
- Zero critical/high security findings

---

## Phase Dependency Graph

```
Phase 0 (Foundation)
    │
    ▼
Phase 1 (Spatial) ──────────────────────┐
    │                                    │
    ▼                                    │
Phase 2 (Engineering)                    │
    │                                    │
    ├──────────────┐                     │
    ▼              ▼                     │
Phase 3        Phase 5*                   │
(Commercial)   (Templates — partial)      │
    │                                    │
    ▼                                    │
Phase 4 (Manufacturing)                  │
    │                                    │
    ▼                                    │
Phase 5 (Enterprise)                     │
    │                                    │
    ▼                                    │
Phase 6 (Hardening) ◄────────────────────┘
```

*Templates can start after Phase 1 in parallel (P2)

---

*End of Phase 10 — Implementation Roadmap*
