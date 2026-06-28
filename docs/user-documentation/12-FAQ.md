# Frequently Asked Questions (FAQ) — FMOS

---

## General

### What is FMOS?

FMOS (Furniture Manufacturing Operating System) is a cloud platform that connects interior design, quoting, and factory manufacturing in one workflow. You design furniture layouts, generate quotes, get client approval, and export CNC-ready files—all without manual handoffs.

### Who is FMOS for?

- Interior design studios and enterprises
- Modular furniture manufacturers
- Factory operators who need optimized cutlists and G-code

### Do I need to install software?

No. FMOS runs in your web browser. Factory CNC machines use the exported files (CSV, JSON, NC) separately.

### What browsers are supported?

Modern browsers: Chrome, Firefox, Safari, Edge. The interface is responsive down to 320px width.

---

## Accounts & Access

### How do I create an account?

Go to the registration page, enter your organization name, email, and password. You become the Owner of a new organization.

### I forgot my password. What do I do?

The forgot-password page exists at `/forgot-password`, but email delivery is not yet implemented (GAP-06). Contact your organization Owner or platform support to reset your account.

### Can I belong to multiple organizations?

Not in the current MVP. Each user account belongs to one organization.

### What are the different roles?

| Role | Summary |
|------|---------|
| Owner | Full control including billing |
| Admin | Team and project administration |
| Designer | Design, quote, and manufacturing |
| Viewer | Read-only access |

See [07-Role-Based-User-Guides.md](./07-Role-Based-User-Guides.md) for details.

### Can I change my role?

Only an Admin or Owner can change roles by removing and re-inviting you with a new role. There is no direct role-change UI in MVP.

---

## Projects & Design

### How do I start a new project?

Projects → New project → enter name → Create. You'll land in the Design Workspace.

### What is the spatial hierarchy?

```
Building → Floor → Room → Wall → Module → Panels
```

You draw walls and place modules; the system generates panels automatically.

### Can I edit a project after the quote is approved?

No. Once a quote is approved, the project is **edit-locked**. To make changes, an Admin must reject the quote back to draft status.

### How do I export a floor plan?

Go to Project Settings → Export section → choose DXF, SVG, or PNG format.

### Why don't I see the Materials page in the sidebar?

The Materials admin page (`/admin/materials`) exists but is not linked in the navigation. Use the direct URL or manage materials via the Inventory page.

---

## Quotes & Pricing

### What are the quote statuses?

| Status | Meaning |
|--------|---------|
| draft | Created, not yet submitted |
| pending review | Awaiting approval |
| approved | Locked; ready for manufacturing |
| sent to factory | Released to production |

### Who can approve a quote?

- **Admin or Owner** — directly in the Quote panel
- **Client** — via the portal link with OTP verification

### Can a Designer approve their own quote?

No. Designers can only submit quotes for review (`draft → pending_review`). Approval requires Admin, Owner, or Client action.

### How does the client portal work?

1. Designer generates a portal link (valid 7 days)
2. Client opens the link (no login needed)
3. Client requests an OTP verification code
4. Client enters the code and approves or rejects

### Why didn't the client receive the OTP email?

Email/SMS delivery is not yet integrated (GAP-06). In development, OTP codes are logged to the API server console. Production deployment requires configuring an email provider.

---

## Manufacturing

### When can I run manufacturing optimization?

After the quote is **approved**. The Manufacturing page requires an approved quote.

### What files does manufacturing export produce?

| File | Format | Purpose |
|------|--------|---------|
| Cutlist | CSV | Panel cut dimensions and sequence |
| Edgeband | JSON | Edge banding schedule |
| G-code | NC | CNC machine program |

### Why is export blocked?

Common reasons:
- Optimization not yet completed
- Panels missing boring points (drilling data)
- Missing `manufacturing.export` permission

### How long does optimization take?

Typically seconds to minutes depending on panel count. Status updates appear in real time on the Manufacturing page.

---

## Administration

### How do I invite team members?

Settings → Members → Invite member → enter email and role → Send invite.

### How do I set up API integrations?

Settings → Integrations → create API key with scopes → configure webhooks for events.

### Who can access billing?

Only the **Owner** role has `billing.manage` permission.

### How do I export organization data (GDPR)?

Settings → Data export → Request data export → download JSON when complete. Owner only.

---

## Billing & Plans

### What subscription plans are available?

Free, Starter, Professional, and Enterprise. See [02-Application-Overview.md](./02-Application-Overview.md) for limits.

### What happens when I reach a plan limit?

The API returns a clear capacity error. Upgrade your plan via Settings → Billing.

### Is payment processing live?

No. Checkout is a stub in MVP. Real payment provider integration (Razorpay) is deferred (GAP-07).

---

## Technical

### Does FMOS work offline?

No. FMOS requires an internet connection to the API server.

### How is my data secured?

- JWT authentication with RS256 signing
- Multi-tenant isolation (org-scoped data)
- HTTPS in production
- API rate limiting
- Webhook SSRF protection

### Can I use FMOS APIs programmatically?

Yes. Create API keys in Settings → Integrations with scoped permissions. Use `Authorization: Bearer fmos_live_...`.

### What real-time notifications are available?

Server-Sent Events (SSE) for project and optimization updates. Outbound webhooks for lifecycle events. Email notifications are not yet live.

---

## Getting Help

### Where can I find more documentation?

See the [Master Index](./00-INDEX.md) for the full documentation library.

### How do I report a bug?

Contact your organization Admin or platform support. Super users can check the platform audit log.

### Is there a mobile app?

No dedicated mobile app. The web interface is responsive for tablet use.
