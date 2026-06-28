# Role-Based User Guides — FMOS

Separate quick-reference guides for each role, listing only features available to that role.

---

## Owner Guide

**You are the organization founder with full control including billing.**

### What You Can Do

| Area | Capabilities |
|------|--------------|
| **Projects** | Create, view, edit, delete all projects |
| **Design** | Full workspace access (2D/3D, panels, BOM) |
| **Quotes** | Create, submit, approve, send to factory |
| **Manufacturing** | Run optimization, export CNC files |
| **Templates** | Create and apply templates |
| **Team** | Invite/remove members, assign any role |
| **Organization** | Update org settings |
| **Billing** | Manage subscription, view invoices, GDPR export |
| **Integrations** | Create API keys and webhooks |
| **Admin** | Manage materials, inventory, rules |

### Your Typical Day

1. Review dashboard and project status
2. Approve quotes submitted by designers
3. Manage team members and billing
4. Configure integrations for ERP/factory systems
5. Release approved quotes to factory

### Screens You Use Most

- `/dashboard` — morning overview
- `/projects` — project portfolio
- `/workspace/:id` → Quote tab — approvals
- `/settings/members` — team management
- `/settings/billing` — subscription

### Permissions You Have

All 19 permissions including exclusive `billing.manage`.

---

## Admin Guide

**You manage the organization and projects but cannot access billing.**

### What You Can Do

| Area | Capabilities |
|------|--------------|
| **Projects** | Create, view, edit, delete |
| **Design** | Full workspace access |
| **Quotes** | Approve, reject, send to factory |
| **Manufacturing** | Run optimization, export |
| **Templates** | Create and apply |
| **Team** | Invite/remove members |
| **Organization** | Update org settings |
| **Integrations** | API keys and webhooks |
| **Admin** | Materials, inventory, rules |

### What You Cannot Do

- Access billing or invoices
- Request GDPR data export
- Schedule organization erasure

### Your Typical Day

1. Review projects awaiting quote approval
2. Approve or reject quotes from designers
3. Manage team invites
4. Configure manufacturing rules and materials
5. Send approved quotes to factory

### Key Workflows

- **Quote approval:** Workspace → Quote tab → Approve
- **Member management:** Settings → Members
- **Factory release:** Quote tab → Send to factory

---

## Designer Guide

**You design projects, generate quotes, and run manufacturing.**

### What You Can Do

| Area | Capabilities |
|------|--------------|
| **Projects** | Create, view, edit (not delete) |
| **Design** | Full workspace: walls, modules, 2D/3D |
| **Engineering** | Generate panels, run validation, view BOM |
| **Quotes** | Generate quote, submit for review (not approve) |
| **Manufacturing** | Run optimization, export files |
| **Templates** | Create and apply |

### What You Cannot Do

- Approve quotes (only submit for review)
- Delete projects
- Manage team members
- Access billing, integrations, or admin screens
- Manage materials or inventory

### Your Typical Day

1. Open active project in workspace
2. Design spatial layout (walls, modules)
3. Generate panels and run validation
4. Generate quote and submit for review
5. After approval: run manufacturing optimization
6. Export cutlist and G-code for factory

### Key Workflows

- **New project:** Projects → New project → Design
- **Submit quote:** Quote tab → Generate → Submit for review
- **Manufacturing:** Header → Manufacturing → Run optimization → Export

### Quote Permissions

As a Designer, you can only transition: `draft → pending_review`

---

## Viewer Guide

**You have read-only access to projects and templates.**

### What You Can Do

| Area | Capabilities |
|------|--------------|
| **Projects** | View project list and open workspaces |
| **Design** | Browse 2D/3D views, panels, BOM (no editing) |
| **Templates** | Browse template library |
| **Quotes** | View quote status and line items (no actions) |

### What You Cannot Do

- Create or edit projects
- Draw walls or place modules
- Generate panels, quotes, or manufacturing exports
- Approve quotes or manage team
- Access any admin or settings screens (except viewing dashboard)

### Your Typical Use Cases

- Client stakeholder reviewing design progress
- Management reviewing project portfolio
- Factory previewing approved designs (read-only)

### Navigation Available

- Dashboard
- Projects (view only)
- Templates (view only)
- Workspace (browse only — editing controls disabled or blocked)

---

## Client Guide (External Portal User)

**You review and approve quotes without a FMOS account.**

### What You Can Do

- View quote summary via portal link
- Request OTP verification code
- Approve or reject the quote

### How to Use the Portal

1. Open the link your designer sent (valid 7 days)
2. Review project name, quote status, and total amount
3. Click **Send verification code**
4. Enter the 6-digit code you receive
5. Click **Approve quote** or **Reject quote**

### What Happens After Approval

- The quote is locked and approved
- The designer cannot modify the design
- Manufacturing can proceed

### What Happens After Rejection

- Quote returns to draft status
- Designer revises the design and resubmits

### You Do Not Need

- A FMOS account or password
- Any special software — just a web browser

---

## Platform Super User Guide

**You operate the FMOS platform across all tenants.**

### What You Can Do

- View cross-tenant audit log
- Unlock user accounts locked by failed logins
- Bypass all permission checks (for support operations)

### Access

- `/platform/admin` (visible in sidebar only for super users)

### What You Should Not Do

- Modify tenant data without authorization
- Share super user credentials
- Use super user access for routine tenant operations

### Typical Support Tasks

1. **User locked out:** Get user UUID → Platform admin → Unlock
2. **Audit investigation:** Platform admin → Review audit log entries
3. **Cross-tenant issue:** Use audit log to trace events

---

## Permission Quick Reference

| Permission | Owner | Admin | Designer | Viewer |
|------------|:-----:|:-----:|:--------:|:------:|
| Create projects | ✓ | ✓ | ✓ | — |
| View projects | ✓ | ✓ | ✓ | ✓ |
| Edit projects | ✓ | ✓ | ✓ | — |
| Delete projects | ✓ | ✓ | — | — |
| Run manufacturing | ✓ | ✓ | ✓ | — |
| Export CNC files | ✓ | ✓ | ✓ | — |
| Approve quotes | ✓ | ✓ | — | — |
| Submit quotes | ✓ | ✓ | ✓ | — |
| Manage billing | ✓ | — | — | — |
| Manage team | ✓ | ✓ | — | — |
| Manage materials | ✓ | ✓ | — | — |
| API keys/webhooks | ✓ | ✓ | — | — |
