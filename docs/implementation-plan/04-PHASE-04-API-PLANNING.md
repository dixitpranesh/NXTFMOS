# Phase 4 — API Planning

## FMOS Implementation Plan | REST API Inventory

**Base URL:** `https://api.fmos.io/v1`  
**Format:** JSON | **Errors:** RFC 7807 Problem Details  
**Auth:** `Authorization: Bearer {access_token}` | **Tenant:** Derived from JWT (never client-supplied org_id)

---

## 1. API Conventions

| Convention | Standard |
|------------|----------|
| Pagination | Cursor-based: `?cursor={id}&limit=50` (max 100) |
| Sorting | `?sort=created_at&order=desc` |
| Filtering | `?status=approved&node_type=module` |
| Idempotency | `Idempotency-Key` header on POST transitions |
| Rate Limit | 100 req/min authenticated; 10 req/min auth endpoints |
| Versioning | URL prefix `/v1` |
| Correlation | `X-Correlation-Id` response header |

---

## 2. Authentication & Identity APIs

### POST /auth/register

| Field | Value |
|-------|-------|
| **Purpose** | Create user and organization |
| **Auth** | Public |
| **Authorization** | None |
| **Request** | `{ email, password, orgName }` |
| **Validation** | email valid; password ≥8 alphanumeric (Zod) |
| **Response** | 201 `{ user, organization, accessToken }` + Set-Cookie refresh |
| **Errors** | 409 email exists; 400 validation |
| **Business Rules** | Creates Owner membership |
| **Dependencies** | identity.service, tenancy.service |

### POST /auth/login

| Field | Value |
|-------|-------|
| **Purpose** | Authenticate user |
| **Auth** | Public |
| **Rate Limit** | 10/min per IP |
| **Request** | `{ email, password }` |
| **Response** | 200 `{ accessToken, user, organizations[] }` + refresh cookie |
| **Errors** | 401 invalid credentials; 429 rate limit |

### POST /auth/refresh

| Field | Value |
|-------|-------|
| **Purpose** | Rotate access token |
| **Auth** | HttpOnly refresh cookie |
| **Response** | 200 `{ accessToken }` + rotated cookie |

### POST /auth/logout

| Field | Value |
|-------|-------|
| **Purpose** | Invalidate session |
| **Auth** | Bearer + cookie |
| **Response** | 204 |

### POST /auth/forgot-password

| Field | Value |
|-------|-------|
| **Purpose** | Send reset email |
| **Auth** | Public |
| **Rate Limit** | 5/hour per email |

---

## 3. Organization & Member APIs

### GET /organizations/current

| Field | Value |
|-------|-------|
| **Permission** | Authenticated member |
| **Response** | `{ id, name, slug, branding, planTier, memberCount }` |

### PATCH /organizations/current

| Field | Value |
|-------|-------|
| **Permission** | org.manage |
| **Request** | `{ name?, branding? }` |
| **Validation** | branding JSON schema |

### POST /organizations/current/members/invite

| Field | Value |
|-------|-------|
| **Permission** | org.invite |
| **Request** | `{ email, roleId }` |
| **Business Rules** | BR-008 member count limit |
| **Response** | 201 `{ inviteId, expiresAt }` |

### DELETE /organizations/current/members/:userId

| Field | Value |
|-------|-------|
| **Permission** | org.remove_members |
| **Business Rules** | Cannot remove last Owner |

### GET /organizations/current/members

| Field | Value |
|-------|-------|
| **Permission** | org.manage |
| **Pagination** | Cursor-based |

---

## 4. Project APIs

### GET /projects

| Field | Value |
|-------|-------|
| **Permission** | projects.read |
| **Filters** | `?quoteStatus=draft&search=name` |
| **Pagination** | Cursor |
| **Response** | `{ items[], nextCursor }` |

### POST /projects

| Field | Value |
|-------|-------|
| **Permission** | projects.create |
| **Request** | `{ name }` |
| **Business Rules** | BR-008 project count limit |
| **Response** | 201 `{ project }` |

### GET /projects/:id

| Field | Value |
|-------|-------|
| **Permission** | projects.read |
| **Response** | `{ project, quoteStatus, editLocked }` |

### PATCH /projects/:id

| Field | Value |
|-------|-------|
| **Permission** | projects.update |
| **Middleware** | edit-lock-guard (BR-011) |
| **Request** | `{ name? }` |
| **Errors** | 423 Locked if editLocked |

### DELETE /projects/:id

| Field | Value |
|-------|-------|
| **Permission** | projects.delete |
| **Response** | 204 soft delete |

---

## 5. Spatial APIs

### GET /projects/:id/tree

| Field | Value |
|-------|-------|
| **Permission** | projects.read |
| **Purpose** | Full nested spatial hierarchy |
| **Response** | `{ nodes: SpatialNodeTree[] }` |
| **Performance** | Cache 30s Redis; invalidate on mutation |

### POST /projects/:id/nodes

| Field | Value |
|-------|-------|
| **Permission** | modules.create (for modules) / projects.update |
| **Request** | `{ parentId, nodeType, geometry, attachmentRefV3?, metadata? }` |
| **Validation** | attachmentRefV3 required if nodeType=module |
| **Business Rules** | BR-011 edit lock; BR-008 module count |
| **Side Effects** | Panel regen if module; audit log |
| **Response** | 201 `{ node, panels? }` |

### PATCH /nodes/:id

| Field | Value |
|-------|-------|
| **Permission** | modules.update |
| **Middleware** | edit-lock-guard, optimistic lock (version) |
| **Request** | `{ geometry?, metadata?, version }` |
| **Side Effects** | Server panel regeneration (authoritative) |
| **Errors** | 409 version conflict |

### DELETE /nodes/:id

| Field | Value |
|-------|-------|
| **Permission** | modules.delete |
| **Response** | 204 cascade delete children + panels |

### GET /projects/:id/export

| Field | Value |
|-------|-------|
| **Permission** | projects.read |
| **Query** | `?format=dxf|svg|png` |
| **Response** | 200 file stream or signed URL |

---

## 6. Rule & Validation APIs

### GET /admin/rules

| Field | Value |
|-------|-------|
| **Permission** | rules.manage |
| **Pagination** | Cursor |
| **Filters** | `?furnitureType=base_cabinet` |

### POST /admin/rules

| Field | Value |
|-------|-------|
| **Permission** | rules.manage |
| **Request** | `{ furnitureType, manufacturingRuleJson, schemaVersion }` |
| **Validation** | JSON schema (AJV/Zod) — REQ-RUL-003 |
| **Response** | 201 |

### PUT /admin/rules/:id

| Field | Value |
|-------|-------|
| **Permission** | rules.manage |
| **Validation** | Schema + version bump |

### POST /projects/:id/validate

| Field | Value |
|-------|-------|
| **Permission** | manufacturing.run |
| **Purpose** | Authoritative server rule evaluation |
| **Response** | `{ passed, warnings[], errors[], panelCount }` |
| **Performance** | Target ≤3s for 500 modules |

### POST /modules/:id/generate-panels

| Field | Value |
|-------|-------|
| **Permission** | manufacturing.run |
| **Purpose** | Explicit panel regeneration |
| **Response** | `{ panels[] }` |
| **Business Rules** | ±0.5mm accuracy |

---

## 7. Materials APIs

### GET /materials

| Field | Value |
|-------|-------|
| **Permission** | projects.read |
| **Response** | Resolved tenant + global merged list |

### POST /materials

| Field | Value |
|-------|-------|
| **Permission** | materials.manage |
| **Request** | `{ name, globalMaterialId?, overrideRate? }` |

### GET /inventory

| Field | Value |
|-------|-------|
| **Permission** | materials.manage |
| **Note** | Depends on Q-001 material_inventory table |

### PUT /inventory/:materialId

| Field | Value |
|-------|-------|
| **Permission** | materials.manage |
| **Request** | `{ quantity, reorderLevel?, sheetLength?, sheetWidth? }` |

---

## 8. BOM & Quote APIs

### GET /projects/:id/bom

| Field | Value |
|-------|-------|
| **Permission** | projects.read |
| **Purpose** | Authoritative server BOM (BR-054) |
| **Response** | `{ lineItems[], taxableValue, cgst, sgst, wastePct? }` |

### POST /projects/:id/quotes

| Field | Value |
|-------|-------|
| **Permission** | projects.update |
| **Purpose** | Generate quote from current BOM |
| **Precondition** | Validation passed |
| **Response** | 201 `{ quote, lineItems[] }` |

### POST /quotes/:id/transition

| Field | Value |
|-------|-------|
| **Permission** | projects.update (role-dependent transitions) |
| **Request** | `{ targetStatus }` |
| **Headers** | Idempotency-Key |
| **Business Rules** | State machine; BR-011 on approved |
| **Side Effects** | Snapshot job on approved; webhook; SSE |
| **Errors** | 422 invalid transition; 403 non-admin skip attempt |

### GET /quotes/:id/history

| Field | Value |
|-------|-------|
| **Permission** | projects.read |
| **Response** | `{ revisions[] }` |

---

## 9. Manufacturing APIs

### POST /projects/:id/optimize

| Field | Value |
|-------|-------|
| **Permission** | optimization.run |
| **Request** | `{ algorithm?: 'guillotine', kerfMm?: 3, sheetLength?: 2440, sheetWidth?: 1220 }` |
| **Precondition** | Quote approved; not edit locked |
| **Business Rules** | BR-008 optimization limit; BR-036 |
| **Response** | 202 `{ optimizationRunId, status: 'pending' }` |
| **Side Effects** | BullMQ job enqueued |

### GET /optimization/:runId/status

| Field | Value |
|-------|-------|
| **Permission** | optimization.run |
| **Response** | `{ status, wastePct?, errorMessage?, startedAt?, completedAt? }` |
| **Polling** | Client polls every 2s or uses SSE |

### GET /optimization/:runId/layout

| Field | Value |
|-------|-------|
| **Permission** | optimization.run |
| **Response** | `{ sheets: [{ index, items[] }] }` |

### GET /optimization/:runId/export

| Field | Value |
|-------|-------|
| **Permission** | manufacturing.export |
| **Query** | `?type=cutlist|edgeband|gcode|all` |
| **Validation** | cnc_boring_validation |
| **Response** | `{ downloads: [{ type, url, expiresAt }] }` |
| **Errors** | 422 missing boring points |

---

## 10. External Portal APIs

### GET /portal/:token

| Field | Value |
|-------|-------|
| **Auth** | URL token (hashed lookup) |
| **No cookies** | Yes |
| **Response** | `{ quoteSummary, projectName, status }` |
| **Errors** | 404 invalid; 410 expired |

### POST /portal/:token/otp

| Field | Value |
|-------|-------|
| **Auth** | Token |
| **Rate Limit** | 3/hour per token |
| **Side Effects** | SMS/email OTP |

### POST /portal/:token/approve

| Field | Value |
|-------|-------|
| **Auth** | Token + `{ otp }` |
| **Rate Limit** | 5 attempts/15min |
| **Side Effects** | Quote transition to approved |

### POST /portal/:token/reject

| Field | Value |
|-------|-------|
| **Auth** | Token + OTP |
| **Request** | `{ otp, reason? }` |

---

## 11. Billing APIs

### GET /billing/subscription

| Field | Value |
|-------|-------|
| **Permission** | billing.manage |
| **Response** | `{ plan, status, limits, usage }` |

### POST /billing/checkout

| Field | Value |
|-------|-------|
| **Permission** | billing.manage |
| **Request** | `{ planId }` |
| **Response** | `{ checkoutUrl }` |

### POST /webhooks/payment

| Field | Value |
|-------|-------|
| **Auth** | Payment provider signature |
| **Purpose** | Handle payment events |

---

## 12. Integration APIs

### POST /api-keys

| Field | Value |
|-------|-------|
| **Permission** | org.manage |
| **Request** | `{ name, scopes[] }` |
| **Response** | 201 `{ keyId, secret }` (secret shown once) |

### GET /api-keys

| Field | Value |
|-------|-------|
| **Permission** | org.manage |

### DELETE /api-keys/:id

| Field | Value |
|-------|-------|
| **Permission** | org.manage |

### POST /webhooks

| Field | Value |
|-------|-------|
| **Permission** | org.manage |
| **Request** | `{ url, events[], secret }` |

### GET /projects/:id/events (SSE)

| Field | Value |
|-------|-------|
| **Permission** | projects.read |
| **Protocol** | Server-Sent Events |
| **Events** | `quote_status_changed`, `optimization_complete`, `validation_complete` |

---

## 13. Platform Admin APIs

### GET /platform/audit-log

| Field | Value |
|-------|-------|
| **Auth** | is_super_user |
| **Pagination** | Cursor |
| **Filters** | orgId, action, dateRange |

### POST /platform/users/:id/unlock

| Field | Value |
|-------|-------|
| **Auth** | is_super_user |

---

## 14. GDPR APIs

### POST /organizations/current/export

| Field | Value |
|-------|-------|
| **Permission** | billing.manage |
| **Response** | 202 `{ jobId }` |
| **Side Effects** | Background export job → S3 URL |

### DELETE /organizations/current

| Field | Value |
|-------|-------|
| **Permission** | billing.manage (Owner) |
| **Business Rules** | 30-day grace; audit ledger retained |
| **Side Effects** | gdpr_erasure job |

---

## 15. Error Response Schema

```json
{
  "type": "https://api.fmos.io/errors/validation",
  "title": "Validation Error",
  "status": 400,
  "detail": "attachmentRefV3 is required for module nodes",
  "instance": "/v1/projects/abc/nodes",
  "correlationId": "uuid",
  "errors": [
    { "field": "attachmentRefV3", "message": "Required" }
  ]
}
```

| Status | Usage |
|--------|-------|
| 400 | Validation error |
| 401 | Unauthenticated |
| 403 | Forbidden (RBAC) |
| 404 | Not found |
| 409 | Version conflict |
| 422 | Business rule violation |
| 423 | Edit locked (BR-011) |
| 429 | Rate limited |
| 500 | Internal error |

---

## 16. API Key Authentication (External Integrations)

```
Authorization: Bearer fmos_live_{keyId}_{secret}
X-Org-Id: {orgId}  — validated against key scope
```

Scoped permissions mirror RBAC codes.

---

*End of Phase 4 — API Planning*
