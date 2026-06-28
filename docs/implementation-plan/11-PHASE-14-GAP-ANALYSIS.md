# Phase 14 — Gap Analysis

## FMOS Implementation Plan

Comparison of PRD, FRD v1.0, SRS v1.0, and TDD v1.0 against the proposed React + Node.js + MySQL stack.

---

## 1. Document Conflict Summary

| # | Conflict | Documents | Recommended Resolution |
|---|----------|-----------|------------------------|
| C-01 | Database: PostgreSQL vs MySQL | TDD §3.1 vs User Stack | **MySQL 8+** with Prisma middleware tenant isolation |
| C-02 | Backend: NestJS vs Express/Fastify | TDD §3.1 vs User Stack | **Fastify** with modular service architecture |
| C-03 | Job Queue: pg-boss vs BullMQ | TDD §3.1 vs MySQL stack | **BullMQ + Redis** |
| C-04 | Nesting: Python OR-Tools vs Node-only | TDD §3.2 vs User Stack | **Guillotine in TypeScript MVP**; ILP post-MVP |
| C-05 | Navigation: Route-less vs React Router | FRD §9.1 vs User Stack | React Router for app; workspace panels via state |
| C-06 | Real-time: SSE vs WebSocket | SRS vs User Stack | **SSE primary** per REQ-API-003 |
| C-07 | ER model: Separate tables vs spatial_nodes | TDD §5.1 diagram vs §5.2 | **Unified spatial_nodes** (§5.2 is more detailed) |
| C-08 | RLS vs app-layer isolation | TDD §5.3 vs MySQL | Prisma middleware + repository scoping + tests |

---

## 2. Missing Requirements

| ID | Gap | Source | Impact | Resolution |
|----|-----|--------|--------|------------|
| GAP-01 | CNC machine profile specifications | F-007 mentions machine_profile; no formats/profiles defined | G-code may not work on factory machines | **Stakeholder workshop** with factory operators; define machine_profile JSON schema |
| GAP-02 | Subscription plan tier limits matrix | BR-008 references tier limits; no numeric limits defined | Cannot implement capacity checks | Product to define: projects/members/modules/optimizations per tier |
| GAP-03 | SSO metadata mapping schema | FRD §3.4, S-016 | Platform admin SSO incomplete | Defer post-MVP; create stub table |
| GAP-04 | Hardware catalog detail | F-012, REQ-MAT-003 | BOM hardware line items incomplete | Define hardware_catalog schema with Product; seed from legacy |
| GAP-05 | Billing matrix structure | F-012, S-007c | Pricing margin multipliers undefined | Product to provide pricing matrix JSON schema |
| GAP-06 | Email/SMS provider selection | SRS A-02 | Cannot send OTP/invites | Select provider before Sprint 13 (SendGrid + MSG91 recommended) |
| GAP-07 | Payment provider selection | TDD TD-005 | Billing blocked | Gate G-05: Razorpay MVP decision |
| GAP-08 | Legacy data migration scope | SRS §2.1 greenfield vs Q-003/Q-028 legacy refs | Unclear if legacy data must migrate | **Assumption:** Greenfield MVP; legacy migration post-MVP unless stakeholder confirms otherwise |
| GAP-09 | Quote reject flow from pending_review | TDD state machine shows admin reject to draft | Partially specified | Implement: Admin can transition pending_review → draft with reason log |
| GAP-10 | Factory Operator persona workflows | FRD §3.1 FACTORY_OWNER | No dedicated factory UI screens defined | **Assumption:** Factory operators use same workspace with manufacturing focus; no separate factory portal MVP |
| GAP-11 | Labor multiplier source | BOM formula references labor | No labor catalog defined | Define labor_rates table or include in billing matrix |
| GAP-12 | Inter-state GST (IGST) | SRS mentions intra-state CGST/SGST only | Multi-state tenants unsupported | Document as P2; MVP supports intra-state only |
| GAP-13 | Webhook event catalog | F-010 lists examples only | Incomplete webhook config | Define: quote.approved, quote.sent_to_factory, optimization.complete, member.invited |
| GAP-14 | API key scope granularity | SEC-004 | Scope model undefined | **Assumption:** Mirror RBAC permission codes as API key scopes |
| GAP-15 | Snapping engine rules | REQ-CAD-003 | No snap tolerance/behavior spec | **Assumption:** Grid snap 10mm; wall endpoint snap 5mm; document in UX spec |

---

## 3. Incomplete Flows

| Flow | What's Missing | Resolution |
|------|----------------|------------|
| Member invite acceptance | Invite email → accept link → set password flow not fully specified | Design: `/invite/:token` route; accept creates membership |
| Quote rejection by client | Portal reject mentioned but post-reject state unclear | **Assumption:** Reject → quote status back to draft; notify designer via SSE/email |
| Dunning escalation details | REQ-BIL-004 states alerts → suspend → cancel; no timing | **Assumption:** Day 3 alert, Day 7 suspend, Day 14 cancel |
| Optimization failure recovery | Job fails after 3 retries; user action unclear | UI shows error + retry button; admin can reset run |
| Project deletion with active quote | Cascade behavior undefined | Soft delete; block delete if sent_to_factory |
| Org deletion with active subscription | GDPR vs billing conflict | Cancel subscription first; then 30-day grace; then erasure job |

---

## 4. Undefined APIs (Not in TDD but Required)

| Endpoint | Purpose | Phase |
|----------|---------|-------|
| `POST /auth/accept-invite` | Accept member invitation | 0 |
| `GET /invites/:token` | Validate invite token | 0 |
| `GET /hardware` | Hardware catalog list | 2 |
| `POST /admin/hardware` | CRUD hardware | 2 |
| `GET /admin/billing-matrices` | Pricing matrices | 2 |
| `POST /templates/:id/apply` | Apply template to module | 5 |
| `GET /billing/invoices` | Invoice history | 3 |
| `POST /webhooks/test` | Test webhook delivery | 5 |

---

## 5. Undefined Database Tables

| Table | Referenced By | Status in Plan |
|-------|---------------|----------------|
| `material_inventory` | Q-001 | ✅ Defined in Phase 3 |
| `sso_metadata_mappings` | FRD §3.4 | ⚠️ Stub only — deferred |
| `hardware_catalog` | F-012 | ✅ Mentioned; needs schema detail (GAP-04) |
| `billing_matrices` | F-012 | ⚠️ Missing — add in migration 005 |
| `labor_rates` | BOM formula | ⚠️ Missing — add or embed in billing_matrices |
| `invite_tokens` | Member invite flow | ⚠️ Missing — add to migration 001 |
| `password_reset_tokens` | Auth | ⚠️ Missing — add to migration 001 |
| `portal_otp_attempts` | Portal rate limiting | ⚠️ Missing — add to migration 009 |
| `subscription_usage` | BR-008 capacity tracking | ⚠️ Missing — add or compute on-demand |

**Action:** Add missing tables to Prisma schema before Gate G-06 review.

---

## 6. Missing UI Screens

| Screen | Gap | Resolution |
|--------|-----|------------|
| Invite acceptance | Not in FRD screen list | Add S-019: `/invite/:token` |
| Password reset confirmation | Not specified | Add S-020: `/reset-password/:token` |
| Optimization sheet viewer | Implied by F-003 | Included in S-014 manufacturing dashboard |
| BOM detailed view | Implied | Included in S-015 quote management |
| Factory-specific dashboard | FACTORY_OWNER persona | Deferred — use S-014 (GAP-10) |
| Error pages (404, 500) | Not specified | Add standard error pages |
| Onboarding wizard | Implied by WF-001 | **Assumption:** Simple org setup on register; no multi-step wizard MVP |

---

## 7. Missing Business Rules

| Rule | Gap | Resolution |
|------|-----|------------|
| BR-002 through BR-007, BR-009, BR-010, BR-012–BR-035, BR-037–BR-053 | PRD references BR-001, 008, 011, 036, 054 only; others not in FRD | **Not a gap** — FRD contains complete rule set for MVP; extended numbering from legacy |
| Maximum module dimensions | Not specified | Define in manufacturing_rule_json schema per furniture type |
| Minimum wall length | Not specified | Define in rule engine validation |
| Maximum nesting sheet count | Not specified | **Assumption:** Limited by plan tier (GAP-02) |

---

## 8. Ambiguous Requirements

| Requirement | Ambiguity | Assumption |
|-------------|-----------|------------|
| "Presentation mode" (FRD §2.2) | Behavior undefined | 3D fullscreen with hidden UI panels |
| "Exploded assembly layouts" | Explosion distance/behavior undefined | Fixed 50mm explosion offset per panel |
| "Localized branding" (REQ-TEN-004) | Fields undefined | Logo URL, primary color, org display name |
| "Scoped API key provisioning" (REQ-API-001) | Scope model undefined | Mirror RBAC permission codes |
| "Circuit breaker local fallback" (NFR-AVL-003) | Which services have fallbacks undefined | Payment status: cache last known; nesting: no fallback (fail job) |
| "Quote revision logs" vs chat | Format undefined | Append-only log entries with timestamp, actor, action, comment |

---

## 9. Pre-Development Resolution Checklist

| # | Item | Owner | Deadline |
|---|------|-------|----------|
| 1 | Sign off unified spatial_nodes model (G-01) | Architect | Before Sprint 4 |
| 2 | Sign off server-authoritative engine (G-02) | Architect | Before Sprint 9 |
| 3 | Sign off material_inventory schema (G-03) | DB Architect | Before Sprint 8 |
| 4 | Complete rule catalog audit — 17 types (G-04) | Product | Before Sprint 9 |
| 5 | Select payment provider (G-05) | Product/Finance | Before Sprint 14 |
| 6 | Define plan tier limits matrix (GAP-02) | Product | Before Sprint 3 |
| 7 | Obtain CNC machine profiles (GAP-01) | Product/Factory | Before Sprint 17 |
| 8 | Prisma schema v1 review (G-06) | All teams | Before Sprint 1 |
| 9 | OpenAPI contract v1 review (G-07) | All teams | Before Sprint 4 |
| 10 | Add missing DB tables to schema | DB Architect | Before Sprint 1 |
| 11 | Stakeholder sign-off: guillotine-only MVP (R-06) | Product | Before Sprint 15 |
| 12 | Confirm greenfield vs legacy migration (GAP-08) | Product | Before Sprint 1 |

---

## 10. Documented Assumptions (Require Stakeholder Review)

| ID | Assumption |
|----|------------|
| A-IMP-01 | Greenfield MVP — no legacy data migration in initial release |
| A-IMP-02 | Guillotine nesting acceptable for MVP; ILP deferred |
| A-IMP-03 | Razorpay as primary payment provider for India MVP |
| A-IMP-04 | Factory operators use standard workspace (no separate portal) |
| A-IMP-05 | Intra-state GST only for MVP; IGST deferred |
| A-IMP-06 | Snap tolerances: grid 10mm, wall endpoint 5mm |
| A-IMP-07 | Dunning: Day 3 alert, Day 7 suspend, Day 14 cancel |
| A-IMP-08 | API key scopes mirror RBAC permission codes |
| A-IMP-09 | Client quote rejection returns quote to draft status |
| A-IMP-10 | Exploded 3D view uses 50mm fixed offset |

---

*End of Phase 14 — Gap Analysis*
