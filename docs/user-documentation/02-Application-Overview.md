# Application Overview — FMOS

## Product Vision

FMOS unifies design, retail engineering, costing, and shop-floor automation in one operational interface. The platform targets ±0.5 mm tolerance between approved design and factory panel outputs, automated yield optimization via nesting, and compressed sales cycles through binding client quote approval.

## Technology Stack

| Layer | Technology |
|-------|------------|
| Frontend | React 19, TypeScript, Vite, Tailwind CSS |
| Backend | Node.js, Fastify 5, Prisma ORM |
| Database | MySQL 8+ |
| Cache / Queue | Redis 7, BullMQ |
| Storage | MinIO (S3-compatible) |
| Real-time | Server-Sent Events (SSE) |

## Business Domains

| Domain | Description | Primary Screens |
|--------|-------------|-----------------|
| Identity & Access | Login, registration, JWT sessions | Login, Register |
| Tenancy | Multi-tenant organizations, members | Settings → Members, Org |
| Spatial CAD | Wall-first 2D layout, 3D sync | Workspace |
| Engineering | Rules, panels, BOM, materials | Workspace panels, Rules admin |
| Commercial | Quotes, pricing, client portal | Quote panel, Portal |
| Manufacturing | Nesting, cutlist, CNC export | Manufacturing |
| Administration | Templates, inventory, billing | Admin screens, Settings |
| Integrations | API keys, webhooks, SSE events | Settings → Integrations |
| Compliance | GDPR export/erasure | Settings → Data export |

## Spatial Hierarchy

Projects use a unified spatial node tree:

```
Organization
  └── Project
        └── Building
              └── Floor
                    └── Room
                          └── Wall
                                └── Module
                                      └── Panels (generated)
```

## Quote Lifecycle

```
draft → pending_review → approved → sent_to_factory
              ↓ (reject)
            draft
```

- **draft → pending_review:** Designer submits for review
- **pending_review → approved:** Admin/Owner or Client (portal) approves
- **pending_review → draft:** Admin/Owner or Client rejects
- **approved → sent_to_factory:** Admin/Owner releases to production

When a quote reaches `approved` or `sent_to_factory`, the project is **edit-locked**.

## Application Navigation Map

```
/ (redirect to /dashboard)
├── /login, /register, /forgot-password     [Public — Auth]
├── /portal/:token                          [Public — Client portal]
├── /dashboard                              [Home]
├── /projects                               [Project list]
│     └── /projects/new                     [Create project]
├── /workspace/:projectId                   [Design workspace]
│     ├── /workspace/:projectId/manufacturing
│     └── /workspace/:projectId/settings
├── /admin/rules                            [Rule manager]
├── /admin/materials                        [Materials — direct URL only]
├── /admin/inventory                        [Inventory]
├── /templates                              [Template library]
├── /platform/admin                         [Super user only]
└── /settings
      ├── /settings/org
      ├── /settings/members
      ├── /settings/billing
      ├── /settings/integrations
      └── /settings/data-export
```

[Screenshot: Main application sidebar navigation]

## Authentication Model

- **JWT access tokens** (RS256) stored in memory; short-lived
- **Refresh tokens** in HTTP-only cookie
- **API keys** (`fmos_live_*`) for programmatic access with scoped permissions
- **Portal tokens** for client quote review (7-day TTL, OTP verification)

## Real-Time Notifications

FMOS uses **Server-Sent Events (SSE)** for:

- Project validation completion
- Quote status changes
- Optimization progress and completion

Outbound **webhooks** fire on: `quote.approved`, `quote.sent_to_factory`, `optimization.complete`, `member.invited`.

Email/SMS notifications are **not yet wired** (development stub logs to console).

## Subscription Plans

| Plan | Projects | Members | Modules | Optimizations/month |
|------|----------|---------|---------|---------------------|
| Free | 3 | 2 | 50 | 5 |
| Starter | 10 | 5 | 200 | 20 |
| Professional | 50 | 25 | 2,000 | 100 |
| Enterprise | Unlimited | Unlimited | Unlimited | Unlimited |

*Limits are placeholder values pending product sign-off (GAP-02).*

## Multi-Tenancy

Every authenticated request is scoped to the user's organization (`orgId` in JWT). Cross-tenant data access is blocked at the application layer. Platform super users can access cross-tenant audit logs.
