# Phase 13 — Risk Assessment

## FMOS Implementation Plan

---

## Risk Register

### R-01: Spatial Logic Drift (Q-010)

| Field | Value |
|-------|-------|
| **Category** | Architectural |
| **Severity** | Critical |
| **Impact** | Visual design differs from factory cuts; ±0.5mm tolerance violated |
| **Probability** | High (if not gated) |
| **Source** | TDD §2.3, FRD Q-010 |
| **Mitigation** | Gate G-02: Server-only authoritative engine; client diagnostic preview only; ESLint rule banning client panel persistence; integration tests comparing server vs. reference scripts |
| **Owner** | Solution Architect |
| **Status** | Mitigation planned |

### R-02: Incomplete Rule Catalog (Q-028)

| Field | Value |
|-------|-------|
| **Category** | Business / Data |
| **Severity** | High |
| **Impact** | Unvalidated furniture types reach factory floor |
| **Probability** | Medium |
| **Source** | FRD Q-028 — 17 missing module type entries |
| **Mitigation** | Audit legacy catalog before Sprint 9; seed all types; CI gate: no module type without rule_registry; block manufacturing export for unmapped types |
| **Owner** | Product + Team Gamma |
| **Status** | Open — requires legacy audit |

### R-03: Missing material_inventory Schema (Q-001)

| Field | Value |
|-------|-------|
| **Category** | Data |
| **Severity** | High |
| **Impact** | Inventory/procurement features crash in production |
| **Probability** | Certain (if not created) |
| **Source** | FRD Q-001 |
| **Mitigation** | Include in Prisma migration 004 (Sprint 8); Gate G-03 sign-off |
| **Owner** | DB Architect |
| **Status** | Resolved in plan |

### R-04: Dual Data Model Ambiguity (Q-003)

| Field | Value |
|-------|-------|
| **Category** | Migration / Architectural |
| **Severity** | Medium |
| **Impact** | Data migration failures; inconsistent spatial queries |
| **Probability** | Medium |
| **Source** | FRD Q-003 |
| **Mitigation** | Adopt unified spatial_nodes model (Gate G-01); legacy migration script post-MVP; no parallel furniture entity |
| **Owner** | Solution Architect |
| **Status** | Decision made — spatial_nodes |

### R-05: Nesting Performance

| Field | Value |
|-------|-------|
| **Category** | Performance |
| **Severity** | High |
| **Impact** | Jobs timeout; poor UX; factory delays |
| **Probability** | Medium |
| **Source** | NFR-PER-003 (200 panels ≤60s) |
| **Mitigation** | Async BullMQ (never sync); benchmark in Sprint 16; horizontal worker scaling; timeout 120s with retry |
| **Owner** | Team Gamma |

### R-06: Guillotine Suboptimal Yield

| Field | Value |
|-------|-------|
| **Category** | Business |
| **Severity** | Medium |
| **Impact** | Higher material waste vs. ILP; customer dissatisfaction |
| **Probability** | High (ILP deferred) |
| **Source** | Stack decision — Node-only MVP |
| **Mitigation** | Document waste comparison for stakeholders; plan ILP as Phase 2 enhancement; allow manual sheet adjustment (future) |
| **Owner** | Product Manager |
| **Assumption** | Guillotine acceptable for MVP — **requires stakeholder sign-off** |

### R-07: 2D/3D Sync Complexity

| Field | Value |
|-------|-------|
| **Category** | Technical |
| **Severity** | High |
| **Impact** | Desync bugs; designer trust erosion |
| **Probability** | Medium |
| **Source** | F-004, AC-F004-01 |
| **Mitigation** | SpatialSyncBridge abstraction; server authoritative on save; 100-cycle E2E test; dedicated Sprint 10-11 focus |
| **Owner** | Team Beta |

### R-08: Payment Provider Selection Delay

| Field | Value |
|-------|-------|
| **Category** | Dependency |
| **Severity** | Medium |
| **Impact** | Billing features blocked |
| **Probability** | Medium |
| **Source** | TDD TD-005 open |
| **Mitigation** | BillingService abstraction; stub provider for dev; Razorpay as default assumption; Gate G-05 |
| **Owner** | Product + Finance |

### R-09: MySQL vs PostgreSQL Feature Gaps

| Field | Value |
|-------|-------|
| **Category** | Architectural |
| **Severity** | Medium |
| **Impact** | No RLS; weaker JSON querying; partial index limitations |
| **Probability** | Certain |
| **Source** | Stack conflict TDD vs User |
| **Mitigation** | Prisma middleware tenant scoping; app-layer validation; comprehensive isolation tests; repository pattern |
| **Owner** | DB Architect |

### R-10: Cross-Tenant Data Leak

| Field | Value |
|-------|-------|
| **Category** | Security |
| **Severity** | Critical |
| **Impact** | GDPR violation; customer data exposure |
| **Probability** | Low (with controls) |
| **Source** | BR-001, SEC-005 |
| **Mitigation** | Triple enforcement: middleware + repository + integration tests; penetration test in Phase 6; audit counter metric |
| **Owner** | Security + Team Alpha |

### R-11: Konva/Three.js Learning Curve

| Field | Value |
|-------|-------|
| **Category** | Operational |
| **Severity** | Medium |
| **Impact** | Sprint delays for spatial team |
| **Probability** | Medium |
| **Mitigation** | Week 7 technical spike; Konva prototype; external consultant option |
| **Owner** | Team Beta Lead |

### R-12: BullMQ/Redis Single Point of Failure

| Field | Value |
|-------|-------|
| **Category** | Operational |
| **Severity** | Medium |
| **Impact** | Nesting jobs stall; no background processing |
| **Probability** | Low |
| **Mitigation** | Redis Sentinel/Cluster in production; job retry with exponential backoff; dead letter queue; monitoring alerts |
| **Owner** | DevOps |

### R-13: CNC G-code Machine Compatibility

| Field | Value |
|-------|-------|
| **Category** | Business |
| **Severity** | Medium |
| **Impact** | Exported files unusable on factory machines |
| **Probability** | Medium |
| **Source** | FRD F-007 — machine profiles not fully specified |
| **Mitigation** | **Gap — requires factory machine profile specs from stakeholders**; template-based G-code generation; pilot with one machine profile |
| **Owner** | Product + Team Gamma |
| **Status** | **Open — missing requirement** |

### R-14: SSO Metadata Undefined

| Field | Value |
|-------|-------|
| **Category** | Requirements |
| **Severity** | Low |
| **Impact** | Platform admin SSO feature incomplete |
| **Probability** | Certain |
| **Source** | FRD §3.4 mentions SSO metadata mappings; no schema |
| **Mitigation** | Defer to post-MVP; stub table; document as future |
| **Owner** | Product |

### R-15: Team Coordination Across 4 Squads

| Field | Value |
|-------|-------|
| **Category** | Operational |
| **Severity** | Medium |
| **Impact** | API contract drift; integration failures |
| **Probability** | Medium |
| **Mitigation** | Shared OpenAPI spec; weekly architect sync; packages/shared-types; Gate G-06/G-07 reviews |
| **Owner** | Engineering Manager |

---

## Risk Heat Map

```
Impact ↑
Critical │ R-01 R-10
High     │ R-02 R-03 R-05 R-07
Medium   │ R-04 R-06 R-08 R-09 R-11 R-12 R-13 R-15
Low      │ R-14
         └────────────────────→ Probability
           Low    Medium    High
```

---

## Top 5 Risks Requiring Immediate Action

1. **R-01** — Enforce server-authoritative engine before any panel work
2. **R-10** — Tenant isolation test suite in Sprint 2
3. **R-02** — Legacy rule catalog audit before Sprint 9
4. **R-13** — Obtain CNC machine profile specifications from factory stakeholders
5. **R-06** — Stakeholder sign-off on guillotine-only MVP

---

*End of Phase 13 — Risk Assessment*
