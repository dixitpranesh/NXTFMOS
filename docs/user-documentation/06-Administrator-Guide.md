# Administrator Guide — FMOS

Documentation for organization administrators and platform operators.

---

## Table of Contents

1. [Organization Administration](#1-organization-administration)
2. [User & Role Management](#2-user--role-management)
3. [Master Data](#3-master-data)
4. [System Configuration](#4-system-configuration)
5. [Integrations](#5-integrations)
6. [Billing & Subscriptions](#6-billing--subscriptions)
7. [GDPR & Compliance](#7-gdpr--compliance)
8. [Platform Administration](#8-platform-administration)
9. [Audit & Monitoring](#9-audit--monitoring)
10. [Maintenance & Troubleshooting](#10-maintenance--troubleshooting)

---

## 1. Organization Administration

### Who Can Administer

| Task | Owner | Admin |
|------|:-----:|:-----:|
| Update org name | ✓ | ✓ |
| Invite members | ✓ | ✓ |
| Remove members | ✓ | ✓ |
| Manage billing | ✓ | — |
| API keys / webhooks | ✓ | ✓ |
| GDPR export/erasure | ✓ | — |

### Updating Organization Profile

1. Navigate to **Settings → Organization** (`/settings/org`).
2. Update the organization name.
3. Click **Save**.

**API:** `PATCH /v1/organizations/current`

**Permission required:** `org.manage`

---

## 2. User & Role Management

### System Roles

FMOS provides four fixed tenant roles. Custom roles are not supported in MVP.

| Role | Best For |
|------|----------|
| **Owner** | Company founder; billing and full control |
| **Admin** | Office manager; team and project administration |
| **Designer** | Interior designers; daily design and quoting work |
| **Viewer** | Clients, stakeholders; read-only project access |

### Inviting a New Member

1. Go to **Settings → Members**.
2. Click **Invite member**.
3. Enter email address.
4. Select role: Admin, Designer, or Viewer (Owner cannot be invited).
5. Click **Send invite**.

**What happens:**

- An invite token is created in the database
- In production: invite email would be sent (currently stub — GAP-06)
- Invitee accepts via `POST /v1/auth/accept-invite` API

### Removing a Member

1. On the Members page, find the member row.
2. Click **Remove**.
3. Confirm the action.

**Restrictions:**

- Cannot remove the Owner
- Requires `org.remove_members` permission

### Role Assignment Guidelines

| Scenario | Recommended Role |
|----------|------------------|
| Company owner / founder | Owner |
| Project manager | Admin |
| Interior designer | Designer |
| Factory CNC operator | Designer (with manufacturing focus) |
| Client stakeholder (internal) | Viewer |
| Accountant (billing only) | Owner (billing is Owner-only) |

---

## 3. Master Data

### Materials

**Access:** `/admin/materials` (direct URL) or API  
**Permission:** `materials.manage`

Materials define substrates (plywood, MDF, laminate) used in panel generation and BOM costing.

| Field | Purpose |
|-------|---------|
| Name | Display name |
| Thickness | Panel thickness in mm |
| Global material link | Reference to global catalog entry |

**API:** `GET/POST /v1/materials`

### Inventory

**Access:** `/admin/inventory` (sidebar link)  
**Permission:** `materials.manage`

Track sheet stock levels for nesting optimization.

| Field | Purpose |
|-------|---------|
| Material | Linked material |
| Quantity | Available sheets |
| Reorder level | Alert threshold |

**API:** `GET /v1/inventory`, `PUT /v1/inventory/:materialId`

### Manufacturing Rules

**Access:** `/admin/rules`  
**Permission:** `rules.manage`

View the organization's manufacturing rule catalog. The current UI is **read-only**; rule creation/editing is via API.

**API:** `GET/POST/PUT /v1/admin/rules`

### Templates

**Access:** `/templates`  
**Permission:** `templates.read` / `templates.create`

Reusable module configurations shared across projects.

---

## 4. System Configuration

### Subscription Plan Limits

| Resource | Free | Starter | Professional | Enterprise |
|----------|------|---------|--------------|------------|
| Projects | 3 | 10 | 50 | Unlimited |
| Members | 2 | 5 | 25 | Unlimited |
| Modules | 50 | 200 | 2,000 | Unlimited |
| Optimizations/month | 5 | 20 | 100 | Unlimited |

When a limit is reached, the API returns a clear capacity error (AC-F009-01).

**Note:** Limits are placeholder values pending product sign-off (GAP-02).

### Environment Configuration

Administrators deploying FMOS should configure (see `docs/DEV-SETUP.md` and `.env`):

| Variable | Purpose |
|----------|---------|
| `DATABASE_URL` | MySQL connection |
| `REDIS_URL` | Cache and job queue |
| `JWT_PRIVATE_KEY` / `JWT_PUBLIC_KEY` | Token signing |
| `STORAGE_*` | MinIO/S3 file storage |
| `CORS_ORIGIN` | Allowed frontend origin |

---

## 5. Integrations

### API Keys

**Access:** Settings → Integrations  
**Permission:** `org.manage`

API keys allow external systems to call FMOS APIs programmatically.

#### Creating an API Key

1. Enter a descriptive **name** (e.g., "ERP Integration").
2. Select **scopes** (permission checkboxes mirroring RBAC).
3. Click **Create API key**.
4. **Copy the key immediately** — it is shown only once.

**Format:** `fmos_live_<random>`  
**Usage:** `Authorization: Bearer fmos_live_...`

#### Revoking an API Key

Click **Revoke** on the key row. Revoked keys cannot be restored.

### Webhooks

Webhooks deliver real-time event notifications to external URLs.

#### Supported Events

| Event | Trigger |
|-------|---------|
| `quote.approved` | Quote transitions to approved |
| `quote.sent_to_factory` | Quote released to production |
| `optimization.complete` | Nesting job finishes |
| `member.invited` | New member invited |

#### Configuring a Webhook

1. Enter the **destination URL** (must be HTTPS in production).
2. Select **events** to subscribe.
3. Click **Create webhook**.
4. Note the **signing secret** for HMAC verification.

#### Testing Webhooks

Click **Test** on a webhook row to send a test payload. Check the delivery log for status.

#### Webhook Security

- Payloads are signed with HMAC-SHA256
- SSRF protection blocks internal/private URLs
- Failed deliveries are logged in `webhook_deliveries`

---

## 6. Billing & Subscriptions

**Access:** Settings → Billing  
**Permission:** `billing.manage` (Owner only)

### Viewing Subscription

The billing page shows:

- Current plan (free, starter, professional, enterprise)
- Usage vs limits (projects, members, modules)
- Invoice history

### Upgrading Plan

1. Click the upgrade button for the desired plan.
2. Complete checkout (stub in MVP — no real payment processing).

**API:** `POST /v1/billing/checkout`, `POST /v1/billing/checkout/complete`

### Dunning Process

If payment fails, FMOS follows this escalation (automated):

| Day | Action |
|-----|--------|
| 3 | Alert notification |
| 7 | Account suspended |
| 14 | Subscription canceled |

**API:** `POST /v1/billing/dunning/schedule`, `POST /v1/billing/dunning/process`

---

## 7. GDPR & Compliance

**Access:** Settings → Data export  
**Permission:** `billing.manage` (Owner only)

### Data Export (Right to Portability)

1. Click **Request data export**.
2. Wait for the background job to complete.
3. Download the JSON file containing all organizational data.

**Includes:** Users, projects, spatial nodes, panels, quotes, materials, templates, audit logs.

**API:** `POST /v1/organizations/current/export`

### Organization Erasure (Right to be Forgotten)

1. Cancel active subscription first.
2. Click **Schedule organization erasure**.
3. 30-day grace period before permanent deletion.

**Warning:** This action is irreversible after the grace period.

**API:** `DELETE /v1/organizations/current`

---

## 8. Platform Administration

**Access:** `/platform/admin`  
**Requirement:** `isSuperUser` flag on account

Platform administration is for FMOS operators, not tenant users.

### Unlocking User Accounts

Users are locked after repeated failed login attempts.

1. Obtain the user's UUID.
2. Enter UUID in the unlock form.
3. Click **Unlock**.

**API:** `POST /v1/platform/users/:id/unlock`

### Cross-Tenant Audit Log

View platform-wide audit events across all organizations.

| Column | Purpose |
|--------|---------|
| Timestamp | When the event occurred |
| Actor | User who performed the action |
| Action | Event type |
| Resource | Affected entity |
| Organization | Tenant context |

**API:** `GET /v1/platform/audit-log`

---

## 9. Audit & Monitoring

### Application Health

**Endpoint:** `GET /health` (no auth)

Returns service liveness status. Use for load balancer health checks.

### Tenant-Scoped Events

Project-level events stream via SSE:

- `GET /v1/projects/:id/events` — quote changes, validation results
- `GET /v1/optimization/:runId/events` — optimization progress

### Webhook Delivery Log

Settings → Integrations → delivery history per webhook.

### Security Monitoring

Run security audit: `npm run audit:security`  
Security tests: `apps/api/tests/security.test.ts`

---

## 10. Maintenance & Troubleshooting

### Common Administrative Tasks

| Task | Procedure |
|------|-----------|
| Reset failed optimization | Re-run optimization from Manufacturing page |
| Unlock edit-locked project | Reject quote back to draft (Admin only) |
| Rotate API keys | Revoke old key; create new key |
| Update member role | Remove and re-invite with new role (no direct role change UI in MVP) |
| Backup database | Standard MySQL backup procedures (see Deployment Runbook) |

### Backup & Restore

Refer to `docs/DEPLOYMENT-RUNBOOK.md` for:

- MySQL backup schedule
- MinIO/S3 object storage backup
- Redis persistence configuration

### Rate Limits

| Endpoint Group | Limit |
|----------------|-------|
| General API | 100 requests/minute |
| Auth endpoints | 10 requests/minute |
| Portal OTP send | 3 per hour per token |
| Portal OTP verify | 5 attempts per token |

### Getting Help

- Review [13-Troubleshooting-Guide.md](./13-Troubleshooting-Guide.md)
- Check [12-FAQ.md](./12-FAQ.md)
- Contact platform support for super-user issues
