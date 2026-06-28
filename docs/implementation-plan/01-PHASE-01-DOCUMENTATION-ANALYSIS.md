# Phase 1 — Documentation Analysis

## FMOS Implementation Plan

| Field | Value |
|-------|-------|
| **Phase** | 1 — Documentation Analysis |
| **Version** | 1.0 |
| **Date** | June 28, 2026 |

---

## 1. Executive Summary

### 1.1 Product Vision

FMOS is a multi-tenant SaaS platform for the modular furniture and interior design industry. It provides an unbroken digital thread from 2D floor plan layout through 3D customer visualization to parametric machine tooling codes — eliminating translational errors between designers and factory floors.

### 1.2 Business Goals

| Goal | Measurable Target |
|------|-------------------|
| Zero-error manufacturing handoffs | ±0.5 mm tolerance design-to-factory |
| Automated yield optimization | Reduced scrap via nesting optimization |
| Compressed sales cycles | Binding quotes + immediate manufacturing on client approval |
| Enterprise scalability | 1,000+ organizations, thousands of designers |

### 1.3 Target Users

| Persona | Enum | Primary Need |
|---------|------|--------------|
| Independent Designer | `INDEPENDENT_DESIGNER` | End-to-end design, quote, factory handoff |
| Interior Enterprise | `INTERIOR_COMPANY` | Multi-designer workflows, commercial review |
| Factory Operator | `FACTORY_OWNER` | Nesting, cutlists, CNC files, inventory |
| Tenant Owner/Admin | RBAC roles | Org management, rules, billing |
| Tenant Designer | RBAC roles | Spatial design, manufacturing triggers |
| Tenant Viewer | RBAC roles | Read-only project access |
| External Client | Token + OTP | Quote review and approval |
| Platform Operator | `is_super_user` | System logs, lockouts, SSO metadata |

### 1.4 Core Modules

1. Identity & Access
2. Tenancy & Organizations
3. Subscription Billing
4. Spatial CAD Hierarchy
5. Parametric Rule Engine
6. BOM & Costing Core
7. 3D Visualization Canvas
8. Nesting Optimization
9. CNC & Shop Automation
10. API Keys, Webhooks & Events
11. External Client Portal
12. Platform Administration

### 1.5 Primary Workflows

| ID | Workflow | Summary |
|----|----------|---------|
| WF-001 | Core Operational Pipeline | Onboard → Design → Rules → BOM → Quote → Nesting → CNC |
| WF-002 | Quote-to-Production | 9-step sequence from validation to sheet layout |
| WF-003 | Design Verification | 2D CAD evaluation, overlap/clearance checks |
| WF-004 | Billing Matrix Generation | Panels + hardware → pricing + tax |
| WF-005 | Production Release | Optimization → cutlists → edge-band → G-code |

### 1.6 System Objectives

- Single authoritative server-side manufacturing engine
- Strict multi-tenant data isolation (`org_id` on every entity)
- Dual-validation: client diagnostic + server authoritative
- Async background processing for nesting and heavy compute
- Immutable artifacts after quote approval
- GDPR-compliant data portability and erasure

---

## 2. Functional Analysis

### 2.1 Complete Feature Inventory

| ID | Feature | Priority | Actors | Module |
|----|---------|----------|--------|--------|
| F-001 | Structural Panel Generation | P1 | Designer, System | Rule Engine |
| F-002 | Material Lookup & Adjacency | P1 | System | Materials |
| F-003 | Sheet Nesting Optimization | P1 | Designer, Worker | Manufacturing |
| F-004 | 2D/3D Spatial Sync | P1 | Designer | Spatial CAD |
| F-005 | Dual-Validation Rule Execution | P1 | Designer, System | Rule Engine |
| F-006 | Quotation Lifecycle | P1 | Designer, Admin, Client | Commercial |
| F-007 | Manufacturing Pipeline & CNC Export | P1 | Designer, Factory Op | Manufacturing |
| F-008 | Multi-Tenant Organization Management | P1 | Owner, Admin | Tenancy |
| F-009 | Subscription & Capacity Enforcement | P1 | Owner, System | Billing |
| F-010 | API Keys, Webhooks & Events | P2 | Admin, External | Platform |
| F-011 | Template Management | P2 | Owner, Admin, Designer | Spatial CAD |
| F-012 | Manufacturing Rule Manager | P1 | Owner, Admin | Rule Engine |
| F-013 | External Client Verification Portal | P1 | Client | Commercial |
| F-014 | Data Export & Portability | P2 | Owner, Designer | Platform |

### 2.2 Complete Screen Inventory

| Screen ID | Name | Route (Proposed) | Access | Key Components |
|-----------|------|------------------|--------|----------------|
| S-001 | Login | `/login` | Public | AuthForm |
| S-002 | Register | `/register` | Public | AuthForm, OrgCreate |
| S-003 | Forgot Password | `/forgot-password` | Public | AuthForm |
| S-004 | Organization Dashboard | `/dashboard` | Authenticated | ProjectList, Stats |
| S-005 | Project List | `/projects` | projects.read | DataTable, Filters |
| S-006 | Project Create/Edit | `/projects/new`, `/projects/:id/settings` | projects.create/update | ProjectForm |
| **S-006e** | **Main Design Interface** | `/workspace/:projectId` | Designer+ | 2D Canvas, 3D Viewport, Sidebars |
| **S-006g** | **Manufacturing Rule Manager** | `/admin/rules` | Owner/Admin | RuleEditor, JSON Schema Form |
| S-007 | Materials Manager | `/admin/materials` | materials.manage | MaterialTable, MaterialForm |
| S-007b | Hardware Catalog | `/admin/hardware` | rules.manage | HardwareTable |
| S-007c | Billing Matrices | `/admin/billing-matrices` | rules.manage | PricingMatrixEditor |
| S-008 | External Verification Portal | `/portal/:token` | Token + OTP | QuoteSummary, OTPForm |
| S-009 | Organization Settings | `/settings/org` | org.manage | BrandingForm, MemberTable |
| S-010 | Member Management | `/settings/members` | org.invite | InviteForm, RoleSelector |
| S-011 | Billing & Subscription | `/settings/billing` | billing.manage | PlanSelector, PaymentHistory |
| S-012 | API Keys & Webhooks | `/settings/integrations` | org.manage | APIKeyManager, WebhookConfig |
| S-013 | Templates Library | `/templates` | templates.read | TemplateGrid |
| S-014 | Manufacturing Dashboard | `/workspace/:projectId/manufacturing` | manufacturing.run | OptimizationStatus, ExportPanel |
| S-015 | Quote Management | `/workspace/:projectId/quotes` | projects.update | QuoteStateMachine, BOMView |
| S-016 | Platform Admin Console | `/platform/admin` | is_super_user | AuditLog, UserLockout, SSOConfig |
| S-017 | GDPR Export | `/settings/data-export` | billing.manage | ExportJobStatus |
| S-018 | Inventory Management | `/admin/inventory` | materials.manage | InventoryTable *(depends on Q-001)* |

**Note:** S-006e uses a single-workspace shell per FRD §9.1. React Router handles entry/exit; internal panels toggle via state, not nested routes.

### 2.3 Complete User Action Inventory

| Domain | User Actions |
|--------|--------------|
| **Auth** | Register, login, logout, refresh session, reset password |
| **Org** | Create org, update branding, invite member, remove member, assign role, delete org (GDPR) |
| **Project** | Create, read, update, delete, lock/unlock (system), export floor plan |
| **Spatial** | Draw walls, create rooms, place modules, snap geometry, edit dimensions, delete nodes, attach module to wall |
| **2D/3D** | Edit in 2D, edit in 3D, toggle exploded view, presentation mode |
| **Rules** | Create/edit/delete manufacturing rules, validate JSON schema |
| **Materials** | CRUD tenant materials, override global catalog, manage inventory stock |
| **Panels** | Trigger generation (automatic on save), view panel list, inspect edge-band |
| **BOM** | Preview BOM (client), generate authoritative BOM (server), view line items |
| **Quotes** | Create quote, submit for review, approve, reject, send to factory, view history |
| **Portal** | View quote (token), request OTP, approve/reject quote |
| **Nesting** | Enqueue optimization, poll status, view sheet layouts, view waste % |
| **Manufacturing** | Run validation, export cutlist, export edge-band cards, download G-code |
| **Templates** | Create template, apply template to module |
| **Billing** | Select plan, pay subscription, view invoices, manage payment method |
| **Integrations** | Create/revoke API key, configure webhook URL, test webhook |
| **Admin** | View audit log, unlock user, manage SSO mappings |

### 2.4 Complete Business Process Inventory

| Process | Trigger | Outcome |
|---------|---------|---------|
| User Registration & Org Provisioning | Sign-up | New org + owner membership |
| Member Invitation | Admin invite | Pending invite → accepted membership |
| Project Creation | Designer action | Empty spatial hierarchy |
| Module Placement | Designer on wall | Module node + attachment_ref_v3 |
| Panel Generation | Module save | Panel records with dimensions |
| Material Resolution | Panel creation | Material ID + edge-band flags |
| Rule Validation | Manual or pre-quote | Pass/fail + warnings |
| BOM Generation | Quote validation | Locked server BOM |
| Quote State Transition | User action | Status change + side effects |
| Structural Snapshot | Quote approved | Immutable JSON + edit lock |
| Nesting Optimization | User enqueue | Sheet layout arrays |
| CNC Export | User download | Cutlist + G-code files |
| Subscription Payment | Billing cycle | Plan active/suspended |
| Dunning Escalation | Payment failure | Alert → suspend → cancel |
| GDPR Erasure | Owner request | Cascade delete + audit retention |
| Webhook Dispatch | Lifecycle event | Signed POST to tenant URL |

### 2.5 Complete Permission Inventory

All 19 permission codes from FRD §3.3:

`projects.create`, `projects.read`, `projects.update`, `projects.delete`, `modules.create`, `modules.read`, `modules.update`, `modules.delete`, `manufacturing.run`, `manufacturing.export`, `materials.manage`, `rules.manage`, `org.manage`, `org.invite`, `org.remove_members`, `billing.manage`, `templates.create`, `templates.read`, `optimization.run`

Plus platform-level: `is_super_user` (outside tenant RBAC).

### 2.6 Complete Validation Inventory

| Entity | Field | Rule | Layer |
|--------|-------|------|-------|
| Auth | password | Min 8 alphanumeric | Client + Server (Zod) |
| Auth | email | Valid email format | Client + Server |
| Spatial | attachment_ref_v3 | Required for module creation | Client + Server |
| Spatial | geometry | Valid JSON schema per node_type | Server |
| Rules | manufacturing_rule_json | Matches structural schema | Server (AJV/Zod) |
| Panels | material_id | Required before validation pass | Server |
| Panels | boring_points | Required before CNC export | Server |
| Quotes | status transition | Valid state machine path | Server |
| Quotes | edit on locked project | Blocked when approved/sent_to_factory | Server middleware |
| Billing | capacity | Within plan tier limits | Server pre-create |
| Portal | token | Not expired | Server |
| Portal | OTP | Valid, not expired, rate limited | Server |
| Org | cross-tenant access | Blocked | Gateway + Prisma middleware |

### 2.7 Complete Business Rules Inventory

| ID | Rule | Description |
|----|------|-------------|
| BR-001 | Multi-Tenant Isolation | All entities partitioned by org_id |
| BR-008 | Subscription Capacity | Pre-create checks against tier limits |
| BR-011 | Approval Freeze | No edits after approved/sent_to_factory |
| BR-036 | Design Override Protection | Optimization cannot modify spatial nodes |
| BR-054 | Authoritative BOM | Server BOM is financial truth; client is diagnostic |

**Derived rules from feature specs:**

| ID | Rule | Source |
|----|------|--------|
| BR-D01 | Carcass reductions before section splitting | F-001 |
| BR-D02 | Top/bottom laminate thickness must match | F-001 |
| BR-D03 | Edge-band auto-trigger on exposed faces | F-002 |
| BR-D04 | Guillotine cuts end-to-end | F-003 |
| BR-D05 | Kerf added to all panel boundaries | F-003 |
| BR-D06 | Grain direction respected in nesting | F-003 |
| BR-D07 | Non-admin cannot skip quote states | F-006 |

### 2.8 Complete Integration Inventory

| Integration | Protocol | Direction | Priority |
|-------------|----------|-----------|----------|
| Payment Gateway (Razorpay/Stripe) | REST + Webhooks | Bidirectional | P1 |
| Email Provider (SendGrid/SES) | REST | Outbound | P1 |
| SMS Provider (Twilio/MSG91) | REST | Outbound | P1 |
| Object Storage (S3/MinIO) | S3 API | Outbound | P1 |
| Tenant Webhooks | HTTPS POST | Outbound | P2 |
| Public REST API | REST | Inbound | P2 |
| SSE Event Stream | HTTP SSE | Outbound | P2 |
| CNC File Download | HTTPS | Outbound | P1 |

---

## 3. Domain Analysis

### 3.1 Domain Terminology

| Term | Business Meaning | Technical Representation |
|------|------------------|-------------------------|
| Carcass | Structural cabinet box/frame | Rule parameter in manufacturing_rule_json |
| Panel | Individual cut piece | `panels` table row |
| BOM | Complete parts list | `quote_line_items` + server computation |
| Nesting | Sheet layout optimization | `optimization_runs` + `sheet_layout_items` |
| Kerf | Saw blade width (default 3mm) | Parameter in nesting job |
| Guillotine | Continuous straight cut pattern | Nesting algorithm mode |
| Edge-band | Decorative strip on exposed edge | JSON on panel.edge_band |
| Grain vector | Material grain direction | panel.grain_vector |
| attachment_ref_v3 | Wall anchor for module | spatial_nodes.attachment_ref_v3 |
| Structural snapshot | Immutable approved design | structural_snapshots.snapshot_json |
| Dunning | Payment overdue escalation | Background job + billing state |

### 3.2 Manufacturing Logic

```
Module Save Event
    → Load furniture_type rules
    → Apply carcass reduction: panel_length = section_length - margin
    → Validate lamination balance
    → Split into panels (multi-section matrix)
    → Resolve materials (tenant → global → fallback)
    → Flag edge-band on exposed faces
    → Compute boring points for CNC
    → Persist panels

Quote Approved
    → Create structural snapshot (immutable)
    → Lock project edits
    → Enqueue snapshot job

Nesting Request
    → Validate quote approved + not locked for edit
    → Enqueue background job
    → Guillotine layout with kerf + grain
    → Compute waste_pct = (1 - panel_area/sheet_area) × 100
    → Persist sheet_layout_items

CNC Export
    → Validate all panels have boring_points
    → Generate cutlist, edge-band cards, G-code
    → Store in object storage
```

### 3.3 Industry-Specific Calculations

| Calculation | Formula | Precision |
|-------------|---------|-----------|
| Panel length | `Section Length − Carcass Reduction Margin` | ±0.5 mm |
| Line item cost | `(Qty × Base Rate) × (1 + Margin Multiplier)` | 2 decimal currency |
| CGST/SGST | `Taxable Value × (GST% / 2)` each | 2 decimal currency |
| Material waste % | `(1 − Panel Area / Sheet Area) × 100%` | 2 decimal percent |
| Kerf adjustment | Add kerf_mm to every panel boundary in nesting | 0.01 mm |

### 3.4 Business Constraints

- ±0.5 mm manufacturing tolerance is non-negotiable
- Server BOM is absolute financial authority
- No native .xlsx or PDF floor plan generation
- No concurrent multi-user canvas editing
- Web-only (responsive, no native apps)
- Default sheet: 2440×1220 mm; default kerf: 3 mm

### 3.5 Regulatory Requirements

| Regulation | Requirement | Implementation |
|------------|-------------|----------------|
| GDPR | Data portability | Org-level JSON/CSV export job |
| GDPR | Right to erasure | Cascade delete + audit ledger retention (7 years) |
| GDPR | PII protection | Encryption at rest |
| India GST | Intra-state CGST/SGST split | BOM tax computation |
| OWASP | Secure authentication | JWT + HttpOnly cookies, Argon2id |

### 3.6 Hidden Business Logic (Implicit in Documents)

| Logic | Source | Impact |
|-------|--------|--------|
| Admin can reject quote back to draft from pending_review | TDD quote state machine | Must implement reverse transition for Admin only |
| Client preview BOM discrepancy logging | BR-054 | Background audit log entry |
| Plan tier limits apply to optimization runs | BR-008 | Count optimization_runs per billing period |
| Quote revision logs substitute for chat | PRD out of scope | Audit trail on quote transitions |
| Super-user SSO metadata mappings | FRD §3.4 | Platform admin feature — schema undefined |
| Inventory reorder alerts | Q-001 legacy reference | Depends on material_inventory table |
| 17 missing module type rules | Q-028 | Factory could receive unvalidated types |

### 3.7 Complex Workflows

**Highest complexity:**
1. 2D/3D bidirectional sync with server authoritative save
2. Panel generation pipeline (rules → materials → edge-band → boring)
3. Quote approval freeze with immutable snapshot
4. Async nesting with job polling and SSE notification
5. External portal token + OTP approval flow

---

## 4. Requirement Traceability (Summary)

Full matrix in [15-TRACEABILITY-MATRIX.md](./15-TRACEABILITY-MATRIX.md).

### Example Trace: Panel Generation (F-001)

| Layer | Identifier |
|-------|------------|
| Business Requirement | Zero-error manufacturing handoffs (±0.5 mm) |
| Functional Requirement | F-001, FR-F001 workflow |
| SRS Requirement | REQ-PAN-001 through REQ-PAN-004 |
| Implementation Module | `rule-engine` + `panel-service` |
| API | `POST /modules/:id/generate-panels`, `PATCH /nodes/:id` (triggers regen) |
| Database Tables | `spatial_nodes`, `panels`, `rule_registries`, `materials` |
| UI Screen | S-006e (Main Design Interface) — panel inspector sidebar |

---

## 5. Document Conflict Register

| Conflict | Documents | Resolution |
|----------|-----------|------------|
| PostgreSQL vs MySQL | TDD vs User Stack | **MySQL 8+** with Prisma middleware tenant scoping |
| NestJS vs Express/Fastify | TDD vs User Stack | **Fastify** with modular service architecture |
| Route-less vs React Router | FRD vs User Stack | Router for app shell; workspace panels via state |
| SSE vs WebSocket | SRS vs User Stack | **SSE primary** per SRS REQ-API-003 |
| Python nesting worker vs Node-only | TDD vs User Stack | **Guillotine in Node MVP**; ILP deferred |
| Separate hierarchy tables vs spatial_nodes | TDD ER diagram vs TDD §5.2 | **Unified spatial_nodes** (TDD §5.2 wins) |
| PostgreSQL RLS vs app-layer isolation | TDD vs MySQL | **Prisma middleware + repository scoping** |

---

*End of Phase 1 — Documentation Analysis*
