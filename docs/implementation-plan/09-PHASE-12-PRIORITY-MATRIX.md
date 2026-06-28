# Phase 12 — Development Priority Matrix

## FMOS Implementation Plan

---

## MoSCoW Classification

### Must Have (P1 — MVP Blockers)

| Feature | FRD | SRS | Phase | Rationale |
|---------|-----|-----|-------|-----------|
| User auth (register, login, JWT) | — | REQ-IAM-* | 0 | Platform access |
| RBAC (19 permissions, 4 roles) | §3.3 | REQ-IAM-004 | 0 | Security foundation |
| Multi-tenant org isolation | F-008 | REQ-TEN-001/002 | 0 | BR-001 |
| Project CRUD | — | REQ-CAD-001 | 1 | Core entity |
| Spatial hierarchy (8 levels) | — | REQ-CAD-001/002 | 1 | Design foundation |
| 2D wall-first canvas + snapping | — | REQ-CAD-003 | 1 | Primary design UX |
| Module placement + attachment_ref_v3 | — | REQ-CAD-002 | 1 | Manufacturing prerequisite |
| Server panel generation (F-001) | F-001 | REQ-PAN-001–004 | 2 | Core manufacturing |
| Material assignment (F-002) | F-002 | REQ-PAN-005–007 | 2 | 100% panel coverage |
| Authoritative server rule engine | F-005 | REQ-RUL-005 | 2 | Q-010 resolution |
| Server BOM + GST (BR-054) | F-005 | REQ-BOM-* | 2 | Financial truth |
| 2D/3D bidirectional sync | F-004 | REQ-CAD-004 | 2 | Design UX |
| Quote state machine | F-006 | REQ-QTE-001–004 | 3 | Commercial workflow |
| Structural snapshot + edit lock | F-006 | REQ-QTE-003/004 | 3 | BR-011 |
| External portal (token + OTP) | F-013 | REQ-QTE-005 | 3 | Client approval |
| Subscription + capacity limits | F-009 | REQ-BIL-001/002 | 3 | BR-008 |
| Guillotine nesting (async) | F-003 | REQ-NST-001–008 | 4 | Manufacturing output |
| CNC export (cutlist, G-code) | F-007 | REQ-MFG-* | 4 | Factory handoff |
| Manufacturing rule manager | F-012 | REQ-RUL-* | 2 | Configuration |
| Materials management | — | REQ-MAT-* | 2 | Panel assignment |
| material_inventory table | Q-001 | D-01 | 2 | Legacy dependency |

### Should Have (P2 — MVP Enhancement)

| Feature | FRD | Phase | Notes |
|---------|-----|-------|-------|
| Org branding | F-008 | 0 | REQ-TEN-004 |
| Quote revision history | F-006 | 3 | REQ-QTE-006 |
| BOM discrepancy logging | F-005 | 2 | REQ-BOM-003 |
| Dunning automation | F-009 | 3 | REQ-BIL-004 |
| Template management | F-011 | 5 | REQ-TPL-* |
| API keys | F-010 | 5 | REQ-API-001 |
| Webhooks | F-010 | 5 | REQ-API-002 |
| SSE notifications | F-010 | 5 | REQ-API-003 |
| Floor plan export (DXF/SVG/PNG) | F-014 | 5 | REQ-CAD-006 |
| GDPR data export | F-014 | 5 | NFR-CMP-001 |
| Edge-band tracking cards | F-007 | 4 | REQ-MFG-002 |
| Inventory management UI | S-018 | 5 | Depends on Q-001 |
| ILP nesting algorithm | F-003 | Post-MVP | Higher yield |

### Could Have (P3 — Post-MVP)

| Feature | Notes |
|---------|-------|
| WebSocket alternative to SSE | SRS specifies SSE; WebSocket only if SSE insufficient |
| Offline canvas editing | Not in requirements |
| Advanced presentation mode | 3D exploded view basic in MVP |
| Custom org RBAC extensions | FRD mentions extensions — not detailed |
| Multi-language (i18n) | Engineering standard readiness; no content translation MVP |
| Stripe international payments | Razorpay MVP first |
| Read replica for reporting | Performance P2 |

### Future Enhancements

| Enhancement | Source |
|-------------|--------|
| ILP/OR-Tools nesting sidecar | TDD TD-006 |
| Real-time co-editing | Explicitly out of scope |
| Native mobile/desktop apps | Out of scope |
| Native PDF floor plans | Out of scope |
| Native .xlsx import/export | Out of scope |
| In-app messaging | Out of scope — quote revision logs only |
| Procurement reorder alerts | Q-001 legacy reference |
| SSO integration | Super-user metadata mentioned; not specified |
| GraphQL API | TDD optional mention |
| Multi-region deployment | Scalability future |

### Technical Improvements

| Item | Priority | Phase |
|------|----------|-------|
| OpenTelemetry distributed tracing | P2 | 6 |
| Read replica for MySQL | P2 | Post-MVP |
| Canvas Web Worker for preview calc | P3 | 2+ |
| E2E visual regression testing | P2 | 6 |
| Feature flags (LaunchDarkly/custom) | P2 | 3 |
| API rate limit per plan tier | P2 | 5 |

### Technical Debt Items (Preventive)

| Item | Prevention Strategy |
|------|---------------------|
| God components (>1000 lines) | Feature-based folders; max 300 lines per file |
| Duplicate validation logic | Shared Zod schemas in packages/shared-validation |
| Hardcoded plan limits | subscription_plans table + config |
| Unscoped DB queries | Prisma middleware + repository base class + lint rule |
| Client-side authoritative calculations | Enforce server-only for panels/BOM; ESLint rule |
| Missing rule types | CI check: furniture_type must have rule_registry entry |
| Tight coupling canvas↔API | SpatialSyncBridge abstraction layer |

---

## Priority by Team

| Team | Must Have Focus | Should Have Focus |
|------|-----------------|-------------------|
| Alpha (Platform) | Auth, RBAC, billing, jobs, GDPR | Dunning, API keys, admin |
| Beta (Spatial/CAD) | 2D canvas, 3D sync, workspace | Templates, floor export |
| Gamma (Manufacturing) | Panels, rules, nesting, CNC | ILP, inventory |
| Delta (Commercial) | BOM, quotes, portal | Quote history, integrations UI |

---

*End of Phase 12 — Development Priority Matrix*
