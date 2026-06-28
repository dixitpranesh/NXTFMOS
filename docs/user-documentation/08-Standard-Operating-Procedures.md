# Standard Operating Procedures (SOPs) — FMOS

Formal procedures for core business processes.

---

## SOP-001: New Organization Onboarding

| Field | Value |
|-------|-------|
| **Objective** | Establish a new FMOS organization with Owner account |
| **Scope** | First-time registration through initial project creation |
| **Responsible Roles** | New user (becomes Owner) |

### Preconditions

- FMOS web application accessible
- Valid email address not already registered

### Procedure

1. Navigate to the registration page.
2. Enter organization name, email, and password.
3. Submit registration form.
4. Verify landing on Dashboard with correct org name.
5. Navigate to Projects and create first project.
6. Open workspace and verify 2D canvas loads.

### Validation Steps

- [ ] Dashboard shows organization name
- [ ] User has Owner role (can access Billing settings)
- [ ] First project created successfully
- [ ] Workspace loads without errors

### Expected Results

- Organization on free tier with default plan limits
- Owner has all 19 permissions
- At least one project exists

### Exception Handling

| Exception | Action |
|-----------|--------|
| Email already registered | Use login instead; contact support if account inaccessible |
| Registration fails | Check network; retry; verify password meets requirements |
| Plan limit reached later | Upgrade subscription via Billing settings |

### Escalation

Contact platform support if registration consistently fails.

### Best Practices

- Use a company email address for the Owner account
- Choose a descriptive organization name
- Create a test project before inviting team members

---

## SOP-002: Team Member Onboarding

| Field | Value |
|-------|-------|
| **Objective** | Add a new team member with appropriate role |
| **Scope** | Invite through first login |
| **Responsible Roles** | Owner or Admin |

### Preconditions

- Inviter has `org.invite` permission
- Organization within member plan limit
- New member's email address known

### Procedure

1. Navigate to Settings → Members.
2. Click **Invite member**.
3. Enter member email and select role:
   - **Admin** for project managers
   - **Designer** for interior designers
   - **Viewer** for read-only stakeholders
4. Click **Send invite**.
5. Share invite token/link with new member (until email integration is live).
6. New member accepts invite via API or future invite UI.
7. Verify member appears in members table.

### Validation Steps

- [ ] Member appears in members list with correct role
- [ ] Member can log in and access appropriate screens
- [ ] Member cannot access screens beyond their role permissions

### Expected Results

- New `organization_members` record created
- Member has correct permission set per role

### Exception Handling

| Exception | Action |
|-----------|--------|
| Member limit reached | Upgrade plan or remove inactive member |
| Invite email not received | Share invite token manually (GAP-06) |
| Wrong role assigned | Remove member and re-invite with correct role |

### Escalation

Owner handles role corrections; platform support for invite token issues.

---

## SOP-003: Project Design to Quote Submission

| Field | Value |
|-------|-------|
| **Objective** | Complete spatial design and submit quote for approval |
| **Scope** | Project creation through quote submission |
| **Responsible Roles** | Designer |

### Preconditions

- Designer has `projects.create` and `projects.update` permissions
- Materials configured in organization (Admin task)

### Procedure

1. Create new project with descriptive name.
2. In workspace, draw walls using Wall tool.
3. Place modules on walls using Module tool.
4. Set module dimensions in Properties panel.
5. Generate panels for each module.
6. Open Rules tab; run validation.
7. Resolve any blocking errors (red indicators).
8. Open BOM tab; verify line items and materials.
9. Open Quote tab; click **Generate quote from BOM**.
10. Review quote line items and total.
11. Click **Submit for review**.

### Validation Steps

- [ ] Spatial hierarchy complete (walls + modules)
- [ ] Validation passes (no red errors)
- [ ] BOM shows 100% material assignments
- [ ] Quote status = `pending_review`

### Expected Results

- Quote awaiting Admin/Owner approval
- Revision log entry for submission

### Exception Handling

| Exception | Action |
|-----------|--------|
| Validation fails | Fix issues in Rules tab; re-validate |
| BOM empty | Ensure panels generated for all modules |
| Cannot submit quote | Verify quote is in `draft` status |

### Escalation

Designer escalates to Admin for rule configuration issues.

### Best Practices

- Name projects with client and room identifiers
- Validate before generating quote to avoid rework
- Document design decisions in project name or external notes

---

## SOP-004: Quote Approval and Client Sign-Off

| Field | Value |
|-------|-------|
| **Objective** | Obtain binding quote approval before manufacturing |
| **Scope** | Internal approval and/or client portal approval |
| **Responsible Roles** | Admin/Owner (internal); Client (portal) |

### Preconditions

- Quote in `pending_review` status
- Quote line items reviewed for accuracy

### Procedure — Internal Approval

1. Admin/Owner opens project workspace.
2. Review Quote tab: line items, total, design in 2D/3D.
3. Click **Approve**.
4. Verify project shows **Locked** badge.
5. Optionally click **Send to factory**.

### Procedure — Client Portal Approval

1. Designer generates portal link with client email.
2. Share link with client.
3. Client opens link, requests OTP, enters code.
4. Client clicks **Approve quote**.
5. Designer verifies quote status = `approved`.

### Validation Steps

- [ ] Quote status = `approved`
- [ ] Project edit-locked
- [ ] Structural snapshot created
- [ ] Webhook `quote.approved` delivered (if configured)

### Expected Results

- Design locked; manufacturing can proceed
- Audit trail in quote revision history

### Exception Handling

| Exception | Action |
|-----------|--------|
| Client rejects | Quote returns to `draft`; designer revises |
| Portal link expired | Generate new portal link (7-day TTL) |
| OTP not received | Check server logs in dev; contact support in prod |

### Escalation

Pricing disputes: Admin reviews BOM and billing matrix with Designer.

---

## SOP-005: Manufacturing Release

| Field | Value |
|-------|-------|
| **Objective** | Generate optimized nesting layout and CNC export files |
| **Scope** | Post-approval optimization through file download |
| **Responsible Roles** | Designer, Factory operator |

### Preconditions

- Quote status = `approved` or `sent_to_factory`
- Designer has `optimization.run` and `manufacturing.export`
- Inventory levels configured (recommended)

### Procedure

1. Navigate to Manufacturing page from workspace header.
2. Click **Run optimization**.
3. Monitor status until **completed**.
4. Review sheet layout visualization.
5. Click **Export all**.
6. Download cutlist (CSV), edgeband (JSON), and G-code (NC).
7. Transfer files to CNC machine / factory floor.

### Validation Steps

- [ ] Optimization status = completed
- [ ] Sheet layout shows all panels placed
- [ ] All three artifact types downloaded
- [ ] G-code file opens in CNC software

### Expected Results

- Factory-ready manufacturing files
- Webhook `optimization.complete` fired (if configured)

### Exception Handling

| Exception | Action |
|-----------|--------|
| Optimization fails | Click **Run optimization** again |
| Export blocked (no boring) | Ensure panels have boring points configured |
| Monthly optimization limit | Upgrade plan or wait for next month |

### Escalation

Persistent optimization failures: Admin checks inventory and material configuration.

### Best Practices

- Run optimization only after final approval
- Archive export files with project name and date
- Verify G-code on test machine before full production run

---

## SOP-006: GDPR Data Export Request

| Field | Value |
|-------|-------|
| **Objective** | Fulfill data portability request per GDPR |
| **Scope** | Export job creation through file download |
| **Responsible Roles** | Owner |

### Preconditions

- Owner has `billing.manage` permission
- Valid data subject request received

### Procedure

1. Navigate to Settings → Data export.
2. Click **Request data export**.
3. Wait for job status to show completed.
4. Download JSON export file.
5. Securely deliver file to data subject.
6. Document completion in internal records.

### Validation Steps

- [ ] Export job completed without errors
- [ ] JSON file contains expected organizational data
- [ ] File delivered securely to requestor

### Expected Results

- Complete data portability package in JSON format

### Exception Handling

| Exception | Action |
|-----------|--------|
| Export job fails | Retry; contact platform support |
| Incomplete data | Verify all modules exported; escalate to engineering |

---

## SOP-007: API Integration Setup

| Field | Value |
|-------|-------|
| **Objective** | Connect external system to FMOS via API key and webhooks |
| **Scope** | Key creation through webhook verification |
| **Responsible Roles** | Admin or Owner |

### Preconditions

- External system endpoint ready
- `org.manage` permission

### Procedure

1. Navigate to Settings → Integrations.
2. Create API key with minimum required scopes.
3. Store key securely in external system.
4. Create webhook with destination URL and desired events.
5. Click **Test** to verify delivery.
6. Configure HMAC signature verification on receiving end.
7. Monitor delivery log for failures.

### Validation Steps

- [ ] API key authenticates successfully
- [ ] Test webhook delivers with 2xx response
- [ ] HMAC signature verifies correctly

### Expected Results

- Bidirectional integration operational

### Exception Handling

| Exception | Action |
|-----------|--------|
| Webhook SSRF blocked | Use public HTTPS URL |
| Delivery failures | Check endpoint availability; review delivery log |
| Key compromised | Revoke immediately; create new key |

---

## SOP Index

| SOP | Process | Primary Role |
|-----|---------|--------------|
| SOP-001 | Organization onboarding | Owner |
| SOP-002 | Team member onboarding | Admin |
| SOP-003 | Design to quote submission | Designer |
| SOP-004 | Quote approval | Admin / Client |
| SOP-005 | Manufacturing release | Designer |
| SOP-006 | GDPR data export | Owner |
| SOP-007 | API integration setup | Admin |
