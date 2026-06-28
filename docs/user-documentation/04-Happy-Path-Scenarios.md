# Happy Path Scenarios — FMOS

Testable success scenarios for every implemented feature and workflow. Each scenario represents ideal successful execution.

**Legend:** HP = Happy Path scenario ID

---

## Authentication & Onboarding

### HP-001: User Registration

| Field | Value |
|-------|-------|
| **Scenario ID** | HP-001 |
| **Feature Name** | User Registration (F-008) |
| **Business Objective** | Onboard a new organization with an Owner account |
| **User Role** | New user (becomes Owner) |
| **Preconditions** | FMOS web app accessible; email not already registered |
| **Trigger** | User navigates to Register page |

**Step-by-Step User Actions:**

1. Open `/register`
2. Enter organization name, email, and password
3. Click **Create account**

**Expected System Response:**

- Account and organization created
- User assigned Owner role with all 19 permissions
- JWT access token issued; refresh token set in HTTP-only cookie
- Redirect to `/dashboard`

**Data Created/Updated:**

- `users`, `organizations`, `organization_members`, `roles` (Owner assignment)
- `refresh_tokens`

**Success Criteria:** User lands on dashboard; org name displayed

**Postconditions:** User can create projects and manage organization

**Related Business Rules:** BR-008 (plan limits apply to new org on free tier)

**Related APIs:** `POST /v1/auth/register`

**Related Database Tables:** `users`, `organizations`, `organization_members`, `refresh_tokens`

---

### HP-002: User Login

| Field | Value |
|-------|-------|
| **Scenario ID** | HP-002 |
| **Feature Name** | User Login |
| **User Role** | Any registered user |
| **Preconditions** | Valid account exists |
| **Trigger** | User navigates to Login page |

**Steps:**

1. Open `/login`
2. Enter email and password
3. Click **Sign in**

**Expected Response:** JWT issued; redirect to `/dashboard` (or prior destination)

**APIs:** `POST /v1/auth/login`

**Tables:** `refresh_tokens` (new token row)

---

### HP-003: User Logout

| Field | Value |
|-------|-------|
| **Scenario ID** | HP-003 |
| **Feature Name** | User Logout |
| **User Role** | Authenticated user |
| **Preconditions** | Active session |
| **Trigger** | Click **Sign out** in header |

**Steps:**

1. Click **Sign out** in application header

**Expected Response:** Refresh token revoked; redirect to `/login`; access token cleared

**APIs:** `POST /v1/auth/logout`

---

### HP-004: Session Refresh

| Field | Value |
|-------|-------|
| **Scenario ID** | HP-004 |
| **Feature Name** | Token Refresh |
| **User Role** | Authenticated user |
| **Preconditions** | Valid refresh cookie; access token expired |
| **Trigger** | API call with expired access token |

**Expected Response:** New access token issued automatically via refresh cookie

**APIs:** `POST /v1/auth/refresh`

---

### HP-005: Accept Member Invite

| Field | Value |
|-------|-------|
| **Scenario ID** | HP-005 |
| **Feature Name** | Member Invite Acceptance |
| **User Role** | Invited user |
| **Preconditions** | Valid invite token; user may be new or existing |
| **Trigger** | User submits invite acceptance (API; no dedicated UI route) |

**Steps:**

1. Receive invite token (email stub — token available in API response during dev)
2. Call accept-invite with token, name, password (if new user)

**Expected Response:** Membership created; session issued

**APIs:** `POST /v1/auth/accept-invite`

**Tables:** `organization_members`, `invite_tokens` (consumed)

**Note:** No `/invite/:token` UI screen exists; acceptance is API-only.

---

## Dashboard & Navigation

### HP-010: View Dashboard

| Field | Value |
|-------|-------|
| **Scenario ID** | HP-010 |
| **Feature Name** | Dashboard |
| **User Role** | Any authenticated user |
| **Preconditions** | Logged in |
| **Trigger** | Navigate to `/dashboard` |

**Expected Response:** Organization name, subscription plan, member count, link to projects displayed

---

## Project Management

### HP-020: Create Project

| Field | Value |
|-------|-------|
| **Scenario ID** | HP-020 |
| **Feature Name** | Project Creation (F-003) |
| **User Role** | Owner, Admin, or Designer |
| **Preconditions** | `projects.create` permission; within plan project limit |
| **Trigger** | Click **New project** on Projects page |

**Steps:**

1. Navigate to `/projects`
2. Click **New project** (or **Create project** if empty)
3. Enter project name
4. Click **Create**

**Expected Response:** Project created; redirect to workspace

**Data Created:** `projects` row with default spatial hierarchy root

**APIs:** `POST /v1/projects`

**Success Criteria:** Workspace loads with empty/default hierarchy

---

### HP-021: List and Search Projects

| Field | Value |
|-------|-------|
| **Scenario ID** | HP-021 |
| **Feature Name** | Project List |
| **User Role** | Any authenticated user |
| **Preconditions** | Logged in |
| **Trigger** | Navigate to `/projects` |

**Steps:**

1. Open `/projects`
2. Optionally type in search box to filter by name

**Expected Response:** Paginated project cards with name, status, quote status

**APIs:** `GET /v1/projects`

---

### HP-022: Update Project Settings

| Field | Value |
|-------|-------|
| **Scenario ID** | HP-022 |
| **Feature Name** | Project Settings |
| **User Role** | Owner, Admin, Designer |
| **Preconditions** | `projects.update`; project not edit-locked |
| **Trigger** | Navigate to workspace settings |

**Steps:**

1. Open `/workspace/:projectId/settings`
2. Change project name
3. Click **Save**

**APIs:** `PATCH /v1/projects/:id`

---

### HP-023: Export Floor Plan

| Field | Value |
|-------|-------|
| **Scenario ID** | HP-023 |
| **Feature Name** | Floor Plan Export (F-014) |
| **User Role** | Any user with `projects.read` |
| **Preconditions** | Project has spatial design |
| **Trigger** | Click export on Project Settings |

**Steps:**

1. Open project settings
2. Select format (DXF, SVG, or PNG)
3. Click export

**Expected Response:** File download initiated

**APIs:** `GET /v1/projects/:id/export?format=dxf|svg|png`

---

### HP-024: Delete Project

| Field | Value |
|-------|-------|
| **Scenario ID** | HP-024 |
| **Feature Name** | Project Deletion |
| **User Role** | Owner or Admin |
| **Preconditions** | `projects.delete`; project not `sent_to_factory` |
| **Trigger** | Click **Delete project** on settings |

**Expected Response:** Soft delete; project removed from list

**APIs:** `DELETE /v1/projects/:id`

---

## Spatial Design (Workspace)

### HP-030: Create Spatial Hierarchy

| Field | Value |
|-------|-------|
| **Scenario ID** | HP-030 |
| **Feature Name** | Spatial CAD Hierarchy (F-004) |
| **User Role** | Designer |
| **Preconditions** | Project exists; not edit-locked; `projects.update` or `modules.create` |
| **Trigger** | Use toolbar and hierarchy tree in workspace |

**Steps:**

1. Open `/workspace/:projectId`
2. Select **Wall** tool; draw walls on 2D canvas
3. Select **Module** tool; place module on wall
4. Verify hierarchy tree shows Building → Floor → Room → Wall → Module

**Expected Response:** Spatial nodes created; 2D and 3D views synchronized

**APIs:** `POST /v1/projects/:id/nodes`, `PATCH /v1/nodes/:id`

**Tables:** `spatial_nodes`

---

### HP-031: Edit Node Properties

| Field | Value |
|-------|-------|
| **Scenario ID** | HP-031 |
| **Feature Name** | Node Property Editor |
| **User Role** | Designer |
| **Preconditions** | Node selected; project not locked |
| **Trigger** | Select node in hierarchy or canvas |

**Steps:**

1. Select a module in hierarchy tree
2. Open **Properties** tab in right panel
3. Adjust dimensions (width, height, depth)
4. Wait for auto-save (debounced)

**Expected Response:** Node updated; 2D/3D views refresh

**APIs:** `PATCH /v1/nodes/:id`

---

### HP-032: Switch 2D/3D Views

| Field | Value |
|-------|-------|
| **Scenario ID** | HP-032 |
| **Feature Name** | 2D/3D Visualization |
| **User Role** | Any user with `projects.read` |
| **Preconditions** | Workspace open with spatial nodes |
| **Trigger** | Click view tabs |

**Steps:**

1. Click **2D Canvas** tab — verify floor plan view
2. Click **3D View** tab — verify 3D rendering matches layout

**Success Criteria:** Selection and geometry consistent across views (AC-F004-01)

---

## Panel Generation & Engineering

### HP-040: Generate Panels for Module

| Field | Value |
|-------|-------|
| **Scenario ID** | HP-040 |
| **Feature Name** | Panel Generation (F-001) |
| **User Role** | Designer |
| **Preconditions** | Module exists with valid dimensions; not edit-locked; `manufacturing.run` |
| **Trigger** | Generate panels action |

**Steps:**

1. Select a module in workspace
2. Trigger panel generation (via API or workspace flow)
3. Open **Panels** tab

**Expected Response:** Panel records created with dimensions, thickness, grain

**APIs:** `POST /v1/modules/:id/generate-panels`, `GET /v1/modules/:id/panels`

**Tables:** `panels`

**Success Criteria:** Panel dimensions within ±0.5mm (AC-F001-01)

---

### HP-041: Run Project Validation

| Field | Value |
|-------|-------|
| **Scenario ID** | HP-041 |
| **Feature Name** | Rule Validation (F-012) |
| **User Role** | Designer |
| **Preconditions** | Project has modules/panels; `manufacturing.run` |
| **Trigger** | Run validation |

**Steps:**

1. Open workspace **Rules** tab or trigger validation
2. Review pass/fail results and warnings

**Expected Response:** Validation report; SSE `validation_complete` event

**APIs:** `POST /v1/projects/:id/validate`

**Success Criteria:** Export blocked on failure (AC-F005-01)

---

### HP-042: View BOM Preview

| Field | Value |
|-------|-------|
| **Scenario ID** | HP-042 |
| **Feature Name** | Bill of Materials |
| **User Role** | Any user with `projects.read` |
| **Preconditions** | Panels generated |
| **Trigger** | Open BOM tab |

**Steps:**

1. Open workspace **BOM** tab
2. Review line items, quantities, material assignments
3. Optionally compare client vs server BOM hash

**Expected Response:** Authoritative server-side BOM displayed

**APIs:** `GET /v1/projects/:id/bom`, `POST /v1/projects/:id/bom/compare`

**Tables:** `bom_audit_logs`

**Success Criteria:** 100% panels have material IDs (AC-F002-01)

---

## Quote & Commercial Workflow

### HP-050: Generate Quote from BOM

| Field | Value |
|-------|-------|
| **Scenario ID** | HP-050 |
| **Feature Name** | Quote Creation (F-005) |
| **User Role** | Designer |
| **Preconditions** | Validation passed; BOM generated; not edit-locked |
| **Trigger** | Click **Generate quote from BOM** |

**Steps:**

1. Open workspace **Quote** tab
2. Click **Generate quote from BOM**

**Expected Response:** Quote created in `draft` status with line items

**APIs:** `POST /v1/projects/:id/quotes`

**Tables:** `quotes`, `quote_line_items`

---

### HP-051: Submit Quote for Review

| Field | Value |
|-------|-------|
| **Scenario ID** | HP-051 |
| **Feature Name** | Quote Submission |
| **User Role** | Designer |
| **Preconditions** | Quote in `draft` status |
| **Trigger** | Click transition to **Pending review** |

**Steps:**

1. In Quote panel, click **Submit for review** (draft → pending_review)

**Expected Response:** Quote status updated; revision log entry created

**APIs:** `POST /v1/quotes/:id/transition` with `targetStatus: pending_review`

**Tables:** `quote_revision_logs`

---

### HP-052: Admin Approve Quote

| Field | Value |
|-------|-------|
| **Scenario ID** | HP-052 |
| **Feature Name** | Quote Approval |
| **User Role** | Owner or Admin |
| **Preconditions** | Quote in `pending_review` |
| **Trigger** | Click **Approve** |

**Steps:**

1. Open Quote panel as Admin/Owner
2. Click **Approve** (pending_review → approved)

**Expected Response:**

- Quote status = `approved`
- Project `editLocked = true`
- Structural snapshot captured
- Webhook `quote.approved` fired
- SSE `quote_status_changed` event

**APIs:** `POST /v1/quotes/:id/transition` with `targetStatus: approved`

**Tables:** `quotes`, `projects`, `structural_snapshots`, `quote_revision_logs`

**Success Criteria:** Post-approval edits rejected (AC-F006-01)

---

### HP-053: Send Quote to Factory

| Field | Value |
|-------|-------|
| **Scenario ID** | HP-053 |
| **Feature Name** | Production Release |
| **User Role** | Owner or Admin |
| **Preconditions** | Quote in `approved` status |
| **Trigger** | Click **Send to factory** |

**Steps:**

1. In Quote panel, click **Send to factory** (approved → sent_to_factory)

**Expected Response:** Quote locked; webhook `quote.sent_to_factory` fired

**APIs:** `POST /v1/quotes/:id/transition` with `targetStatus: sent_to_factory`

---

### HP-054: Generate Client Portal Link

| Field | Value |
|-------|-------|
| **Scenario ID** | HP-054 |
| **Feature Name** | Portal Link (F-013) |
| **User Role** | Designer, Admin, or Owner |
| **Preconditions** | Active quote exists; `projects.update` |
| **Trigger** | Enter client email and generate link |

**Steps:**

1. In Quote panel, enter client email
2. Click **Generate portal link**

**Expected Response:** Portal URL returned (7-day token TTL)

**APIs:** `POST /v1/quotes/:id/portal-link`

**Tables:** `portal_tokens`

---

## Client Portal

### HP-060: Client Reviews and Approves Quote

| Field | Value |
|-------|-------|
| **Scenario ID** | HP-060 |
| **Feature Name** | Client Portal Approval (F-006, F-013) |
| **User Role** | Client (external) |
| **Preconditions** | Valid portal token; quote in `pending_review` |
| **Trigger** | Client opens portal link |

**Steps:**

1. Open `/portal/:token`
2. Review quote summary (project name, status, total)
3. Click **Send verification code**
4. Enter 6-digit OTP (dev: check server console log)
5. Click **Approve quote**

**Expected Response:**

- Quote transitions to `approved`
- Project edit-locked
- Structural snapshot captured

**APIs:** `GET /v1/portal/:token`, `POST /v1/portal/:token/otp`, `POST /v1/portal/:token/approve`

**Tables:** `portal_otp_attempts`, `quotes`, `structural_snapshots`

---

### HP-061: Client Rejects Quote

| Field | Value |
|-------|-------|
| **Scenario ID** | HP-061 |
| **Feature Name** | Client Portal Rejection |
| **User Role** | Client |
| **Preconditions** | Valid portal token; quote in `pending_review` |
| **Trigger** | Client rejects after OTP verification |

**Steps:**

1. Complete OTP flow
2. Click **Reject quote**

**Expected Response:** Quote returns to `draft`; designer can revise

**APIs:** `POST /v1/portal/:token/reject`

---

## Manufacturing & Optimization

### HP-070: Run Sheet Nesting Optimization

| Field | Value |
|-------|-------|
| **Scenario ID** | HP-070 |
| **Feature Name** | Nesting Optimization (F-003) |
| **User Role** | Designer |
| **Preconditions** | Quote approved; `optimization.run`; within plan limits |
| **Trigger** | Click **Run optimization** on Manufacturing page |

**Steps:**

1. Navigate to `/workspace/:projectId/manufacturing`
2. Click **Run optimization**
3. Monitor status (pending → processing → completed)

**Expected Response:** Optimization job enqueued (202); SSE progress updates; sheet layout available on completion

**APIs:** `POST /v1/projects/:id/optimize`, `GET /v1/optimization/:runId/status`, `GET /v1/optimization/:runId/layout`

**Tables:** `optimization_runs`, `sheet_layout_items`

**Success Criteria:** Nesting completes without UI lockup (AC-F003-01)

---

### HP-071: Export Manufacturing Artifacts

| Field | Value |
|-------|-------|
| **Scenario ID** | HP-071 |
| **Feature Name** | CNC Export (F-007) |
| **User Role** | Designer |
| **Preconditions** | Optimization completed; `manufacturing.export`; boring points present |
| **Trigger** | Click **Export all** |

**Steps:**

1. On Manufacturing page with completed run
2. Click **Export all**
3. Download cutlist (CSV), edgeband (JSON), G-code (NC) files

**Expected Response:** Download links for all artifact types

**APIs:** `GET /v1/optimization/:runId/export`, `GET /v1/exports/:artifactId/download`

**Tables:** `cutlist_items`, `cnc_metadata`, `export_artifacts`

**Success Criteria:** CNC export blocked without boring points (AC-F007-01)

---

### HP-072: View Sheet Layout

| Field | Value |
|-------|-------|
| **Scenario ID** | HP-072 |
| **Feature Name** | Sheet Layout Visualization |
| **User Role** | Designer |
| **Preconditions** | Optimization status = completed |
| **Trigger** | Manufacturing page loads layout |

**Expected Response:** `SheetLayoutCanvas` renders panel placements on sheets

**APIs:** `GET /v1/optimization/:runId/layout`

---

## Templates

### HP-080: Create Template

| Field | Value |
|-------|-------|
| **Scenario ID** | HP-080 |
| **Feature Name** | Template Management (F-011) |
| **User Role** | Designer, Admin, or Owner |
| **Preconditions** | `templates.create` |
| **Trigger** | Create template on Templates page |

**Steps:**

1. Navigate to `/templates`
2. Fill name, furniture type, description
3. Click **Create template**

**APIs:** `POST /v1/templates`

**Tables:** `templates`, `template_items`

---

### HP-081: Apply Template to Project

| Field | Value |
|-------|-------|
| **Scenario ID** | HP-081 |
| **Feature Name** | Apply Template |
| **User Role** | Designer |
| **Preconditions** | Template exists; `modules.create` |
| **Trigger** | Apply template action |

**APIs:** `POST /v1/templates/:id/apply`

---

## Organization & Members

### HP-090: Invite Team Member

| Field | Value |
|-------|-------|
| **Scenario ID** | HP-090 |
| **Feature Name** | Member Invite (F-008) |
| **User Role** | Owner or Admin |
| **Preconditions** | `org.invite`; within member plan limit |
| **Trigger** | Click **Invite member** |

**Steps:**

1. Navigate to Settings → Members
2. Click **Invite member**
3. Enter email and select role (Admin, Designer, or Viewer)
4. Click **Send invite**

**Expected Response:** Invite token created; success message displayed

**APIs:** `POST /v1/organizations/current/members/invite`

**Tables:** `invite_tokens`

**Note:** Invite email not sent in MVP (GAP-06).

---

### HP-091: Remove Team Member

| Field | Value |
|-------|-------|
| **Scenario ID** | HP-091 |
| **Feature Name** | Member Removal |
| **User Role** | Owner or Admin |
| **Preconditions** | `org.remove_members`; target is not Owner |
| **Trigger** | Click **Remove** on member row |

**APIs:** `DELETE /v1/organizations/current/members/:userId`

---

### HP-092: Update Organization Settings

| Field | Value |
|-------|-------|
| **Scenario ID** | HP-092 |
| **Feature Name** | Organization Settings |
| **User Role** | Owner or Admin |
| **Preconditions** | `org.manage` |
| **Trigger** | Update org name |

**APIs:** `PATCH /v1/organizations/current`

---

## Materials & Inventory

### HP-100: Create Material

| Field | Value |
|-------|-------|
| **Scenario ID** | HP-100 |
| **Feature Name** | Material Management (F-002) |
| **User Role** | Owner or Admin |
| **Preconditions** | `materials.manage` |
| **Trigger** | Create material via API or Materials admin page |

**APIs:** `POST /v1/materials`

**Tables:** `materials`

---

### HP-101: Update Inventory Levels

| Field | Value |
|-------|-------|
| **Scenario ID** | HP-101 |
| **Feature Name** | Inventory Management |
| **User Role** | Owner or Admin |
| **Preconditions** | `materials.manage` |
| **Trigger** | Edit quantity on Inventory page |

**Steps:**

1. Navigate to `/admin/inventory`
2. Update quantity and reorder level inline
3. Save changes

**APIs:** `PUT /v1/inventory/:materialId`

**Tables:** `material_inventory`

---

## Integrations

### HP-110: Create API Key

| Field | Value |
|-------|-------|
| **Scenario ID** | HP-110 |
| **Feature Name** | API Key Provisioning (F-010) |
| **User Role** | Owner or Admin |
| **Preconditions** | `org.manage` |
| **Trigger** | Create key on Integrations page |

**Steps:**

1. Settings → Integrations
2. Enter key name; select permission scopes
3. Click **Create API key**
4. Copy displayed key (shown once)

**APIs:** `POST /v1/api-keys`

**Tables:** `api_keys`

---

### HP-111: Configure Webhook

| Field | Value |
|-------|-------|
| **Scenario ID** | HP-111 |
| **Feature Name** | Webhook Configuration |
| **User Role** | Owner or Admin |
| **Preconditions** | `org.manage` |
| **Trigger** | Register webhook |

**Steps:**

1. Settings → Integrations
2. Enter URL; select events (quote.approved, optimization.complete, etc.)
3. Click **Create webhook**
4. Optionally click **Test** to send test payload

**APIs:** `POST /v1/webhooks`, `POST /v1/webhooks/:id/test`

**Tables:** `webhook_configs`, `webhook_deliveries`

---

## Billing & GDPR

### HP-120: View Subscription and Usage

| Field | Value |
|-------|-------|
| **Scenario ID** | HP-120 |
| **Feature Name** | Billing Dashboard (F-009) |
| **User Role** | Owner |
| **Preconditions** | `billing.manage` |
| **Trigger** | Navigate to Settings → Billing |

**APIs:** `GET /v1/billing/subscription`, `GET /v1/billing/invoices`

---

### HP-121: GDPR Data Export

| Field | Value |
|-------|-------|
| **Scenario ID** | HP-121 |
| **Feature Name** | Data Export (F-014) |
| **User Role** | Owner |
| **Preconditions** | `billing.manage` |
| **Trigger** | Request export on Data export page |

**Steps:**

1. Settings → Data export
2. Click **Request data export**
3. Wait for job completion
4. Download JSON export file

**APIs:** `POST /v1/organizations/current/export`, `GET /v1/organizations/current/export/:jobId/download`

**Tables:** `gdpr_jobs`

**Success Criteria:** NFR-CMP-001

---

## Platform Administration

### HP-130: View Platform Audit Log

| Field | Value |
|-------|-------|
| **Scenario ID** | HP-130 |
| **Feature Name** | Platform Audit |
| **User Role** | Super user |
| **Preconditions** | `isSuperUser = true` |
| **Trigger** | Navigate to `/platform/admin` |

**APIs:** `GET /v1/platform/audit-log`

**Tables:** `audit_ledger`

---

### HP-131: Unlock User Account

| Field | Value |
|-------|-------|
| **Scenario ID** | HP-131 |
| **Feature Name** | User Unlock |
| **User Role** | Super user |
| **Preconditions** | User account locked due to failed login attempts |
| **Trigger** | Submit user UUID on Platform admin page |

**APIs:** `POST /v1/platform/users/:id/unlock`

---

## Security

### HP-140: Cross-Tenant Access Blocked

| Field | Value |
|-------|-------|
| **Scenario ID** | HP-140 |
| **Feature Name** | Tenant Isolation |
| **User Role** | Any authenticated user |
| **Preconditions** | User belongs to Org A |
| **Trigger** | Attempt to access Org B resource |

**Expected Response:** 403 Forbidden or 404 Not Found

**Success Criteria:** AC-F008-01

---

### HP-141: Edit Lock After Quote Approval

| Field | Value |
|-------|-------|
| **Scenario ID** | HP-141 |
| **Feature Name** | Edit Lock Guard |
| **User Role** | Designer |
| **Preconditions** | Project edit-locked after quote approval |
| **Trigger** | Attempt to modify spatial nodes or project |

**Expected Response:** 409 Conflict or UI disabled state

**Success Criteria:** AC-F006-01

---

## Scenario Index

| ID | Feature Area | Role |
|----|--------------|------|
| HP-001–005 | Auth & onboarding | All |
| HP-010 | Dashboard | All |
| HP-020–024 | Projects | Designer+ |
| HP-030–032 | Spatial design | Designer+ |
| HP-040–042 | Engineering | Designer |
| HP-050–054 | Quotes | Designer, Admin |
| HP-060–061 | Client portal | Client |
| HP-070–072 | Manufacturing | Designer |
| HP-080–081 | Templates | Designer+ |
| HP-090–092 | Organization | Admin |
| HP-100–101 | Materials | Admin |
| HP-110–111 | Integrations | Admin |
| HP-120–121 | Billing/GDPR | Owner |
| HP-130–131 | Platform | Super user |
| HP-140–141 | Security | System |
