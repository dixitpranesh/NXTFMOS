# Troubleshooting Guide — FMOS

Common errors, validation messages, causes, and resolution steps.

---

## Authentication Errors

### "Invalid email or password"

| | |
|---|---|
| **Cause** | Incorrect credentials or account does not exist |
| **Resolution** | Verify email and password; use Register if new user |
| **API** | `POST /v1/auth/login` returns 401 |

### "Account locked"

| | |
|---|---|
| **Cause** | Too many failed login attempts |
| **Resolution** | Contact platform super user to unlock via Platform Admin |
| **API** | `POST /v1/platform/users/:id/unlock` |

### Session expired / redirected to login

| | |
|---|---|
| **Cause** | Access token expired and refresh failed |
| **Resolution** | Sign in again; ensure cookies are enabled |
| **Prevention** | Normal session behavior; refresh token rotates automatically |

### Forgot password does nothing

| | |
|---|---|
| **Cause** | Email delivery not implemented (GAP-06) |
| **Resolution** | Contact Admin or platform support for manual reset |
| **Status** | Known limitation |

---

## Access & Permission Errors

### "Access Denied" on page load

| | |
|---|---|
| **Cause** | User lacks required permission for the route |
| **Resolution** | Contact Admin to verify your role; see [07-Role-Based-User-Guides.md](./07-Role-Based-User-Guides.md) |
| **UI** | `ProtectedRoute` shows Access Denied message |

### Cannot see Rules, Inventory, or Templates in sidebar

| | |
|---|---|
| **Cause** | Your role lacks the required permission |
| **Resolution** | Request Admin to update your role |

| Nav Item | Required Permission |
|----------|---------------------|
| Rules | `rules.manage` |
| Inventory | `materials.manage` |
| Templates | `templates.read` |
| Platform Admin | `isSuperUser` |

### Cannot create new project

| | |
|---|---|
| **Cause** | Missing `projects.create` or plan project limit reached |
| **Resolution** | Verify Designer+ role; upgrade plan if at limit |
| **Error** | Capacity limit error from API |

---

## Project & Workspace Errors

### "Project is locked" / cannot save changes

| | |
|---|---|
| **Cause** | Quote approved; `editLocked = true` |
| **Resolution** | Admin rejects quote to draft, or create new project for revisions |
| **Middleware** | `edit-lock-guard.ts` blocks PATCH requests |

### Changes not saving in workspace

| | |
|---|---|
| **Cause** | Network issue, edit lock, or missing update permission |
| **Resolution** | Check network; verify not locked; confirm `projects.update` permission |
| **Note** | Properties auto-save with debounce — wait 1-2 seconds |

### 2D and 3D views out of sync

| | |
|---|---|
| **Cause** | Rendering lag or stale state |
| **Resolution** | Refresh page; re-select node; report if persistent |
| **Test** | AC-F004-01: sync after 100 edits |

### Spatial node creation fails

| | |
|---|---|
| **Cause** | Invalid parent type, edit lock, or missing permission |
| **Resolution** | Check allowed child types via `GET /nodes/child-types/:parentType` |
| **Permission** | `modules.create` for modules; `projects.update` for other nodes |

---

## Validation & Engineering Errors

### Validation fails with red errors

| | |
|---|---|
| **Cause** | Manufacturing rules violated (dimensions, clearances, overlaps) |
| **Resolution** | Review Rules tab details; fix indicated issues; re-validate |
| **Blocking** | Must pass before quote generation |

### "Export blocked on validation failure"

| | |
|---|---|
| **Cause** | Attempting quote/export with failed validation |
| **Resolution** | Fix all blocking errors; run validation again |
| **AC** | AC-F005-01 |

### BOM shows missing material IDs

| | |
|---|---|
| **Cause** | Materials not configured for organization |
| **Resolution** | Admin configures materials via `/admin/materials` or API |
| **AC** | AC-F002-01: 100% panels need material IDs |

### Panel dimensions incorrect

| | |
|---|---|
| **Cause** | Module dimensions or structural rules misconfigured |
| **Resolution** | Verify module dimensions; check rule catalog with Admin |
| **Tolerance** | ±0.5mm expected (AC-F001-01) |

---

## Quote Errors

### Cannot generate quote

| | |
|---|---|
| **Cause** | Validation not passed, BOM not generated, or project locked |
| **Resolution** | Run validation first; ensure panels exist; check edit lock status |

### "Designers cannot skip workflow steps"

| | |
|---|---|
| **Cause** | Designer attempted unauthorized quote transition |
| **Resolution** | Designers can only: draft → pending_review |
| **Code** | `quote.state-machine.ts` REQ-QTE-002 |

### "Invalid quote transition"

| | |
|---|---|
| **Cause** | Attempted transition not allowed from current status |
| **Resolution** | Check current status and allowed transitions |

| From | Allowed To |
|------|------------|
| draft | pending_review |
| pending_review | approved, draft |
| approved | sent_to_factory |
| sent_to_factory | (terminal) |

### Portal link invalid or expired

| | |
|---|---|
| **Cause** | Token expired (7-day TTL) or already used |
| **Resolution** | Designer generates new portal link |
| **Constant** | `PORTAL_TOKEN_TTL_DAYS = 7` |

### OTP verification fails

| | |
|---|---|
| **Cause** | Wrong code, expired OTP (10 min), or too many attempts (5 max) |
| **Resolution** | Request new OTP; check server console in dev |
| **Limits** | 3 sends/hour, 5 verify attempts, 10-min TTL |

---

## Manufacturing Errors

### Cannot access Manufacturing page

| | |
|---|---|
| **Cause** | Missing `optimization.run` or quote not approved |
| **Resolution** | Get quote approved first; verify role permissions |

### Optimization stuck on "pending" or "processing"

| | |
|---|---|
| **Cause** | Background worker not running or Redis unavailable |
| **Resolution** | Check Redis/Bull queue; restart API server; retry optimization |
| **Dev** | Ensure `docker compose` includes Redis |

### Optimization fails

| | |
|---|---|
| **Cause** | Invalid panel data, missing inventory, or algorithm error |
| **Resolution** | Click **Run optimization** again; check panel/inventory data |
| **UI** | Error message shown on Manufacturing page |

### "CNC export blocked without boring points"

| | |
|---|---|
| **Cause** | Panels lack drilling/boring point data |
| **Resolution** | Ensure panels generated with boring metadata |
| **AC** | AC-F007-01 |

### Export download fails

| | |
|---|---|
| **Cause** | Artifact expired, missing permission, or storage issue |
| **Resolution** | Re-run export; verify `manufacturing.export` permission |

---

## Integration Errors

### API key returns 401

| | |
|---|---|
| **Cause** | Invalid, revoked, or expired key |
| **Resolution** | Create new API key; verify `Authorization: Bearer fmos_live_...` header |

### API key returns 403

| | |
|---|---|
| **Cause** | Key lacks required scope for the endpoint |
| **Resolution** | Create key with correct permission scopes |

### Webhook delivery fails

| | |
|---|---|
| **Cause** | Destination URL unreachable, SSRF blocked, or non-2xx response |
| **Resolution** | Use public HTTPS URL; check delivery log in Integrations |
| **Security** | Internal/private URLs blocked (SSRF protection) |

### Webhook signature verification fails

| | |
|---|---|
| **Cause** | Incorrect signing secret or payload tampering |
| **Resolution** | Use signing secret from webhook config; verify HMAC-SHA256 |

---

## Billing & Capacity Errors

### "Capacity limit reached"

| | |
|---|---|
| **Cause** | Organization exceeded plan limit (projects, members, modules, optimizations) |
| **Resolution** | Upgrade plan via Settings → Billing; or delete unused resources |
| **AC** | AC-F009-01 |

### Billing page not accessible

| | |
|---|---|
| **Cause** | Only Owner has `billing.manage` |
| **Resolution** | Contact organization Owner |

---

## GDPR Errors

### Export job fails

| | |
|---|---|
| **Cause** | Background job error or storage issue |
| **Resolution** | Retry export request; contact platform support |

### Cannot schedule erasure

| | |
|---|---|
| **Cause** | Active subscription must be canceled first |
| **Resolution** | Cancel subscription → then schedule erasure |

---

## Cross-Tenant Security

### Accessing another organization's data

| | |
|---|---|
| **Expected** | 403 Forbidden or 404 Not Found |
| **Cause** | Tenant isolation working correctly |
| **AC** | AC-F008-01 |

If you can access another org's data, report immediately to platform support.

---

## Recovery Procedures

### Recover from failed optimization

1. Navigate to Manufacturing page
2. Click **Run optimization** (creates new run)
3. Wait for completion
4. Export artifacts

### Recover from accidental quote approval

1. Admin cannot directly unlock approved quotes in MVP
2. Workaround: reject is not available from `approved` state
3. Contact platform support for data correction if critical

*Note: Approved → draft transition is not in the state machine. Plan design changes before approval.*

### Recover from locked user account

1. Platform super user navigates to `/platform/admin`
2. Enters user UUID
3. Clicks **Unlock**

### Recover from lost API key

1. Revoke the lost key immediately (if accessible)
2. Create new key with same scopes
3. Update external system configuration

---

## Diagnostic Checklist

When reporting issues, gather:

- [ ] Your role and organization
- [ ] URL and screen where error occurred
- [ ] Exact error message (screenshot if possible)
- [ ] Project ID and quote status (if applicable)
- [ ] Browser and approximate time
- [ ] Steps to reproduce

---

## Frequently Encountered Validation Messages

| Message | Meaning | Action |
|---------|---------|--------|
| Invalid quote transition | Wrong status change attempted | Check allowed transitions table above |
| Client portal actions limited | Client tried unauthorized action | Approve or reject only |
| Insufficient role for quote transition | Role cannot perform this transition | Use correct role |
| Project edit locked | Quote approved | Cannot modify design |
| Capacity limit exceeded | Plan limit reached | Upgrade or free resources |
| Validation failed | Rule engine found errors | Fix issues in Rules tab |
| Cross-tenant access denied | Security working correctly | Verify correct org context |

---

## Getting Further Help

1. Check [12-FAQ.md](./12-FAQ.md)
2. Review relevant Happy Path scenario in [04-Happy-Path-Scenarios.md](./04-Happy-Path-Scenarios.md)
3. Contact organization Admin
4. Escalate to platform support for super-user issues
