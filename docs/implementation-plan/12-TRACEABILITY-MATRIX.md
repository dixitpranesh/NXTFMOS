# Requirement Traceability Matrix

## FMOS Implementation Plan

Maps: Business Requirement → Functional Requirement → SRS Requirement → Module → API → Database → UI Screen

---

## Traceability Table

| Business Goal | FRD | SRS | Module | Key APIs | DB Tables | UI Screen |
|---------------|-----|-----|--------|----------|-----------|-----------|
| Zero-error handoffs (±0.5mm) | F-001 | REQ-PAN-001–004 | M-05 Panel | POST /modules/:id/generate-panels | panels, rule_registries | S-006e PanelInspector |
| Material accuracy | F-002 | REQ-PAN-005–007 | M-06 Materials | GET /materials | materials, global_materials, material_inventory | S-007 |
| Yield optimization | F-003 | REQ-NST-001–008 | M-09 Nesting | POST /projects/:id/optimize | optimization_runs, sheet_layout_items | S-014 |
| Design visualization | F-004 | REQ-CAD-003/004 | M-04 Spatial | GET /projects/:id/tree, PATCH /nodes/:id | spatial_nodes | S-006e Canvas2D, Viewport3D |
| Validation before factory | F-005 | REQ-RUL-001–005 | M-05 Rules | POST /projects/:id/validate | rule_registries | S-006e RuleWarnings |
| Compressed sales cycles | F-006 | REQ-QTE-001–006 | M-08 Quotes | POST /quotes/:id/transition | quotes, structural_snapshots | S-015, S-008 |
| Factory automation | F-007 | REQ-MFG-001–006 | M-10 CNC | GET /optimization/:id/export | cutlist_items, cnc_metadata | S-014 |
| Enterprise multi-tenancy | F-008 | REQ-TEN-001–006 | M-02 Tenancy | /organizations/* | organizations, organization_members | S-009, S-010 |
| SaaS billing | F-009 | REQ-BIL-001–004 | M-03 Billing | /billing/* | subscriptions, invoices | S-011 |
| External integrations | F-010 | REQ-API-001–004 | M-12 Integrations | /api-keys, /webhooks, SSE | api_keys, webhook_configs | S-012 |
| Reusable templates | F-011 | REQ-TPL-001–002 | M-13 Templates | /templates/* | templates | S-013 |
| Rule configuration | F-012 | REQ-RUL-003/004 | M-05 Rules | /admin/rules/* | rule_registries, hardware_catalog | S-006g |
| Client approval | F-013 | REQ-QTE-005 | M-11 Portal | /portal/:token/* | portal_tokens | S-008 |
| Data portability | F-014 | NFR-CMP-001/002 | M-02, M-14 | POST /organizations/current/export | audit_ledger | S-017 |
| Secure access | — | REQ-IAM-001–006 | M-01 Identity | /auth/* | users, refresh_tokens | S-001, S-002 |
| Financial accuracy | BR-054 | REQ-BOM-001–006 | M-07 BOM | GET /projects/:id/bom | quote_line_items, bom_audit_logs | S-006e BOMPanel |
| Edit protection | BR-011 | REQ-QTE-003/004 | M-08 Quotes | PATCH /nodes/:id (423) | projects.edit_locked | S-006e (locked UI) |
| Tenant isolation | BR-001 | REQ-TEN-002 | All | All (middleware) | All (org_id) | — |
| Capacity limits | BR-008 | REQ-BIL-002 | M-03 Billing | POST /projects (422) | subscription_plans | S-011 |
| Design protection | BR-036 | REQ-NST-006 | M-09 Nesting | — (service layer) | spatial_nodes (read-only) | — |

---

## Feature-Level Traceability

### F-001: Panel Generation

```
Business: Zero-error manufacturing (±0.5mm)
  → FRD F-001: Structural Panel Generation Core
    → REQ-PAN-001: Generate panels on module save
    → REQ-PAN-002: Carcass reductions before splitting
    → REQ-PAN-003: Lamination balance
    → REQ-PAN-004: ±0.5mm accuracy
      → Module: M-05 RuleEngine + PanelService
        → API: POST /modules/:id/generate-panels, PATCH /nodes/:id
          → DB: panels, spatial_nodes, rule_registries
            → UI: S-006e PanelInspector, PropertiesPanel
              → Test: AC-F001-01 panel dimension scripts
```

### F-003: Nesting

```
Business: Automated yield optimization
  → FRD F-003: High-Yield Sheet Nesting
    → REQ-NST-001: Async background workers
    → REQ-NST-002: Guillotine + ILP algorithms
    → REQ-NST-003: Default 2440×1220, kerf 3mm
    → REQ-NST-004: End-to-end guillotine cuts
    → REQ-NST-005: Kerf on boundaries
    → REQ-NST-006: No spatial node modification (BR-036)
    → REQ-NST-007: Requires approved quote
    → REQ-NST-008: SKIP LOCKED job claiming
      → Module: M-09 Nesting (BullMQ worker)
        → API: POST /projects/:id/optimize, GET /optimization/:id/status
          → DB: optimization_runs, sheet_layout_items, background_jobs
            → UI: S-014 ManufacturingDashboard
              → Test: AC-F003-01 async completion
```

### F-006: Quote Lifecycle

```
Business: Compressed sales cycles
  → FRD F-006: Quotation State Machine
    → REQ-QTE-001: draft → pending_review → approved → sent_to_factory
    → REQ-QTE-002: Non-admin cannot skip
    → REQ-QTE-003: Approved → snapshot + lock
    → REQ-QTE-004: Post-approval edits blocked
    → REQ-QTE-005: External portal approval
      → Module: M-08 Quotes + M-11 Portal
        → API: POST /quotes/:id/transition, /portal/:token/approve
          → DB: quotes, structural_snapshots, portal_tokens, projects
            → UI: S-015 QuotePanel, S-008 Portal
              → Test: AC-F006-01 edit lock
```

---

## Business Rules Traceability

| Rule | SRS | Enforcement Module | Enforcement Point |
|------|-----|---------------------|-------------------|
| BR-001 | REQ-TEN-002 | All modules | Prisma middleware, tenant plugin |
| BR-008 | REQ-BIL-002 | M-03 Billing | capacityCheck middleware |
| BR-011 | REQ-QTE-003/004 | M-08 Quotes | editLockGuard middleware |
| BR-036 | REQ-NST-006 | M-09 Nesting | NestingService (read-only spatial) |
| BR-054 | REQ-BOM-001–003 | M-07 BOM | BOMService + audit log |

---

## NFR Traceability

| NFR | Target | Module | Verification |
|-----|--------|--------|--------------|
| NFR-PER-001 | 2D/3D sync ≤200ms | M-04 | Playwright perf test |
| NFR-PER-002 | Validation ≤3s | M-05 | k6 load test |
| NFR-PER-003 | Nesting ≤60s | M-09 | Worker benchmark |
| NFR-AVL-001 | 99.9% uptime | DevOps | Monitoring SLA |
| NFR-SCL-002 | 1000 orgs | All | Load test |
| NFR-CMP-001 | GDPR export | M-02, M-14 | Integration test |
| SEC-001–010 | Security reqs | M-01, all | OWASP ZAP + pen test |

---

## Open Issue Traceability

| Issue | Blocking Features | Resolution Phase | Gate |
|-------|-------------------|------------------|------|
| Q-001 | F-002 inventory, S-018 | Phase 2 Sprint 8 | G-03 |
| Q-003 | F-004, REQ-CAD-001 | Phase 1 Sprint 4 | G-01 |
| Q-010 | F-001, F-004, F-005 | Phase 2 Sprint 9 | G-02 |
| Q-028 | F-005, F-012 | Phase 2 Sprint 9 | G-04 |

---

*End of Requirement Traceability Matrix*
