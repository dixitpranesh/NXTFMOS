# Software Requirements Specification (SRS)

## Next Gen Furniture Manufacturing Operating System (FMOS)

| Field | Value |
|-------|-------|
| **Document Version** | 1.0 |
| **Date** | June 28, 2026 |
| **Standard Reference** | IEEE 29148-2018 (adapted) |
| **Source Document** | PRODUCT REQUIREMENTS DOCUMENT.docx |
| **Related Documents** | FRD v1.0, Technical Design Document v1.0 |
| **Status** | Draft for Engineering Review |

---

## Table of Contents

1. [Introduction](#1-introduction)
2. [Overall Description](#2-overall-description)
3. [System Features & Functional Requirements](#3-system-features--functional-requirements)
4. [External Interface Requirements](#4-external-interface-requirements)
5. [Non-Functional Requirements](#5-non-functional-requirements)
6. [Data Requirements](#6-data-requirements)
7. [Security Requirements](#7-security-requirements)
8. [Constraints & Assumptions](#8-constraints--assumptions)
9. [Verification & Validation Matrix](#9-verification--validation-matrix)
10. [Appendices](#10-appendices)

---

## 1. Introduction

### 1.1 Purpose

This Software Requirements Specification (SRS) provides a complete, verifiable description of the FMOS next-generation rebuild. It defines functional and non-functional requirements suitable for system design, implementation, and acceptance testing.

### 1.2 Intended Audience

- Software architects and engineers
- QA and test engineers
- DevOps and infrastructure teams
- Technical project managers

### 1.3 Definitions & Acronyms

See [Appendix A: Glossary](#appendix-a-glossary).

### 1.4 References

| Document | Description |
|----------|-------------|
| PRD | PRODUCT REQUIREMENTS DOCUMENT.docx |
| FRD v1.0 | Functional Requirements Document |
| TDD v1.0 | Technical Design Document |

---

## 2. Overall Description

### 2.1 Product Perspective

FMOS is a greenfield multi-tenant SaaS web application replacing a legacy furniture manufacturing platform. It operates as a standalone system with integrations to payment gateways, email/SMS providers, and external webhook consumers. Factory CNC machines consume exported toolpath files offline.

### 2.2 Product Functions (Summary)

| Function Area | Capability |
|---------------|------------|
| Identity & Tenancy | Auth, RBAC, org isolation, member management |
| Spatial Design | Hierarchical CAD, 2D/3D sync, snapping |
| Parametric Engineering | Rule engine, panel generation, BOM |
| Commercial | Quotes, pricing, tax, client approval portal |
| Manufacturing | Nesting, cutlists, CNC export |
| Platform Admin | Billing, API keys, webhooks, GDPR |

### 2.3 User Classes

| Class | Technical Identifier | Characteristics |
|-------|---------------------|-----------------|
| Platform Super User | `is_super_user = true` | Global operator, outside tenant scope |
| Tenant Owner | Role: Owner | Full tenant control including billing |
| Tenant Admin | Role: Admin | Org/project admin, no billing |
| Designer | Role: Designer | Design and manufacturing execution |
| Viewer | Role: Viewer | Read-only |
| External Client | Token + OTP | Quote verification only |

### 2.4 Operating Environment

| Layer | Requirement |
|-------|-------------|
| Client | Modern evergreen browsers (Chrome, Firefox, Safari, Edge); responsive viewport ≥320px |
| Server | Containerized microservices or modular monolith on cloud infrastructure |
| Database | Relational DBMS with JSON column support and row-level locking |
| Background Processing | Database-backed job queue with horizontal worker scaling |
| Network | HTTPS/TLS 1.2+ required for all traffic |

### 2.5 Design & Implementation Constraints

- Web-only; no native desktop/mobile applications
- No real-time multi-user canvas co-editing
- No native .xlsx or PDF floor plan generation
- Single authoritative server-side layout/BOM engine (resolves Q-010)
- All tenant data scoped by `org_id`

### 2.6 Assumptions & Dependencies

| ID | Assumption |
|----|------------|
| A-01 | Payment gateway API available with webhook support |
| A-02 | Email/SMS provider available for OTP delivery |
| A-03 | Standard sheet dimensions default to 2440×1220 mm unless tenant-configured |
| A-04 | Default machine kerf width is 3 mm unless overridden |
| D-01 | `material_inventory` schema must be defined before procurement features ship (Q-001) |

---

## 3. System Features & Functional Requirements

Requirements use the format: **REQ-[Module]-[Number]**

Priority: **P1** = Must Have (MVP), **P2** = Should Have, **P3** = Could Have

---

### 3.1 Identity & Access Management

| ID | Requirement | Priority |
|----|-------------|----------|
| REQ-IAM-001 | The system SHALL authenticate users via email/password with minimum 8 alphanumeric characters | P1 |
| REQ-IAM-002 | The system SHALL issue access credentials split across encrypted transport parameters | P1 |
| REQ-IAM-003 | Session markers SHALL use HttpOnly, Secure, SameSite=Strict cookies | P1 |
| REQ-IAM-004 | The system SHALL enforce RBAC permissions per the matrix defined in FRD §3.3 | P1 |
| REQ-IAM-005 | The system SHALL support a global `is_super_user` flag independent of tenant roles | P1 |
| REQ-IAM-006 | The system SHALL block all API requests lacking valid authentication except token-gated external portal endpoints | P1 |

---

### 3.2 Multi-Tenancy & Organization Management

| ID | Requirement | Priority |
|----|-------------|----------|
| REQ-TEN-001 | Every data entity SHALL include an `org_id` foreign key for tenant partitioning | P1 |
| REQ-TEN-002 | The security gateway SHALL reject cross-tenant data queries (BR-001) | P1 |
| REQ-TEN-003 | Owners and Admins SHALL invite/remove members with role assignment | P1 |
| REQ-TEN-004 | The system SHALL support per-organization localized branding properties | P2 |
| REQ-TEN-005 | The system SHALL execute cascade organizational tear-down preserving immutable audit ledger entries | P2 |
| REQ-TEN-006 | PII datasets SHALL be transformed before at-rest storage | P1 |

---

### 3.3 Subscription & Billing

| ID | Requirement | Priority |
|----|-------------|----------|
| REQ-BIL-001 | The system SHALL integrate with a payment gateway for subscription processing | P1 |
| REQ-BIL-002 | The system SHALL enforce tier capacity limits on project, member, module, and optimization creation (BR-008) | P1 |
| REQ-BIL-003 | Only Owner role SHALL manage billing (`billing.manage`) | P1 |
| REQ-BIL-004 | The system SHALL implement automated dunning: alerts → suspension → cancellation | P2 |

---

### 3.4 Spatial CAD Hierarchy

| ID | Requirement | Priority |
|----|-------------|----------|
| REQ-CAD-001 | The system SHALL maintain hierarchy: Organization → Project → Building → Floor → Room → Wall → Module → Panels | P1 |
| REQ-CAD-002 | Module creation SHALL require valid `attachment_ref_v3` anchor mapping to wall vectors | P1 |
| REQ-CAD-003 | The 2D canvas SHALL support wall-first architectural drawing with snapping engines | P1 |
| REQ-CAD-004 | Spatial alterations in 2D SHALL propagate to 3D within one render cycle and vice versa | P1 |
| REQ-CAD-005 | The system SHALL NOT support simultaneous multi-user canvas editing | N/A (Out of Scope) |
| REQ-CAD-006 | Floor plan export SHALL support DXF, SVG, and PNG formats only | P2 |

---

### 3.5 Parametric Rule Engine

| ID | Requirement | Priority |
|----|-------------|----------|
| REQ-RUL-001 | The system SHALL execute client-side interactive rule guardrails during design | P1 |
| REQ-RUL-002 | The system SHALL execute authoritative server-side rule evaluation before quote validation and manufacturing export | P1 |
| REQ-RUL-003 | `manufacturing_rule_json` payloads SHALL validate against structural schema before database commit | P1 |
| REQ-RUL-004 | Only Owner/Admin roles SHALL manage rules (`rules.manage`) | P1 |
| REQ-RUL-005 | The server-side rule engine SHALL be the single authoritative source for spatial/manufacturing logic (resolves Q-010) | P1 |

---

### 3.6 Panel Generation & Material Assignment

| ID | Requirement | Priority |
|----|-------------|----------|
| REQ-PAN-001 | On module save/modification, the system SHALL generate parametric panel records with length, width, thickness, grain vector | P1 |
| REQ-PAN-002 | Carcass dimensional reductions SHALL occur before multi-section splitting evaluation | P1 |
| REQ-PAN-003 | Top and bottom laminate profiles SHALL maintain identical thickness parameters | P1 |
| REQ-PAN-004 | Panel dimensions SHALL be accurate within ±0.5 mm of reference test scripts | P1 |
| REQ-PAN-005 | Material resolution SHALL follow hierarchy: Tenant override → Global catalog → Rule fallback | P1 |
| REQ-PAN-006 | Exposed panel side faces SHALL automatically trigger edge-band tracking | P1 |
| REQ-PAN-007 | Panels without assigned material IDs SHALL fail validation | P1 |

---

### 3.7 BOM & Costing

| ID | Requirement | Priority |
|----|-------------|----------|
| REQ-BOM-001 | The server-generated BOM SHALL be the absolute financial source of truth (BR-054) | P1 |
| REQ-BOM-002 | Client preview BOM calculations SHALL be diagnostic only | P1 |
| REQ-BOM-003 | Discrepancies between client preview and server BOM SHALL be logged automatically | P2 |
| REQ-BOM-004 | Line item cost SHALL be computed as `(Quantity × Base Rate) × (1 + Margin Multiplier)` | P1 |
| REQ-BOM-005 | Intra-state GST SHALL split equally into CGST and SGST at `Taxable Value × (GST% / 2)` | P1 |
| REQ-BOM-006 | Material waste percentage SHALL be computed as `(1 − Total Panel Area / Total Sheet Area) × 100%` | P1 |

---

### 3.8 Quotation Lifecycle

| ID | Requirement | Priority |
|----|-------------|----------|
| REQ-QTE-001 | Quote status SHALL follow state machine: draft → pending_review → approved → sent_to_factory | P1 |
| REQ-QTE-002 | Non-admin users SHALL NOT skip workflow state transitions | P1 |
| REQ-QTE-003 | Transition to `approved` SHALL create immutable structural snapshot and lock workspace (BR-011) | P1 |
| REQ-QTE-004 | Post-approval edits to geometric paths or project attributes SHALL be blocked | P1 |
| REQ-QTE-005 | External clients SHALL approve quotes via token-gated portal with OTP verification (S-008) | P1 |
| REQ-QTE-006 | Quote revision history SHALL be version-controlled with timestamps | P2 |

---

### 3.9 Nesting Optimization

| ID | Requirement | Priority |
|----|-------------|----------|
| REQ-NST-001 | Nesting SHALL execute asynchronously via background worker pools | P1 |
| REQ-NST-002 | Optimization SHALL use guillotine and ILP algorithms with grain and kerf constraints | P1 |
| REQ-NST-003 | Default sheet dimensions SHALL be 2440×1220 mm; default kerf 3 mm | P1 |
| REQ-NST-004 | Guillotine cut lines SHALL stretch continuously end-to-end | P1 |
| REQ-NST-005 | Kerf width SHALL be added to every panel boundary calculation | P1 |
| REQ-NST-006 | Optimization SHALL NOT modify or delete user-drawn spatial layout nodes (BR-036) | P1 |
| REQ-NST-007 | Nesting SHALL only run when quote has passed validation and is not edit-locked | P1 |
| REQ-NST-008 | Workers SHALL use row-level locking (SKIP LOCKED) for task distribution | P1 |

---

### 3.10 Manufacturing Export & CNC

| ID | Requirement | Priority |
|----|-------------|----------|
| REQ-MFG-001 | The system SHALL generate factory cutlist tables from optimization layouts | P1 |
| REQ-MFG-002 | The system SHALL generate edge-band tracking cards | P1 |
| REQ-MFG-003 | The system SHALL export dynamic G-code / CNC toolpath files | P1 |
| REQ-MFG-004 | CNC export SHALL be blocked when `cnc_boring_validation` detects missing panel anchors or fastener points | P1 |
| REQ-MFG-005 | Users with `manufacturing.run` permission SHALL trigger manufacturing pipelines | P1 |
| REQ-MFG-006 | Users with `manufacturing.export` permission SHALL download CNC outputs | P1 |

---

### 3.11 Templates

| ID | Requirement | Priority |
|----|-------------|----------|
| REQ-TPL-001 | Users with `templates.create` SHALL create reusable module/layout templates | P2 |
| REQ-TPL-002 | Templates SHALL be readable per RBAC matrix | P2 |

---

### 3.12 API, Webhooks & Events

| ID | Requirement | Priority |
|----|-------------|----------|
| REQ-API-001 | The system SHALL provision scoped API keys per organization | P2 |
| REQ-API-002 | The system SHALL dispatch outbound webhooks on configured lifecycle events | P2 |
| REQ-API-003 | The system SHALL provide server-sent events for live project notifications | P2 |
| REQ-API-004 | Tabular data exchange SHALL use CSV or JSON schemas only | P1 |

---

### 3.13 Materials Management

| ID | Requirement | Priority |
|----|-------------|----------|
| REQ-MAT-001 | Only Owner/Admin SHALL manage materials (`materials.manage`) | P1 |
| REQ-MAT-002 | Material master SHALL support three-tier hierarchy: tenant override, global catalog, rule fallback | P1 |
| REQ-MAT-003 | Substrate repositories SHALL store board densities, laminate thickness, hardware dimensions | P1 |

---

## 4. External Interface Requirements

### 4.1 User Interfaces

| Interface | Description | Standard |
|-----------|-------------|----------|
| Main Design Workspace (S-006e) | Single-workspace layout with 2D/3D panels, permission-gated sidebars | Responsive HTML5/CSS3 |
| Rule Manager (S-006g) | Admin configuration for structural rules, hardware, billing | Responsive HTML5 |
| External Portal (S-008) | Lightweight token+OTP client approval interface | Responsive HTML5 |
| Platform Admin Console | Super-user system logs, lockout overrides, SSO mappings | Responsive HTML5 |

### 4.2 Hardware Interfaces

| Interface | Description |
|-----------|-------------|
| CNC Router/Boring Machine | Consumes exported G-code/toolpath files via file download (offline) |

### 4.3 Software Interfaces

| System | Protocol | Data Format | Direction |
|--------|----------|-------------|-----------|
| Payment Gateway | HTTPS REST + Webhooks | JSON | Bidirectional |
| Email/SMS Provider | HTTPS REST | JSON | Outbound |
| Tenant Webhook Endpoints | HTTPS POST | JSON | Outbound |
| Public REST API | HTTPS REST | JSON | Inbound |
| SSE Clients | HTTPS SSE | Event stream | Outbound |

### 4.4 Communication Interfaces

- All external communication over TLS 1.2+
- API authentication via Bearer tokens (API keys) or session cookies
- Webhook payloads signed with HMAC-SHA256 (recommended)

---

## 5. Non-Functional Requirements

### 5.1 Performance

| ID | Requirement | Target |
|----|-------------|--------|
| NFR-PER-001 | 2D/3D sync latency after spatial edit | ≤ 200 ms (p95) |
| NFR-PER-002 | Quote validation response time | ≤ 3 s (p95) for projects ≤ 500 modules |
| NFR-PER-003 | Nesting optimization for ≤ 200 panels | Complete within 60 s (background) |
| NFR-PER-004 | API read endpoints | ≤ 500 ms (p95) |
| NFR-PER-004 | Concurrent authenticated users per tenant | ≥ 50 without degradation |

### 5.2 Availability & Reliability

| ID | Requirement | Target |
|----|-------------|--------|
| NFR-AVL-001 | Platform uptime | 99.9% monthly |
| NFR-AVL-002 | Background job retry on transient failure | ≥ 3 retries with exponential backoff |
| NFR-AVL-003 | Circuit breaker on external service failure with local fallback algorithms | Required |

### 5.3 Scalability

| ID | Requirement | Target |
|----|-------------|--------|
| NFR-SCL-001 | Horizontal scaling of background workers | Required |
| NFR-SCL-002 | Multi-tenant support | ≥ 1,000 organizations |
| NFR-SCL-003 | Deep spatial tree indexing | Efficient queries on 10+ hierarchy levels |

### 5.4 Maintainability

| ID | Requirement |
|----|-------------|
| NFR-MNT-001 | Modular decoupled functional blocks per FRD module map |
| NFR-MNT-002 | Database migrations version-controlled |
| NFR-MNT-003 | Structured logging with correlation IDs across request and job pipelines |

### 5.5 Usability

| ID | Requirement |
|----|-------------|
| NFR-USA-001 | Responsive design supporting viewport widths ≥ 320 px |
| NFR-USA-002 | Permission-gated UI elements hidden (not just disabled) for unauthorized roles |
| NFR-USA-003 | Validation errors displayed inline at point of entry |

### 5.6 Compliance

| ID | Requirement |
|----|-------------|
| NFR-CMP-001 | GDPR data portability export for organizational data |
| NFR-CMP-002 | Right to erasure via organizational tear-down with audit retention |
| NFR-CMP-003 | PII encryption at rest |

---

## 6. Data Requirements

### 6.1 Master Data Domain

| Entity Group | Key Attributes | Relationships |
|--------------|----------------|---------------|
| Organization | org_id, name, branding, plan_tier, RBAC extensions | Root tenant entity |
| User | user_id, email, password_hash, is_super_user | M:N with Organization via membership |
| Material Master | material_id, density, laminate_thickness, tier | Scoped by org_id with global fallback |
| Hardware Catalog | hardware_id, dimensions, cost_rate | Linked to rule registries |
| Rule Registry | rule_id, manufacturing_rule_json, furniture_type | Validates against JSON schema |
| Subscription Plan | plan_id, limits matrix | Linked to Organization |

### 6.2 Transactional Data Domain

| Entity Group | Key Attributes | Relationships |
|--------------|----------------|---------------|
| Project Tree | project_id, building, floor, room, wall, module, panel | Nested under org_id |
| Spatial Geometry | attachment_ref_v3, wall vectors, room polygons | Linked to hierarchy nodes |
| BOM Line Items | panel_id, hardware_id, quantity, base_rate, margin | Linked to project/quote |
| Quote | quote_id, status, version, tax_splits | State machine controlled |
| Structural Snapshot | snapshot_id, immutable_json, created_at | Created on quote approval |
| Optimization Run | run_id, status, sheet_layouts[] | Background job tracked |
| Cutlist Item | cutlist_id, panel_ref, sequence | Derived from optimization |
| CNC Metadata | toolpath_id, machine_profile, gcode_blob | Linked to optimization run |
| Portal Token | token_hash, otp, expiry | External client access |
| Audit Ledger | event_id, org_id, action, immutable | Retained post-erasure |

### 6.3 Data Integrity Rules

| Rule | Enforcement |
|------|-------------|
| All transactional records include `org_id` | Database constraint + ORM scoping |
| Quote status transitions are valid per state machine | Application layer |
| Immutable snapshots are append-only | Database trigger or application guard |
| manufacturing_rule_json conforms to schema | JSON Schema validation |

### 6.4 Data Retention

| Data Type | Retention Policy |
|-----------|------------------|
| Active project data | Duration of subscription + 30 days |
| Immutable audit ledger | 7 years minimum |
| Structural snapshots | Indefinite (linked to approved quotes) |
| Background job logs | 90 days |

---

## 7. Security Requirements

| ID | Requirement |
|----|-------------|
| SEC-001 | All traffic encrypted via TLS 1.2+ |
| SEC-002 | Passwords hashed with bcrypt or Argon2 (minimum cost factor per OWASP) |
| SEC-003 | Session cookies: HttpOnly, Secure, SameSite=Strict |
| SEC-004 | API keys scoped to organization with granular permissions |
| SEC-005 | Cross-tenant access blocked at gateway and data layer |
| SEC-006 | PII encrypted at rest |
| SEC-007 | External portal tokens time-limited with OTP second factor |
| SEC-008 | Webhook payloads signed to prevent tampering |
| SEC-009 | Rate limiting on authentication and OTP endpoints |
| SEC-010 | Super-user actions logged to immutable audit ledger |

---

## 8. Constraints & Assumptions

### 8.1 Technical Constraints

- Relational database with JSON column support required
- Background job queue must support SKIP LOCKED row-level locking
- Web-only client delivery
- No native file format support for .xlsx or PDF floor plans

### 8.2 Regulatory Constraints

- GDPR compliance for EU tenants
- India GST tax split support for intra-state transactions

### 8.3 Business Constraints

- ±0.5 mm manufacturing tolerance is non-negotiable
- Server BOM authority is non-negotiable (BR-054)

---

## 9. Verification & Validation Matrix

| Requirement Area | Verification Method |
|------------------|---------------------|
| Panel generation accuracy | Automated test scripts comparing ±0.5 mm tolerance |
| Material assignment | Unit tests: 100% panel coverage |
| RBAC enforcement | Integration tests per permission matrix row |
| Tenant isolation | Penetration test: cross-org_id query attempts |
| Quote state machine | State transition unit + integration tests |
| Nesting async behavior | Load test: UI responsiveness during background run |
| 2D/3D sync | Automated UI test: 100 edit cycle desync check |
| CNC export validation | Negative test: export blocked without boring anchors |
| GDPR erasure | Integration test: cascade delete with ledger retention |
| Performance targets | Load testing with k6 or equivalent |

---

## 10. Appendices

### Appendix A: Glossary

| Term | Definition |
|------|------------|
| BOM | Bill of Materials |
| Carcass | Structural cabinet frame excluding decorative elements |
| CNC | Computer Numerical Control |
| Dunning | Automated payment overdue escalation |
| Guillotine | Nesting algorithm with continuous straight cuts |
| Kerf | Saw blade material removal width |
| ILP | Integer Linear Programming |
| Nesting | Panel-to-sheet layout optimization |
| OTP | One-Time Password |
| RBAC | Role-Based Access Control |
| SSE | Server-Sent Events |

### Appendix B: Requirement Traceability

| FRD Feature | SRS Requirements |
|-------------|------------------|
| F-001 | REQ-PAN-001 through REQ-PAN-004 |
| F-002 | REQ-PAN-005 through REQ-PAN-007, REQ-MAT-001 through REQ-MAT-003 |
| F-003 | REQ-NST-001 through REQ-NST-008 |
| F-004 | REQ-CAD-004 |
| F-005 | REQ-RUL-001 through REQ-RUL-005, REQ-BOM-001 through REQ-BOM-003 |
| F-006 | REQ-QTE-001 through REQ-QTE-006 |
| F-007 | REQ-MFG-001 through REQ-MFG-006 |
| F-008 | REQ-TEN-001 through REQ-TEN-006 |
| F-009 | REQ-BIL-001 through REQ-BIL-004 |
| F-010 | REQ-API-001 through REQ-API-004 |

### Appendix C: Open Issues Registry

| ID | Description | Blocking Requirements |
|----|-------------|----------------------|
| Q-001 | Missing `material_inventory` migration | REQ-MAT-* procurement extensions |
| Q-003 | Module mapping vs. furniture entity model | REQ-CAD-001 data model finalization |
| Q-010 | Dual layout engines | REQ-RUL-005 |
| Q-028 | 17 missing module type rule entries | REQ-RUL-002 completeness |

---

*End of Software Requirements Specification*
