# End User Guide — FMOS

A module-by-module guide for business users. Written in plain language with step-by-step instructions.

---

## Table of Contents

1. [Getting Started](#1-getting-started)
2. [Dashboard](#2-dashboard)
3. [Projects](#3-projects)
4. [Design Workspace](#4-design-workspace)
5. [Quotes & Client Approval](#5-quotes--client-approval)
6. [Manufacturing](#6-manufacturing)
7. [Templates](#7-templates)
8. [Client Portal](#8-client-portal)
9. [Settings](#9-settings)

---

## 1. Getting Started

### 1.1 Creating Your Account

1. Open the FMOS web application in your browser.
2. Click **Create account** (or go to `/register`).
3. Enter your **organization name** (your company or studio name).
4. Enter your **email** and **password**.
5. Click **Create account**.

[Screenshot: Registration form]

**Expected outcome:** You are signed in and land on the Dashboard. You are the **Owner** of your new organization.

### 1.2 Signing In

1. Go to `/login`.
2. Enter your email and password.
3. Click **Sign in**.

[Screenshot: Login page]

### 1.3 Signing Out

Click **Sign out** in the top-right corner of any page.

---

## 2. Dashboard

### Module Overview

| | |
|---|---|
| **Purpose** | Home screen showing organization summary |
| **Business Value** | Quick orientation and navigation hub |
| **Who Should Use It** | All users |

### Navigation

- Click **Dashboard** in the left sidebar, or go to `/dashboard`
- No special permission required (any signed-in user)

### Screen Overview

[Screenshot: Dashboard]

| Element | Purpose |
|---------|---------|
| Organization name card | Shows your company name and subscription plan |
| Members count | Number of team members in your organization |
| Projects link | Quick navigation to project list |
| Manage members link | Visible only to users with `org.manage` permission |

---

## 3. Projects

### Module Overview

| | |
|---|---|
| **Purpose** | Create and manage furniture design projects |
| **Business Value** | Central container for all design, quoting, and manufacturing work |
| **Who Should Use It** | Designers, Admins, Owners (Viewers can browse only) |

### Navigation

- Click **Projects** in the sidebar → `/projects`
- Create new: requires `projects.create` permission

### Screen Overview — Project List

[Screenshot: Project list]

| Element | Purpose |
|---------|---------|
| Search box | Filter projects by name |
| **New project** button | Create a new project (permission-gated) |
| Project cards | Show project name, status, and quote status |
| Empty state | Prompts to create first project when none exist |

### Creating a Project

1. Click **New project**.
2. Enter a **project name** (e.g., "Smith Residence Kitchen").
3. Click **Create**.

**Expected outcome:** You are taken directly to the Design Workspace for the new project.

### Project Settings

Access via **Project settings** link in the workspace header (`/workspace/:id/settings`).

| Element | Purpose |
|---------|---------|
| Name field | Rename the project |
| **Save** button | Save changes (disabled when project is edit-locked) |
| Export section | Download floor plan as DXF, SVG, or PNG |
| **Delete project** button | Permanently remove project (Admin/Owner only) |

---

## 4. Design Workspace

### Module Overview

| | |
|---|---|
| **Purpose** | 2D floor plan drafting and 3D visualization with parametric panel generation |
| **Business Value** | Single interface for spatial design through to BOM and quoting |
| **Who Should Use It** | Designers primarily; Viewers can browse |

### Navigation

- Open a project from the Projects list
- URL: `/workspace/:projectId`
- Requires `projects.read` permission

### Screen Layout

[Screenshot: Design workspace full layout]

```
┌─────────────────────────────────────────────────────────────┐
│  ← Projects    Project Name    [Locked] [Quote: draft]      │
│                    Manufacturing | Project settings          │
├──────────┬──────────────────────────────┬───────────────────┤
│          │  [Select] [Wall] [Module]    │                   │
│ Hierarchy│──────────────────────────────│  Properties       │
│  Tree    │                              │  Panels           │
│          │   2D Canvas  |  3D View      │  BOM              │
│          │                              │  Rules            │
│          │                              │  Quote            │
└──────────┴──────────────────────────────┴───────────────────┘
```

### Toolbar

| Tool | Icon/Label | Purpose |
|------|------------|---------|
| Select | Select | Click to select nodes on canvas |
| Wall | Wall | Draw architectural walls |
| Module | Module | Place furniture modules on walls |

### Hierarchy Tree (Left Panel)

Shows the spatial structure: Building → Floor → Room → Wall → Module.

- Click a node to select it
- Selected node properties appear in the right panel

### Canvas Views (Center)

| Tab | Purpose |
|-----|---------|
| **2D Canvas** | Top-down floor plan view for drafting |
| **3D View** | Three-dimensional visualization of the design |

Changes in one view are reflected in the other.

### Right Panel Tabs

#### Properties Tab

Edit dimensions and position of the selected node. Changes auto-save after a brief pause.

| Field | Applies To | Purpose |
|-------|------------|---------|
| Width, Height, Depth | Modules | Physical dimensions in millimeters |
| Position X, Y | All nodes | Canvas placement |

#### Panels Tab

Shows parametric panels generated for the selected module.

| Column | Purpose |
|--------|---------|
| Panel name | Identifier (e.g., side-left, top) |
| Dimensions | Length × width × thickness |
| Material | Assigned material ID |
| Grain | Grain direction vector |

#### BOM Tab

Bill of Materials preview for the entire project.

| Element | Purpose |
|---------|---------|
| Line items table | Materials, hardware, quantities |
| Total | Aggregated cost estimate |
| Hash compare | Verify client vs server BOM consistency |

#### Rules Tab

Manufacturing validation results.

| Indicator | Meaning |
|-----------|---------|
| Green check | Validation passed |
| Yellow warning | Non-blocking advisory |
| Red error | Blocking issue — must fix before quote |

Click **Run validation** to re-check rules.

#### Quote Tab

See [Section 5: Quotes & Client Approval](#5-quotes--client-approval).

### Common Design Tasks

#### Draw a Wall

1. Select the **Wall** tool in the toolbar.
2. Click on the 2D canvas to place wall start point.
3. Click again to place end point.
4. The wall appears in the hierarchy tree under the current room.

#### Place a Module

1. Select a wall in the hierarchy tree.
2. Select the **Module** tool.
3. Click on the wall in the 2D canvas to place the module.
4. Adjust dimensions in the **Properties** tab.

#### Generate Panels

Panels are generated when you run the manufacturing pipeline. After placing modules with valid dimensions, panels appear in the **Panels** tab.

---

## 5. Quotes & Client Approval

### Module Overview

| | |
|---|---|
| **Purpose** | Generate pricing quotes and manage approval workflow |
| **Business Value** | Binding client sign-off before manufacturing |
| **Who Should Use It** | Designers (submit), Admins/Owners (approve), Clients (portal) |

### Quote Workflow Overview

```
draft → pending_review → approved → sent_to_factory
```

### Using the Quote Panel

Open the **Quote** tab in the workspace right panel.

[Screenshot: Quote panel]

| Element | Purpose |
|---------|---------|
| Status badge | Current quote status |
| Line items | Pricing breakdown |
| **Generate quote from BOM** | Create quote from validated BOM |
| Transition buttons | Move quote through workflow stages |
| Portal link section | Generate client approval link |
| Revision history | Log of all status changes |

### Step-by-Step: Create and Submit a Quote

1. Ensure validation has passed (Rules tab shows green).
2. Open the **Quote** tab.
3. Click **Generate quote from BOM**.
4. Review line items and total.
5. Click **Submit for review** (Designer action).

**Expected outcome:** Quote status changes to `pending_review`.

### Step-by-Step: Approve a Quote (Admin/Owner)

1. Open the project workspace.
2. Go to the **Quote** tab.
3. Review the quote details.
4. Click **Approve**.

**Expected outcome:**

- Quote status = `approved`
- Project becomes **edit-locked** (no further design changes)
- Structural snapshot saved for manufacturing

### Step-by-Step: Send Client Portal Link

1. With an active quote, enter the client's email in the portal section.
2. Click **Generate portal link**.
3. Copy the link and share it with your client (email, messaging).

**Note:** In development, OTP codes are logged to the server console rather than sent by email.

---

## 6. Manufacturing

### Module Overview

| | |
|---|---|
| **Purpose** | Sheet nesting optimization and CNC file export |
| **Business Value** | Automated yield optimization and shop-floor ready outputs |
| **Who Should Use It** | Designers, factory operators |

### Navigation

- From workspace header: click **Manufacturing**
- URL: `/workspace/:projectId/manufacturing`
- Requires `optimization.run` permission
- **Requires an approved quote**

### Screen Overview

[Screenshot: Manufacturing page]

| Element | Purpose |
|---------|---------|
| Status indicator | Optimization run status (pending/processing/completed/failed) |
| **Run optimization** button | Start nesting job |
| Sheet layout canvas | Visual display of panel placements on sheets |
| **Export all** button | Download cutlist, edgeband, and G-code files |
| Download links | Individual artifact downloads after export |

### Step-by-Step: Run Optimization and Export

1. Ensure the project quote is **approved**.
2. Navigate to the Manufacturing page.
3. Click **Run optimization**.
4. Wait for status to show **completed** (progress shown via live updates).
5. Review the sheet layout visualization.
6. Click **Export all**.
7. Download the generated files:
   - **Cutlist** (CSV) — panel cut dimensions and sequence
   - **Edgeband** (JSON) — edge banding schedule
   - **G-code** (NC) — CNC machine program

**Expected outcome:** Factory-ready manufacturing files downloaded.

---

## 7. Templates

### Module Overview

| | |
|---|---|
| **Purpose** | Reusable furniture module configurations |
| **Business Value** | Speed up repetitive designs across projects |
| **Who Should Use It** | Designers, Admins, Owners |

### Navigation

- Click **Templates** in sidebar → `/templates`
- Requires `templates.read` (create requires `templates.create`)

### Screen Overview

[Screenshot: Templates page]

| Element | Purpose |
|---------|---------|
| Create form | Name, furniture type, description |
| Template cards | List of saved templates |
| **Apply** action | Insert template into a project module |

### Creating a Template

1. Navigate to Templates.
2. Fill in **name**, **furniture type**, and **description**.
3. Click **Create template**.

---

## 8. Client Portal

### Module Overview

| | |
|---|---|
| **Purpose** | Allow end clients to review and approve quotes without a FMOS account |
| **Business Value** | Faster sales cycles with secure client sign-off |
| **Who Should Use It** | External clients (no login required) |

### Access

Clients receive a unique link: `/portal/:token` (valid for 7 days).

### Screen Overview

[Screenshot: Client portal]

| Element | Purpose |
|---------|---------|
| Project name | Identifies the project |
| Quote status | Current approval state |
| Total amount | Quote total |
| **Send verification code** | Request OTP |
| OTP input | 6-digit verification code |
| **Approve quote** | Accept the quote |
| **Reject quote** | Decline and return to designer |

### Client Instructions

1. Open the link your designer sent you.
2. Review the quote summary and total.
3. Click **Send verification code**.
4. Check your email/SMS for the 6-digit code (in development: ask your designer for the code).
5. Enter the code and click **Approve quote** or **Reject quote**.

**After approval:** The design is locked and manufacturing can proceed.

---

## 9. Settings

Settings are accessed via the **Settings** link in the sidebar. Individual pages require specific permissions.

### Organization Settings (`/settings/org`)

- **Permission:** `org.manage`
- **Purpose:** Update organization display name

### Members (`/settings/members`)

- **Permission:** `org.invite` to view; `org.remove_members` to remove
- **Purpose:** Invite team members and manage roles

| Element | Purpose |
|---------|---------|
| Members table | Name, email, role, join date |
| **Invite member** | Open invite form |
| Invite form | Email + role selection |
| **Remove** | Remove member from organization |

### Billing (`/settings/billing`)

- **Permission:** `billing.manage` (Owner only)
- **Purpose:** View subscription plan, usage limits, invoices

### Integrations (`/settings/integrations`)

- **Permission:** `org.manage`
- **Purpose:** API keys and webhook configuration

### Data Export (`/settings/data-export`)

- **Permission:** `billing.manage` (Owner only)
- **Purpose:** GDPR data portability export and org erasure scheduling

---

## Appendix: Status Indicators

| Indicator | Meaning |
|-----------|---------|
| **Locked** badge on project | Quote approved; design cannot be edited |
| Quote: draft | Quote created, not yet submitted |
| Quote: pending review | Awaiting approval |
| Quote: approved | Client/admin approved; ready for manufacturing |
| Quote: sent to factory | Released to production |
| Optimization: pending | Job queued |
| Optimization: processing | Nesting in progress |
| Optimization: completed | Layout ready for export |
| Optimization: failed | Job failed; retry available |
