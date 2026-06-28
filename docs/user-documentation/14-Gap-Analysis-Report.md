# Gap Analysis Report — FMOS

Comparison of requirements documentation (FRD, SRS, TDD) against implemented application (Phases 0–6). Identifies discrepancies, missing features, and recommendations.

**Analysis date:** June 29, 2026  
**Sources:** FRD v1.0, SRS v1.0, TDD v1.0, source code, UAT checklist, implementation plan gap analysis

---

## Executive Summary

FMOS Phases 0–6 deliver a functional MVP covering the core operational pipeline: spatial design → validation → BOM → quote → approval → nesting → CNC export. The implementation closely follows FRD requirements for RBAC, quote lifecycle, and manufacturing workflows.

**Key gaps** are concentrated in:
- Email/SMS notifications (stub only)
- Payment provider integration (stub)
- Missing UI screens (invite acceptance, password reset)
- Partial admin UIs (rules read-only, materials hidden from nav)
- Deferred factory operator portal and reporting module

**Overall assessment:** ~85% of documented MVP features are implemented. Remaining gaps are documented stubs or deferred post-MVP items.

---

## 1. Features Documented but Not Implemented

| ID | Feature | FRD/SRS Reference | Status | Impact | Recommendation |
|----|---------|-------------------|--------|--------|----------------|
| GAP-DOC-01 | Email/SMS notifications | SRS A-02, F-013 | Stub only (console log) | Invites, OTP, password reset non-functional | Integrate SendGrid + MSG91 before production (GAP-06) |
| GAP-DOC-02 | Password reset flow | F-008 | API stub; UI placeholder | Users cannot self-reset passwords | Implement email provider + `/reset-password/:token` UI |
| GAP-DOC-03 | Invite acceptance UI | S-019 | API only (`accept-invite`) | Users cannot accept invites via browser | Add `/invite/:token` route and page |
| GAP-DOC-04 | Payment provider (Razorpay) | TDD TD-005, F-009 | Stub checkout | No real billing | Gate production on payment integration (GAP-07) |
| GAP-DOC-05 | Factory operator portal | FRD §3.1 FACTORY_OWNER | Not built | Factory uses Designer workspace | Document as intentional MVP scope (GAP-10) |
| GAP-DOC-06 | Dedicated reporting/analytics | Implied by personas | Not built | No analytics hub | Defer post-MVP; use BOM/audit as interim |
| GAP-DOC-07 | SSO metadata mappings | FRD §3.4, S-016 | Not implemented | No enterprise SSO | Defer post-MVP (GAP-03) |
| GAP-DOC-08 | Presentation mode (3D fullscreen) | FRD §2.2 | Not verified in UI | Client presentation limited | Implement 3D fullscreen with hidden panels |
| GAP-DOC-09 | Exploded assembly view | FRD §2.2 | Not verified in UI | Assembly visualization limited | Implement 50mm explosion offset per panel |
| GAP-DOC-10 | Onboarding wizard | WF-001 implied | Simple register only | No guided setup | Accept simple onboarding for MVP |
| GAP-DOC-11 | Error pages (404, 500) | Gap analysis §6 | Redirect to dashboard | Poor error UX | Add dedicated error pages |
| GAP-DOC-12 | Hardware catalog CRUD UI | F-012 | DB table exists; no UI | Hardware BOM incomplete | Add admin hardware screen (GAP-04) |
| GAP-DOC-13 | Billing matrix configuration UI | F-012, S-007c | DB table exists; no UI | Pricing margins undefined | Product to define schema + UI (GAP-05) |
| GAP-DOC-14 | Inter-state GST (IGST) | SRS | Intra-state only | Multi-state tenants unsupported | Document as P2 (GAP-12) |
| GAP-DOC-15 | ILP nesting algorithm | TDD | Guillotine only in TypeScript | Lower optimization yield | Post-MVP enhancement (C-04) |

---

## 2. Features Implemented but Not Documented in FRD Screens

| Feature | Implementation | Documentation Gap |
|---------|----------------|-------------------|
| Platform admin page | `/platform/admin` | FRD mentions super user but no screen spec |
| Data export page | `/settings/data-export` | F-014 covers concept; no screen ID assigned |
| GDPR erasure scheduling | `DELETE /organizations/current` | Not in FRD screen list |
| Webhook delivery log UI | Integrations page | F-010 mentions webhooks; no delivery log screen |
| Sheet layout canvas | Manufacturing page | Implied by F-003; not in FRD screen list |
| API key scope checkboxes | Integrations page | SEC-004 assumption documented in gap analysis |
| Project SSE events | `GET /projects/:id/events` | REQ-API-003 in SRS; not in FRD UI section |
| Edit lock badge | Workspace header | BR implied; not in FRD UI section |
| BOM hash comparison | BOM panel | Server-authoritative pattern in TDD; not in FRD |
| Quote transition idempotency | API header support | TDD detail; not user-facing in FRD |

**Recommendation:** Update FRD screen list (Section 9) with S-017 through S-021 for these screens.

---

## 3. Documentation vs Code Conflicts

| ID | Conflict | Documentation Says | Code Does | Resolution |
|----|----------|-------------------|-----------|------------|
| C-01 | Database | TDD: PostgreSQL | MySQL 8+ with Prisma | **Code is authoritative** — TDD updated in implementation |
| C-02 | Backend framework | TDD: NestJS | Fastify 5 | **Code is authoritative** |
| C-03 | Job queue | TDD: pg-boss | BullMQ + Redis | **Code is authoritative** |
| C-04 | Nesting algorithm | TDD: Python OR-Tools | TypeScript guillotine | **MVP scope** — document guillotine-only |
| C-05 | Navigation | FRD: route-less panels | React Router + workspace panels | **Hybrid implemented** — routes for modules, panels for workspace |
| C-06 | Real-time | SRS: WebSocket option | SSE primary | **Code is authoritative** |
| C-07 | ER model | TDD diagram: separate tables | Unified `spatial_nodes` | **Code is authoritative** |
| C-08 | Tenant isolation | TDD: PostgreSQL RLS | Prisma middleware + orgId scoping | **Code is authoritative** |
| C-09 | Plan limits | BR-008: undefined | Placeholder in `DEFAULT_PLAN_LIMITS` | **Pending product sign-off** (GAP-02) |
| C-10 | Materials nav | FRD S-007a implied in admin | `/admin/materials` not in sidebar | **UI inconsistency** — add nav link or merge with Inventory |
| C-11 | Manufacturing permission | FRD: `manufacturing.run` for route | Frontend uses `optimization.run` | **Minor mismatch** — both exist; route gates on optimization |
| C-12 | Invite flow | FRD implies email invite | Token created; no email; no UI | **Incomplete flow** — see GAP-DOC-03 |

---

## 4. Orphan Screens & Hidden Features

| Screen/Feature | Route | Issue | Recommendation |
|----------------|-------|-------|----------------|
| Materials admin | `/admin/materials` | Routed but not in sidebar | Add to sidebar or redirect to Inventory |
| Forgot password | `/forgot-password` | UI exists; backend stub | Hide until email integrated, or show "contact admin" message |
| Workspace Manufacturing link | Header nav | Not permission-gated in UI | Add `PermissionGate` for `optimization.run` |
| Workspace Settings link | Header nav | Not permission-gated in UI | Add `PermissionGate` for `projects.update` |
| Workspace editing | All panels | No `PermissionGate`; relies on route + edit lock | Acceptable for MVP; Viewer may see disabled controls |

---

## 5. Unused or Underutilized APIs

| Endpoint | Status | Notes |
|----------|--------|-------|
| `POST /v1/auth/forgot-password` | Stub | Returns 204; no email sent |
| `GET /v1/organizations/:orgId/probe` | Test only | Cross-tenant isolation test |
| `POST /v1/webhooks/payment` | Stub | HMAC verify only; no processing |
| `GET /v1/hardware` | Not exposed | Hardware catalog table exists; no route module |
| `GET /v1/admin/billing-matrices` | Not exposed | Table exists; no route module |
| `POST /v1/billing/dunning/*` | Admin/internal | No UI trigger; manual API call |

---

## 6. Missing Business Rules (Implementation Gaps)

| Rule | FRD Reference | Implementation Status |
|------|---------------|----------------------|
| BR-008 Plan tier limits | Enforced | Placeholder limits; enforcement code exists |
| Maximum module dimensions | Gap analysis §7 | Not explicitly enforced in UI |
| Minimum wall length | Gap analysis §7 | Rule engine may enforce; not documented in UI |
| Maximum nesting sheet count | Gap analysis §7 | Limited by plan tier (placeholder) |
| Labor multiplier | GAP-11 | Not in BOM formula UI |
| Project delete with active quote | Gap analysis §3 | Soft delete; block if `sent_to_factory` (verify) |
| Org deletion with subscription | Gap analysis §3 | Cancel first; 30-day grace |

---

## 7. Incomplete User Journeys

| Journey | Gap | Workaround | Priority |
|---------|-----|------------|----------|
| Member invite → accept → login | No invite UI; no email | Manual API acceptance | P1 |
| Forgot password → reset → login | No email; no reset UI | Contact admin | P1 |
| Client portal OTP | No SMS/email | Console log in dev | P1 |
| Upgrade plan → pay → unlock limits | Stub checkout | Manual plan change in DB | P2 |
| Rule configuration | Read-only UI | API-only rule CRUD | P2 |
| Hardware catalog management | No UI | API/DB only | P2 |
| Pricing matrix configuration | No UI | API/DB only | P2 |
| Factory operator daily workflow | No dedicated UI | Use Manufacturing screen | P3 |

---

## 8. UI Inconsistencies

| Issue | Location | Recommendation |
|-------|----------|----------------|
| Materials page hidden from nav | AppLayout sidebar | Add link or consolidate with Inventory |
| Settings nav always visible | AppLayout | Acceptable; sub-pages gated |
| Workspace header links ungated | WorkspaceLayout | Add permission gates |
| No 404 page | Router catch-all | Redirects to dashboard; add proper 404 |
| Rule manager read-only | Admin Rules | Add edit UI or label "View only" |
| Billing upgrade buttons | Billing page | Label as "Coming soon" until payment live |

---

## 9. Missing Documentation (This Effort Addresses)

| Missing Doc | Status |
|-------------|--------|
| User guide | ✅ Created (`05-End-User-Guide.md`) |
| Happy path scenarios | ✅ Created (`04-Happy-Path-Scenarios.md`) |
| Administrator guide | ✅ Created (`06-Administrator-Guide.md`) |
| Role-based guides | ✅ Created (`07-Role-Based-User-Guides.md`) |
| SOPs | ✅ Created (`08-Standard-Operating-Procedures.md`) |
| Training materials | ✅ Created (`10-Training-Manual.md`) |
| Troubleshooting guide | ✅ Created (`13-Troubleshooting-Guide.md`) |
| API user documentation | Partial — see Feature Inventory |
| OpenAPI/Swagger published docs | Not found in repo |
| UX specification (snapping, presentation mode) | Not found; assumptions in gap analysis |

---

## 10. Recommendations by Priority

### P1 — Before Production Go-Live

| # | Action | Owner |
|---|--------|-------|
| 1 | Integrate email provider for OTP, invites, password reset | Engineering |
| 2 | Add `/invite/:token` acceptance UI | Frontend |
| 3 | Add `/reset-password/:token` UI | Frontend |
| 4 | Finalize plan tier limits with Product (GAP-02) | Product |
| 5 | Integrate payment provider (GAP-07) | Engineering + Finance |
| 6 | Add Materials to sidebar or merge with Inventory | Frontend |
| 7 | Complete UAT checklist (`docs/UAT-CHECKLIST.md`) | QA |

### P2 — Post-MVP Enhancements

| # | Action | Owner |
|---|--------|-------|
| 8 | Hardware catalog admin UI | Engineering |
| 9 | Billing matrix configuration UI | Product + Engineering |
| 10 | Rule manager edit UI | Engineering |
| 11 | Dedicated 404/500 error pages | Frontend |
| 12 | 3D presentation mode and exploded view | Frontend |
| 13 | Analytics/reporting dashboard | Product |
| 14 | ILP nesting algorithm | Engineering |
| 15 | IGST tax support | Product + Engineering |

### P3 — Future Roadmap

| # | Action | Owner |
|---|--------|-------|
| 16 | Factory operator dedicated portal | Product |
| 17 | SSO/enterprise auth | Engineering |
| 18 | Legacy data migration tooling | Product |
| 19 | CNC machine profile configuration (GAP-01) | Product + Factory |
| 20 | Onboarding wizard | Product + Frontend |
| 21 | Publish OpenAPI documentation | Engineering |

---

## 11. Traceability Summary

| FRD Feature | Implemented | Test Coverage |
|-------------|:-----------:|:-------------:|
| F-001 Panel generation | ✓ | `acceptance-p1.test.ts` |
| F-002 Material lookup | ✓ | Partial |
| F-003 Nesting optimization | ✓ | Manual UAT |
| F-004 2D/3D spatial CAD | ✓ | Manual UAT |
| F-005 Quote workflow | ✓ | E2E |
| F-006 Client portal | ✓ (OTP stub) | E2E |
| F-007 CNC export | ✓ | `acceptance-p1.test.ts` |
| F-008 Org management | ✓ (invite incomplete) | Security tests |
| F-009 Billing | Partial (stub) | Manual |
| F-010 Integrations | ✓ | Security tests |
| F-011 Templates | ✓ | Manual |
| F-012 Rule manager | Partial (read-only UI) | Manual |
| F-013 Client portal | ✓ | E2E |
| F-014 Data export | ✓ | Phase 5 feature |

---

## 12. Conclusion

The FMOS application implements the core business value proposition: a digital thread from design through client approval to manufacturing export. Documentation in this set accurately reflects what is built, with explicit callouts for stubs and deferred features.

**Highest-risk gaps for business users:**
1. No email delivery (blocks client portal and team invites in production)
2. No payment processing (blocks real subscription management)
3. Missing invite/password-reset UI screens

Resolving P1 items will make this documentation set fully actionable for production onboarding and training.

---

*This report should be reviewed with Product and Engineering leads before production go-live. Update after each major release.*
