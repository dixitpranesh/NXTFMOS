# Functional Requirements Document (FRD)

## Next Gen Furniture Manufacturing Operating System (FMOS)

| Field | Value |
|-------|-------|
| **Document Version** | 1.0 |
| **Date** | June 28, 2026 |
| **Source Document** | PRODUCT REQUIREMENTS DOCUMENT.docx |
| **Status** | Draft for Engineering Review |
| **Audience** | Product, Engineering, QA, Business Stakeholders |

---

## Table of Contents

1. [Introduction](#1-introduction)
2. [Product Overview](#2-product-overview)
3. [User Personas & Roles](#3-user-personas--roles)
4. [Functional Module Map](#4-functional-module-map)
5. [Feature Catalogue](#5-feature-catalogue)
6. [End-to-End Workflows](#6-end-to-end-workflows)
7. [Business Rules Register](#7-business-rules-register)
8. [Calculation & Financial Logic](#8-calculation--financial-logic)
9. [User Interface Requirements](#9-user-interface-requirements)
10. [External Interfaces & Integrations](#10-external-interfaces--integrations)
11. [Acceptance Criteria Summary](#11-acceptance-criteria-summary)
12. [Out of Scope](#12-out-of-scope)
13. [Open Questions & Dependencies](#13-open-questions--dependencies)
14. [Glossary](#14-glossary)

---

## 1. Introduction

### 1.1 Purpose

This Functional Requirements Document (FRD) defines **what** the Next Gen FMOS platform must do from a business and user perspective. It translates the Product Requirements Document into testable functional capabilities, workflows, and acceptance criteria without prescribing implementation technology.

### 1.2 Scope

FMOS is a multi-tenant SaaS platform for the modular furniture and interior design industry. It provides a single digital thread from 2D floor plan layout through 3D visualization to parametric manufacturing outputs (BOM, nesting, CNC toolpaths).

### 1.3 Document Conventions

| Prefix | Meaning |
|--------|---------|
| **F-xxx** | Functional feature identifier |
| **BR-xxx** | Business rule identifier |
| **S-xxx** | Screen / UI context identifier |
| **WF-xxx** | Workflow identifier |
| **AC-xxx** | Acceptance criterion identifier |

---

## 2. Product Overview

### 2.1 Product Vision

FMOS eliminates translational errors, manual handoffs, and data discrepancies between interior designers and factory manufacturing floors by unifying design, retail engineering, costing, and shop-floor automation in one operational interface.

### 2.2 Core Business Domains

| Domain | Description |
|--------|-------------|
| **Spatial Layout & CAD** | Wall-first 2D architectural drawing, snapping engines, layout configuration |
| **3D Interactive Visualization** | Real-time synchronized 3D environments, exploded assembly, presentation modes |
| **Parametric Retail Engineering** | Manufacturing/structural/material rules applied to generate panel layouts and BOM |
| **Quotation & Commercial Workflow** | Multi-tier pricing, localized tax (e.g., India GST), quote lifecycle, client approval |
| **Manufacturing Optimization & Automation** | Sheet nesting (Guillotine/ILP), cutlist sequencing, edge-band scheduling, CNC export |
| **Enterprise SaaS Administration** | Multi-tenant isolation, plan limits, API keys, webhooks, GDPR portability |

### 2.3 Business Objectives

| Objective | Target |
|-----------|--------|
| Zero-error manufacturing handoffs | ±0.5 mm tolerance between approved design and factory panel outputs |
| Automated yield optimization | Reduced scrap via real-time nesting optimization |
| Compressed sales cycles | Binding quotes and manufacturing deployment upon client verification |
| Enterprise scalability | Multi-tenant foundation for thousands of designers and fabrication networks |

---

## 3. User Personas & Roles

### 3.1 Personas

| Persona | System Enum | Primary Context |
|---------|-------------|-----------------|
| Independent Designer | `INDEPENDENT_DESIGNER` | End-to-end design, client sign-off, factory sourcing |
| Interior Enterprise | `INTERIOR_COMPANY` | Distributed designers, commercial reviewers, volume agreements |
| Factory Operator | `FACTORY_OWNER` | CNC machinery, sheet inventory, optimization yield, nesting paths |

### 3.2 Tenant Roles

| Role | Description |
|------|-------------|
| **Owner** | Full tenant control including billing |
| **Admin** | Organization and project administration (no billing) |
| **Designer** | Create/edit projects, modules, manufacturing runs |
| **Viewer** | Read-only access to projects and modules |

### 3.3 RBAC Permission Matrix

| Permission Code | Owner | Admin | Designer | Viewer |
|-----------------|-------|-------|----------|--------|
| `projects.create` | ✓ | ✓ | ✓ | — |
| `projects.read` | ✓ | ✓ | ✓ | ✓ |
| `projects.update` | ✓ | ✓ | ✓ | — |
| `projects.delete` | ✓ | ✓ | — | — |
| `modules.create` | ✓ | ✓ | ✓ | — |
| `modules.read` | ✓ | ✓ | ✓ | ✓ |
| `modules.update` | ✓ | ✓ | ✓ | — |
| `modules.delete` | ✓ | ✓ | — | — |
| `manufacturing.run` | ✓ | ✓ | ✓ | — |
| `manufacturing.export` | ✓ | ✓ | ✓ | — |
| `materials.manage` | ✓ | ✓ | — | — |
| `rules.manage` | ✓ | ✓ | — | — |
| `org.manage` | ✓ | ✓ | — | — |
| `org.invite` | ✓ | ✓ | — | — |
| `org.remove_members` | ✓ | ✓ | — | — |
| `billing.manage` | ✓ | — | — | — |
| `templates.create` | ✓ | ✓ | ✓ | — |
| `templates.read` | ✓ | ✓ | ✓ | ✓ |
| `optimization.run` | ✓ | ✓ | ✓ | — |

### 3.4 Platform Operator

A global `is_super_user` flag exists outside tenant RBAC, granting unrestricted access to system-wide logs, user lockout overrides, and SSO metadata mappings.

---

## 4. Functional Module Map

```
[Identity & Access] ──> [Tenancy & Orgs] ──> [Subscription Billing]
         │                       │                       │
         ▼                       ▼                       ▼
[Spatial CAD Hierarchy] ──> [Parametric Rule Engine] ──> [BOM & Costing Core]
         │                       │                       │
         ▼                       ▼                       ▼
[3D Visualization Canvas] ──> [Nesting Optimization] ──> [CNC & Shop Automation]
```

### 4.1 Module Descriptions

| Module | Functional Responsibility |
|--------|---------------------------|
| **Identity & Access** | Authentication, session management, RBAC enforcement |
| **Tenancy & Orgs** | Organization provisioning, member invites, branding |
| **Subscription Billing** | Plan tiers, payment gateway, dunning, capacity limits |
| **Spatial CAD Hierarchy** | Org → Project → Building → Floor → Room → Wall → Module → Panels |
| **Parametric Rule Engine** | Dual-validation (client + server) structural/manufacturing rules |
| **BOM & Costing Core** | Authoritative server-side BOM, pricing matrices, tax computation |
| **3D Visualization Canvas** | Bidirectional 2D/3D sync, exploded views, presentation mode |
| **Nesting Optimization** | Async guillotine/ILP sheet layout, kerf/grain constraints |
| **CNC & Shop Automation** | Cutlists, edge-band cards, G-code/toolpath export |

---

## 5. Feature Catalogue

### F-001: Structural Panel Generation Core

| Attribute | Detail |
|-----------|--------|
| **Purpose** | Dynamically translate composite structural visual modules into exact parametric lumber panels |
| **Business Value** | Eliminates manual breakdown of cabinet items into component pieces |
| **Preconditions** | Module bound to structural wall path; valid structural configuration catalog applied |
| **Actors** | Designer, System (automated on save) |

**Workflow:**

1. System listens to module save/modification events.
2. Pulls global dimensional structural JSON rules for carcass layout.
3. Calculates exterior reduction factors, panel overlap orientations, top/bottom symmetry rules.
4. Records unique panel records tied to module parent.

**Inputs:** Module dimensions (W×H×D), carcass type, material substrate rules.

**Outputs:** Panel set with length, width, thickness, grain vector per panel.

**Business Rules:**
- Carcass dimensional reductions occur before multi-section splitting matrix evaluation.
- Top and bottom laminate profiles must maintain identical thickness for warping balance.

**Acceptance Criteria (AC-F001-01):** Panel dimensions match reference test cut scripts within ±0.5 mm.

---

### F-002: Material Lookup & Adjacency Assignment

| Attribute | Detail |
|-----------|--------|
| **Purpose** | Map three-tier material hierarchy (Tenant → Global → Rule Fallback) onto manufactured panels |
| **Business Value** | Pricing transparency and exact inventory material assignments |
| **Preconditions** | Material data exists in system master or tenant override table |
| **Actors** | System (panel creation pipeline) |

**Workflow:**

1. Panel creation pipeline invokes material resolution.
2. Query tenant overrides; if null, fetch global baseline catalog.
3. Evaluate room conditions for surface face exposures.
4. Flag panel edge strips for edge-band processing.

**Inputs:** Material identifiers, room usage parameters, visual exposure status.

**Outputs:** Resolved material ID mapping with edge-band perimeter metrics.

**Business Rules:**
- Edge-band tracking triggers automatically for any exposed panel side face.

**Acceptance Criteria (AC-F002-01):** 100% of panels bear explicit material IDs; unassigned faces fail validation.

---

### F-003: High-Yield Mathematical Sheet Nesting

| Attribute | Detail |
|-----------|--------|
| **Purpose** | Arrange rectangular panels onto standard inventory sheets using Guillotine and ILP logic |
| **Business Value** | Minimizes scrap on expensive raw substrates |
| **Preconditions** | Project quote passed validation; no edit lockouts |
| **Actors** | Designer (trigger), Background Worker (execute) |

**Workflow:**

1. User enqueues optimization via background task.
2. Optimization service locks processing records and polls panel requirements.
3. Executes guillotine cut line layout with grain constraints.
4. Generates multi-sheet spatial layout item maps.

**Inputs:** Panel dimensions array, standard sheet (default 2440×1220 mm), kerf width (default 3 mm).

**Outputs:** Optimization layout ID with coordinated multi-sheet item maps.

**Business Rules:**
- Guillotine cuts must stretch continuously end-to-end.
- Kerf width added to every panel boundary calculation.
- Grain direction strictly respected when panels indicate grain constraints.

**Acceptance Criteria (AC-F003-01):** Background worker completes without UI lockup; outputs persisted to database.

---

### F-004: Bidirectional 2D/3D Spatial Synchronization

| Attribute | Detail |
|-----------|--------|
| **Purpose** | Ensure any spatial alteration on 2D canvas instantly updates 3D rendering and vice versa |
| **Preconditions** | Active, unlocked project context |
| **Actors** | Designer |

**Functional Requirements:**
- FR-F004-01: 2D wall/module edits propagate to 3D scene within one render cycle.
- FR-F004-02: 3D transform edits propagate to 2D canvas geometry.
- FR-F004-03: Sync contract enforced at save boundary; server validates consistency.

**Acceptance Criteria (AC-F004-01):** No visible desync after 100 consecutive edit operations in either view.

---

### F-005: Dual-Validation Rule Execution

| Attribute | Detail |
|-----------|--------|
| **Purpose** | Real-time client guardrails plus authoritative server rule evaluation before factory handoff |
| **Actors** | Designer (client), System (server) |

**Functional Requirements:**
- FR-F005-01: Client-side interactive warnings on rule violations during design.
- FR-F005-02: Server-side authoritative pass/fail on quote validation and manufacturing export.
- FR-F005-03: Client preview BOM is diagnostic only; server BOM is financial source of truth (BR-054).

**Acceptance Criteria (AC-F005-01):** Manufacturing export blocked when server validation fails regardless of client state.

---

### F-006: Quotation Lifecycle & State Machine

| Attribute | Detail |
|-----------|--------|
| **Purpose** | Manage quote progression from draft through factory release |
| **Actors** | Designer, Admin, Client (external portal) |

**Allowed State Transitions:**

```
draft → pending_review → approved → sent_to_factory
```

**Functional Requirements:**
- FR-F006-01: Non-admin users cannot skip workflow steps.
- FR-F006-02: `approved` state triggers immutable structural snapshot; workspace locked (BR-011).
- FR-F006-03: External token-gated client approval via verification portal (S-008).
- FR-F006-04: Multi-tier pricing matrices and localized tax (e.g., CGST/SGST split) applied at quote generation.

**Acceptance Criteria (AC-F006-01):** Post-approval edits to geometry or project attributes are rejected by middleware.

---

### F-007: Manufacturing Pipeline & CNC Export

| Attribute | Detail |
|-----------|--------|
| **Purpose** | Translate optimized layouts into factory-ready outputs |
| **Actors** | Designer, Factory Operator |

**Outputs:**
- Factory cutlist tables
- Edge-band tracking cards
- Dynamic G-code / CNC toolpath files

**Functional Requirements:**
- FR-F007-01: Export blocked if required panel anchors or fastener points absent (`cnc_boring_validation`).
- FR-F007-02: Optimization runs must not modify user-drawn spatial layout nodes (BR-036).

---

### F-008: Multi-Tenant Organization Management

| Attribute | Detail |
|-----------|--------|
| **Purpose** | Provision and manage isolated organizational workspaces |
| **Actors** | Owner, Admin, Platform Operator |

**Functional Requirements:**
- FR-F008-01: All data partitioned by `org_id`; cross-tenant access blocked (BR-001).
- FR-F008-02: Member invite/remove with role assignment.
- FR-F008-03: Localized branding properties per organization.
- FR-F008-04: GDPR-compliant organizational tear-down with cascade delete and audit ledger retention.

---

### F-009: Subscription & Capacity Enforcement

| Attribute | Detail |
|-----------|--------|
| **Purpose** | Enforce plan-tier limits and payment lifecycle |
| **Actors** | Owner, System |

**Functional Requirements:**
- FR-F009-01: Creation of projects, members, modules, optimization runs checked against tier matrix (BR-008).
- FR-F009-02: Payment gateway integration for subscription processing.
- FR-F009-03: Automated dunning: progressive alerts → suspension → cancellation.

---

### F-010: API Keys, Webhooks & Event Notifications

| Attribute | Detail |
|-----------|--------|
| **Purpose** | Enable external integrations and real-time project notifications |
| **Actors** | Admin, External Systems |

**Functional Requirements:**
- FR-F010-01: Scoped API key provisioning per organization.
- FR-F010-02: Outbound event webhooks on defined lifecycle events (quote approved, optimization complete).
- FR-F010-03: Server-sent events for live project notifications (not concurrent co-editing).

---

### F-011: Template Management

| Attribute | Detail |
|-----------|--------|
| **Purpose** | Reusable module/layout templates across projects |
| **Actors** | Owner, Admin, Designer |

**Functional Requirements:**
- FR-F011-01: Create, read templates per RBAC matrix.
- FR-F011-02: Apply template to new module instances within spatial hierarchy.

---

### F-012: Manufacturing Rule Manager

| Attribute | Detail |
|-----------|--------|
| **Purpose** | Configure parametric structural assemblies, hardware catalogs, billing matrices |
| **Actors** | Owner, Admin |
| **UI Context** | S-006g |

**Functional Requirements:**
- FR-F012-01: Restrict modifications to Owner/Admin roles.
- FR-F012-02: `manufacturing_rule_json` must validate against structural schema before commit.

---

### F-013: External Client Verification Portal

| Attribute | Detail |
|-----------|--------|
| **Purpose** | Allow end consumers to review and approve quotes without full platform login |
| **Actors** | Client (external) |
| **UI Context** | S-008 |

**Functional Requirements:**
- FR-F013-01: Token-based access without standard auth cookies.
- FR-F013-02: Time-sensitive OTP sent to verified user account for approval actions.
- FR-F013-03: Light, independent interface layout.

---

### F-014: Data Export & Portability

| Attribute | Detail |
|-----------|--------|
| **Purpose** | Support regulatory data export and floor plan outputs |
| **Actors** | Owner, Designer |

**Functional Requirements:**
- FR-F014-01: GDPR data portability export for organizational data.
- FR-F014-02: Floor plan exports in DXF, SVG, or PNG (not native PDF layout generation).
- FR-F014-03: Tabular data transport via CSV or JSON only (no native .xlsx).

---

## 6. End-to-End Workflows

### WF-001: Core Operational Pipeline

```
[Onboard & Config] ──> [Spatial Design] ──> [Parametric Rule Check]
                                                    │
                                                    ▼
[Nesting Optimization] <── [Quote Approval] <── [Authoritative BOM]
         │
         ▼
[CNC Machine Output]
```

### WF-002: Quote-to-Production Sequence

| Step | Actor | Action |
|------|-------|--------|
| 1 | Designer | Run quote validation |
| 2 | Platform | Evaluate rule catalogs |
| 3 | Platform | Return validation pass/fail |
| 4 | Designer/Admin | Lock quote approval |
| 5 | Platform | Enqueue structural snapshots |
| 6 | Designer | Enqueue nesting run |
| 7 | Background Worker | Claim task via row lock |
| 8 | Designer | Poll optimization status |
| 9 | Background Worker | Write sheet layout arrays |

### WF-003: Design Verification Phase

1. Evaluate 2D CAD spatial structures across project hierarchy.
2. Compile placement rules; check wall overlaps and clearance violations.

### WF-004: Authoritative Billing Matrix Generation

1. Query raw panel calculations and hardware components.
2. Apply material tiers and labor multipliers.
3. Generate locked pricing list with tax splits.

### WF-005: Production Release

1. Background workers claim pending optimization via transactional locks.
2. Translate layouts to cutlists, edge-band cards, G-code files.

---

## 7. Business Rules Register

| ID | Rule | Enforcement Point |
|----|------|-------------------|
| **BR-001** | All data entities partitioned by `org_id`; cross-tenant queries blocked at security gateway | API gateway, ORM scoping |
| **BR-008** | Project/member/module/optimization creation checked against subscription tier limits | Pre-create middleware |
| **BR-011** | Quote status `approved` or `sent_to_factory` blocks geometric and project attribute edits | Validation middleware |
| **BR-036** | Optimization passes must not modify or delete user-drawn spatial layout nodes | Optimization service |
| **BR-054** | Server-side BOM is financial source of truth; client preview is diagnostic; discrepancies logged | BOM service, audit log |

---

## 8. Calculation & Financial Logic

| Formula | Expression |
|---------|------------|
| Panel length | `Panel Length = Section Length − Carcass Reduction Margin` |
| Total sheet area | `Σ(Sheet Length × Sheet Width)` |
| Total panel area | `Σ(Panel Length × Panel Width)` |
| Material waste % | `(1 − Total Panel Area / Total Sheet Area) × 100%` |
| Line item cost | `(Quantity × Base Rate) × (1 + Margin Multiplier)` |
| Intra-state GST split | `Tax Total = Taxable Value × (GST% / 2)` applied as CGST and SGST |

---

## 9. User Interface Requirements

### 9.1 Navigation Model

Single-workspace screen block configuration (not dynamic path routing). Sidebars toggle layout states; visibility controllers show/hide sections based on permissions.

### 9.2 Key Screens

| Screen ID | Name | Access | Requirements |
|-----------|------|--------|--------------|
| **S-006e** | Main Design Interface | Designer+ | 2D drafting + 3D visualization; requires active unlocked project |
| **S-006g** | Manufacturing Rule Manager | Owner/Admin | Parametric assemblies, hardware catalogs, billing matrices |
| **S-008** | External Verification Portal | Token + OTP | Client quote review/approval; no standard auth cookies |

### 9.3 Input Validation (User-Facing)

| Entity | Field | Rule |
|--------|-------|------|
| Authentication | password | Minimum 8 alphanumeric characters |
| Spatial Canvas | attachment_ref_v3 | Mandatory anchor mapping to wall vectors before module creation |
| Machining Core | cnc_boring_validation | Block export if anchors/fastener points absent |
| Rules Schema | manufacturing_rule_json | Must match structural validation schema before commit |

---

## 10. External Interfaces & Integrations

| Interface | Direction | Purpose |
|-----------|-----------|---------|
| Payment Gateway | Outbound | Subscription billing, dunning |
| Email/SMS Provider | Outbound | OTP delivery for client portal |
| Webhook Endpoints | Outbound | Tenant-configured event notifications |
| REST API | Inbound | Scoped API key access |
| CNC Machine Files | Outbound | G-code / toolpath export |
| Floor Plan Export | Outbound | DXF, SVG, PNG |
| Data Portability | Outbound | GDPR organizational export |

---

## 11. Acceptance Criteria Summary

| ID | Feature | Criterion |
|----|---------|-----------|
| AC-F001-01 | Panel Generation | ±0.5 mm congruence with test cut scripts |
| AC-F002-01 | Material Assignment | 100% panels have material IDs |
| AC-F003-01 | Nesting | Async completion without UI lockup |
| AC-F004-01 | 2D/3D Sync | No desync after 100 edit cycles |
| AC-F005-01 | Dual Validation | Export blocked on server failure |
| AC-F006-01 | Quote Freeze | Post-approval edits rejected |
| AC-F007-01 | CNC Export | Blocked when boring validation fails |
| AC-F008-01 | Tenant Isolation | Cross-tenant queries return zero results |
| AC-F009-01 | Capacity Limits | Over-limit creation returns explicit error |

---

## 12. Out of Scope

| Exclusion | Rationale |
|-----------|-----------|
| Native desktop or mobile apps | Web-only responsive architecture |
| Real-time concurrent canvas co-editing | SSE notifications only |
| Native .xlsx file formats | CSV/JSON transport only |
| Native PDF floor plan generation | DXF/SVG/PNG only |
| In-app messaging/chat | Quote revision logs only |

---

## 13. Open Questions & Dependencies

| ID | Domain | Finding | Impact |
|----|--------|---------|--------|
| Q-001 | Procurement | `material_inventory` table referenced but no migration scripts | High — procurement features will fail in production |
| Q-003 | Structural Core | Dual model: furniture entity vs. module mapping rows | Medium — migration path ambiguity |
| Q-010 | Engineering Authority | Parallel client-side and backend layout engines | High — spatial logic drift risk |
| Q-028 | Parametric Config | 17 rule warnings for missing module type entries | Medium — unvalidated types may reach factory |

**Dependency:** Q-010 must be resolved before F-001/F-004 implementation — single authoritative processing source required.

---

## 14. Glossary

| Term | Definition |
|------|------------|
| **BOM** | Bill of Materials — panels, edge bands, hardware, auxiliary components |
| **Carcass** | Structural box/frame of a cabinet module excluding doors/drawers |
| **CNC** | Computer Numerical Control manufacturing machinery |
| **Dunning** | Automated overdue payment communication and escalation |
| **Guillotine Optimization** | Nesting where cuts pass continuously through a sheet |
| **Kerf** | Material width removed by saw blade during cutting |
| **Lamination Balance** | Equal laminate thickness on opposing panel faces |
| **Nesting** | Mapping rectangular panels onto stock sheets to maximize yield |
| **Parametric Design** | Geometry driven by interconnected variables and rules |

---

*End of Functional Requirements Document*
