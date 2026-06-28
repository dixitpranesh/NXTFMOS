# Feature Inventory — FMOS

Complete inventory of implemented roles, permissions, modules, screens, APIs, and workflows. Cross-referenced against source code as of Phase 6.

---

## 1. User Roles

### 1.1 Tenant Roles

| Role | Description | Member Count |
|------|-------------|--------------|
| **Owner** | Full tenant control including billing | 1 per org (created at registration) |
| **Admin** | Organization and project administration (no billing) | 0+ |
| **Designer** | Create/edit projects, modules, manufacturing | 0+ |
| **Viewer** | Read-only projects, modules, templates | 0+ |

**Source:** `packages/shared-constants/src/index.ts`, seeded via `prisma/seed`

### 1.2 Platform Role

| Role | Flag | Capabilities |
|------|------|--------------|
| **Super User** | `isSuperUser` on JWT | Platform audit log, unlock locked users; bypasses all permission checks |

### 1.3 External Actor

| Actor | Context | Capabilities |
|-------|---------|--------------|
| **Client** | Portal token + OTP | Approve or reject quotes in `pending_review` status |

### 1.4 Business Personas (FRD — not separate system roles)

| Persona | Mapped To |
|---------|-----------|
| Independent Designer | Owner or Designer role |
| Interior Enterprise | Owner/Admin + multiple Designers |
| Factory Operator | Designer/Admin with `optimization.run` + `manufacturing.export` |

*No dedicated Factory Operator UI exists in MVP.*

---

## 2. Permissions (19 codes)

| Permission | Owner | Admin | Designer | Viewer |
|------------|:-----:|:-----:|:--------:|:------:|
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

API keys mirror these permission codes as scopes.

---

## 3. Modules & Features

| Module ID | Feature | Implemented | Primary Screen |
|-----------|---------|:-----------:|----------------|
| F-001 | Structural panel generation | ✓ | Workspace → Panels tab |
| F-002 | Material lookup & assignment | ✓ | Workspace → Panels; Admin Materials |
| F-003 | Sheet nesting optimization | ✓ | Manufacturing |
| F-004 | 2D/3D spatial CAD | ✓ | Workspace |
| F-005 | Quote & commercial workflow | ✓ | Workspace → Quote tab |
| F-006 | Client verification portal | ✓ | `/portal/:token` |
| F-007 | CNC & shop automation export | ✓ | Manufacturing → Export |
| F-008 | Organization & member management | ✓ | Settings → Members, Org |
| F-009 | Subscription billing | Partial (stub) | Settings → Billing |
| F-010 | API keys, webhooks, SSE | ✓ | Settings → Integrations |
| F-011 | Template management | ✓ | Templates |
| F-012 | Manufacturing rule manager | Partial (read-only UI) | Admin → Rules |
| F-013 | External client portal | ✓ | Portal |
| F-014 | Data export & GDPR | ✓ | Settings → Data export; Project export |

---

## 4. Screens & Navigation

### 4.1 Feature-to-Screen Mapping

| Screen ID | Route | Permission | Feature(s) |
|-----------|-------|------------|------------|
| S-001 | `/login` | Public | Auth |
| S-002 | `/register` | Public | Auth, org creation |
| S-003 | `/forgot-password` | Public | Auth (stub) |
| S-004 | `/dashboard` | Auth | Home summary |
| S-005 | `/projects` | Auth | Project list |
| S-006 | `/projects/new` | `projects.create` | Project creation |
| S-006e | `/workspace/:projectId` | `projects.read` | Spatial CAD, BOM, Quote |
| S-006g | `/admin/rules` | `rules.manage` | Rule catalog |
| S-007a | `/admin/materials` | `materials.manage` | Materials (hidden from nav) |
| S-007b | `/admin/inventory` | `materials.manage` | Inventory |
| S-008 | `/portal/:token` | Token | Client portal |
| S-009 | `/templates` | `templates.read` | Templates |
| S-010 | `/settings/org` | `org.manage` | Org settings |
| S-011 | `/settings/members` | `org.invite` | Members |
| S-012 | `/settings/billing` | `billing.manage` | Billing |
| S-013 | `/settings/integrations` | `org.manage` | API keys, webhooks |
| S-014 | `/workspace/:id/manufacturing` | `optimization.run` | Nesting, export |
| S-015 | `/workspace/:id/settings` | `projects.update` | Project settings |
| S-016 | `/platform/admin` | Super user | Audit log, unlock |
| S-017 | `/settings/data-export` | `billing.manage` | GDPR |

### 4.2 Workspace Internal Panels

| Panel | Component | Purpose |
|-------|-----------|---------|
| Hierarchy Tree | Left sidebar | Spatial node tree |
| Toolbar | Top | Select, Wall, Module tools |
| 2D Canvas | Center tab | Floor plan drafting |
| 3D Viewport | Center tab | 3D visualization |
| Properties | Right tab | Node geometry editor |
| Panels | Right tab | Generated panel inspector |
| BOM | Right tab | Bill of materials preview |
| Rules | Right tab | Validation warnings |
| Quote | Right tab | Quote lifecycle management |

### 4.3 Hidden or Role-Specific Functionality

| Feature | Access Method | Notes |
|---------|---------------|-------|
| Materials admin | Direct URL `/admin/materials` | Not in sidebar; Inventory linked instead |
| Project delete | Project Settings page | Requires `projects.delete` |
| Member remove | Members page | Requires `org.remove_members` |
| Portal link generation | Quote panel | Requires `projects.update` |
| Floor plan export | Project Settings | DXF, SVG, PNG |
| Platform audit | `/platform/admin` | Super user only |

---

## 5. Forms

| Form | Location | Fields |
|------|----------|--------|
| Login | `/login` | Email, password |
| Register | `/register` | Organization name, email, password |
| New project | `/projects/new` | Project name |
| Project settings | Workspace settings | Project name |
| Org settings | Settings → Org | Organization name |
| Invite member | Settings → Members | Email, role |
| Create template | Templates | Name, furniture type, description |
| API key | Integrations | Name, scope checkboxes |
| Webhook | Integrations | URL, event subscriptions |
| Node properties | Workspace Properties | Dimensions, position (auto-save) |
| Inventory update | Inventory | Quantity, reorder level |
| Portal OTP | Portal | 6-digit code |
| Unlock user | Platform admin | User UUID |

---

## 6. Dashboards & Report-Like Views

| View | Location | Content |
|------|----------|---------|
| Main dashboard | `/dashboard` | Org name, plan, member count, project link |
| Billing usage | Settings → Billing | Plan limits vs usage |
| BOM preview | Workspace → BOM | Line items, hash comparison |
| Quote history | Workspace → Quote | Status transition log |
| Rule validation | Workspace → Rules | Pass/fail, warnings |
| Sheet layout | Manufacturing | Nesting visualization |
| Platform audit log | Platform admin | Cross-tenant events |
| Invoice list | Billing | Invoice history |
| Webhook deliveries | Integrations | Delivery log |

*No dedicated analytics/reporting hub exists.*

---

## 7. API Endpoint Summary

| Prefix | Endpoints | Auth |
|--------|-----------|------|
| `/health` | 1 | None |
| `/v1/auth` | 6 | Mixed |
| `/v1/organizations` | 11 | JWT + permissions |
| `/v1/api-keys` | 3 | JWT + `org.manage` |
| `/v1/webhooks` | 7 | JWT + `org.manage` / HMAC |
| `/v1/templates` | 5 | JWT + template permissions |
| `/v1/platform` | 2 | JWT + super user |
| `/v1/projects` | 15+ | JWT + project permissions |
| `/v1/nodes` | 3 | JWT + module permissions |
| `/v1/modules` | 2 | JWT + manufacturing permissions |
| `/v1/materials` | 2 | JWT |
| `/v1/inventory` | 2 | JWT + `materials.manage` |
| `/v1/admin/rules` | 3 | JWT + `rules.manage` |
| `/v1/quotes` | 3 | JWT + project permissions |
| `/v1/optimization` | 4 | JWT + optimization permissions |
| `/v1/exports` | 1 | JWT + `manufacturing.export` |
| `/v1/portal` | 4 | Token / OTP |
| `/v1/billing` | 6 | JWT + `billing.manage` |

Full endpoint details: see backend inventory in `apps/api/src/server.ts` and route modules.

---

## 8. Database Tables (35 models)

| Category | Tables |
|----------|--------|
| Identity | `users`, `refresh_tokens`, `password_reset_tokens`, `invite_tokens` |
| Tenancy | `organizations`, `organization_members`, `roles`, `role_permissions` |
| Billing | `subscription_plans`, `subscriptions`, `invoices`, `dunning_events` |
| Projects | `projects`, `spatial_nodes` |
| Materials | `global_materials`, `materials`, `material_inventory` |
| Rules | `global_rule_catalog`, `rule_registries`, `hardware_catalog`, `billing_matrices` |
| Manufacturing | `panels`, `bom_audit_logs` |
| Quotes | `quotes`, `quote_line_items`, `structural_snapshots`, `quote_revision_logs`, `portal_tokens`, `portal_otp_attempts`, `quote_transition_idempotency` |
| Optimization | `optimization_runs`, `sheet_layout_items`, `cutlist_items`, `cnc_metadata`, `export_artifacts` |
| Integrations | `api_keys`, `webhook_configs`, `webhook_deliveries` |
| Templates | `templates`, `template_items` |
| Compliance | `audit_ledger`, `gdpr_jobs` |

---

## 9. Workflows

| Workflow ID | Name | Status |
|-------------|------|--------|
| WF-001 | Core operational pipeline | Implemented |
| WF-002 | Quote-to-production | Implemented |
| WF-003 | Design verification | Implemented |
| WF-004 | Billing matrix generation | Partial |
| WF-005 | Production release (CNC export) | Implemented |

---

## 10. Notifications & Integrations

### SSE Events (in-app)

- `quote_status_changed`
- `validation_complete`
- `optimization_complete`

### Webhook Events (outbound)

- `quote.approved`
- `quote.sent_to_factory`
- `optimization.complete`
- `member.invited`

### Email/SMS

| Trigger | Status |
|---------|--------|
| Portal OTP | Stub (console log) |
| Member invite | Not sent (invite token created) |
| Password reset | Stub (no email) |

---

## 11. Settings & Administrative Functions

| Function | Screen | Permission |
|----------|--------|------------|
| Update org name | Settings → Org | `org.manage` |
| Invite/remove members | Settings → Members | `org.invite`, `org.remove_members` |
| Manage API keys | Integrations | `org.manage` |
| Configure webhooks | Integrations | `org.manage` |
| View billing/subscription | Billing | `billing.manage` |
| GDPR data export | Data export | `billing.manage` |
| Schedule org erasure | Data export | `billing.manage` |
| View rule catalog | Admin → Rules | `rules.manage` |
| Manage inventory | Admin → Inventory | `materials.manage` |
| Platform audit log | Platform admin | Super user |
| Unlock user account | Platform admin | Super user |
