# Phase 2 — Architecture Analysis

## FMOS Implementation Plan

| Field | Value |
|-------|-------|
| **Phase** | 2 — Architecture Analysis |
| **Target Stack** | React + Fastify + MySQL 8+ + Prisma + Redis + BullMQ |

---

## 1. Overall Architecture

### 1.1 Architecture Style

**Modular Monolith with Async Worker Tier**

| Tier | Technology | Responsibility |
|------|------------|----------------|
| Frontend SPA | React 19, TypeScript, Vite | UI, 2D/3D canvas, state management |
| CDN | CloudFront / Cloudflare | Static asset delivery |
| API Layer | Fastify 5, TypeScript | REST endpoints, SSE, auth, RBAC |
| Service Layer | Node.js modules | Business logic, domain services |
| Repository Layer | Prisma ORM | Data access, migrations |
| Cache | Redis 7 | Sessions, rate limits, pub/sub for SSE |
| Job Queue | BullMQ (Redis-backed) | Nesting, snapshots, webhooks, dunning |
| Database | MySQL 8+ | Primary data store, JSON columns |
| Object Storage | S3 / MinIO | CNC files, exports, GDPR archives |
| Workers | Node.js processes | Background job consumers |

### 1.2 Why Each Technology

| Technology | Selection Rationale |
|------------|---------------------|
| **React 19** | Component model for complex workspace UI; ecosystem for Konva/Three.js |
| **Fastify** | Higher throughput than Express; schema validation; plugin architecture |
| **MySQL 8+** | User mandate; JSON columns; `FOR UPDATE SKIP LOCKED` (8.0+) for job claiming |
| **Prisma** | Type-safe ORM; migrations; middleware for tenant scoping; MySQL support |
| **Redis** | Required for BullMQ; session cache; rate limiting; SSE pub/sub |
| **BullMQ** | Robust job queue; retries; delayed jobs; horizontal workers |
| **Konva.js** | Wall-first 2D CAD, snapping, React bindings via react-konva |
| **Three.js + R3F** | 3D visualization, exploded views |
| **TanStack Query** | Server state, caching, polling (optimization status) |
| **Zustand** | Lightweight client state (canvas, UI panels) |
| **Zod** | Shared validation schemas (client + server) |
| **Tailwind CSS** | Utility-first responsive design |
| **MUI** | Data tables, forms, dialogs for admin screens |
| **JWT + HttpOnly Cookie** | SRS SEC-003 compliance |

### 1.3 System Architecture Diagram

```
                         ┌─────────────┐
                         │   Browser   │
                         │  React SPA  │
                         └──────┬──────┘
                                │ HTTPS
                         ┌──────▼──────┐
                         │  CDN/WAF    │
                         └──────┬──────┘
                                │
              ┌─────────────────▼─────────────────┐
              │         Load Balancer / Ingress    │
              └─────────────────┬─────────────────┘
                                │
         ┌──────────────────────┼──────────────────────┐
         │                      │                      │
  ┌──────▼──────┐       ┌───────▼───────┐      ┌──────▼──────┐
  │  API Server │       │  API Server   │      │  API Server │
  │  (Fastify)  │       │  (Fastify)    │      │  (Fastify)  │
  └──────┬──────┘       └───────┬───────┘      └──────┬──────┘
         │                      │                      │
         └──────────────────────┼──────────────────────┘
                                │
         ┌──────────────────────┼──────────────────────┐
         │                      │                      │
  ┌──────▼──────┐       ┌───────▼───────┐      ┌──────▼──────┐
  │   MySQL 8   │       │    Redis      │      │  S3/MinIO   │
  │  (Primary)  │       │ Cache+Queue   │      │   Files     │
  └─────────────┘       └───────┬───────┘      └─────────────┘
                                │
                    ┌───────────┼───────────┐
                    │           │           │
             ┌──────▼───┐ ┌─────▼────┐ ┌───▼────────┐
             │ Worker 1 │ │ Worker 2 │ │ Worker N   │
             │ (BullMQ) │ │ (BullMQ) │ │ (BullMQ)   │
             └──────────┘ └──────────┘ └────────────┘
```

---

## 2. Folder Structure

### 2.1 Monorepo Layout (Recommended: npm workspaces or Turborepo)

```
fmos/
├── apps/
│   ├── web/                          # React frontend
│   ├── api/                          # Fastify backend
│   └── worker/                       # BullMQ job consumers
├── packages/
│   ├── shared-types/                 # TypeScript interfaces
│   ├── shared-validation/            # Zod schemas
│   ├── shared-constants/               # Permissions, enums, defaults
│   └── prisma-client/                # Generated Prisma client (optional split)
├── prisma/
│   ├── schema.prisma
│   ├── migrations/
│   └── seed/
├── infrastructure/
│   ├── docker/
│   │   ├── docker-compose.yml
│   │   ├── docker-compose.prod.yml
│   │   └── Dockerfile.api
│   ├── k8s/                          # Kubernetes manifests (optional)
│   └── terraform/                    # IaC (optional)
├── scripts/
│   ├── seed-rules.ts
│   ├── migrate-legacy.ts
│   └── generate-openapi.ts
├── docs/
│   ├── implementation-plan/
│   ├── api/                          # OpenAPI specs
│   └── adr/                          # Architecture Decision Records
├── tests/
│   ├── e2e/                          # Playwright
│   └── load/                         # k6 scripts
├── .github/
│   └── workflows/
│       ├── ci.yml
│       ├── deploy-staging.yml
│       └── deploy-production.yml
├── package.json
├── turbo.json
└── README.md
```

### 2.2 Frontend Structure (`apps/web/`)

```
apps/web/src/
├── app/
│   ├── App.tsx
│   ├── router.tsx                    # React Router config
│   └── providers.tsx                 # Query, Theme, Auth providers
├── features/                         # Feature-based modules
│   ├── auth/
│   │   ├── components/
│   │   ├── hooks/
│   │   ├── pages/
│   │   └── services/
│   ├── dashboard/
│   ├── projects/
│   ├── workspace/                    # S-006e Main Design Interface
│   │   ├── components/
│   │   │   ├── WorkspaceShell.tsx
│   │   │   ├── Canvas2D/             # Konva
│   │   │   ├── Viewport3D/           # Three.js
│   │   │   ├── SpatialSyncBridge.ts
│   │   │   ├── SidebarPanels/
│   │   │   └── Toolbar/
│   │   ├── hooks/
│   │   ├── stores/                   # Zustand
│   │   └── pages/
│   ├── quotes/
│   ├── manufacturing/
│   ├── admin/
│   │   ├── rules/                    # S-006g
│   │   ├── materials/
│   │   ├── hardware/
│   │   └── inventory/
│   ├── billing/
│   ├── settings/
│   └── portal/                       # S-008 External Portal
├── shared/
│   ├── components/                   # Button, Modal, DataTable, PermissionGate
│   ├── hooks/
│   ├── lib/
│   │   ├── axios-client.ts
│   │   ├── sse-client.ts
│   │   └── utils/
│   ├── types/
│   └── constants/
├── assets/
├── styles/
│   └── globals.css                   # Tailwind imports
└── main.tsx
```

### 2.3 Backend Structure (`apps/api/`)

```
apps/api/src/
├── server.ts                         # Fastify bootstrap
├── config/
│   ├── env.ts                        # Zod-validated env
│   ├── database.ts
│   └── redis.ts
├── plugins/
│   ├── auth.plugin.ts
│   ├── tenant.plugin.ts
│   ├── rbac.plugin.ts
│   ├── rate-limit.plugin.ts
│   └── error-handler.plugin.ts
├── modules/                          # Domain modules
│   ├── identity/
│   │   ├── identity.controller.ts
│   │   ├── identity.service.ts
│   │   ├── identity.repository.ts
│   │   ├── identity.routes.ts
│   │   └── identity.schema.ts
│   ├── tenancy/
│   ├── billing/
│   ├── spatial/
│   ├── rules/
│   ├── panels/
│   ├── bom/
│   ├── quotes/
│   ├── manufacturing/
│   ├── portal/
│   ├── integrations/
│   └── platform/
├── middleware/
│   ├── authenticate.ts
│   ├── authorize.ts
│   ├── tenant-scope.ts
│   ├── edit-lock-guard.ts
│   └── capacity-check.ts
├── jobs/                             # Job producers (enqueue only)
│   ├── nesting.job.ts
│   ├── snapshot.job.ts
│   └── webhook.job.ts
├── lib/
│   ├── prisma.ts
│   ├── redis.ts
│   ├── storage.ts                    # S3 abstraction
│   ├── email.ts
│   ├── sms.ts
│   ├── payment.ts
│   └── logger.ts
└── types/
```

### 2.4 Worker Structure (`apps/worker/`)

```
apps/worker/src/
├── worker.ts                         # BullMQ worker bootstrap
├── processors/
│   ├── nesting.processor.ts
│   ├── snapshot.processor.ts
│   ├── webhook.processor.ts
│   ├── dunning.processor.ts
│   └── gdpr-erasure.processor.ts
├── services/                         # Shared logic with API (via packages)
│   ├── nesting/
│   │   ├── guillotine.algorithm.ts
│   │   └── nesting.service.ts
│   └── cnc/
│       ├── cutlist.generator.ts
│       ├── edgeband.generator.ts
│       └── gcode.generator.ts
└── config/
```

---

## 3. Module Breakdown

### Module M-01: Identity & Access

| Attribute | Detail |
|-----------|--------|
| **Purpose** | Authentication, session management, super-user |
| **Responsibilities** | Register, login, logout, refresh, password policy |
| **Dependencies** | MySQL (users), Redis (refresh token blacklist) |
| **Public APIs** | `POST /auth/*` |
| **Database Tables** | `users`, `refresh_tokens`, `password_reset_tokens` |
| **Frontend** | S-001, S-002, S-003; AuthProvider, LoginForm |
| **Backend** | identity.controller, identity.service, identity.repository |
| **Shared Models** | User, AuthTokens, JwtPayload |
| **Security** | Argon2id, JWT 15min, HttpOnly refresh 7d, rate limit login |
| **Testing** | Unit: password hash; Integration: login flow; Security: brute force |

### Module M-02: Tenancy & Organizations

| Attribute | Detail |
|-----------|--------|
| **Purpose** | Multi-tenant org management, RBAC membership |
| **Responsibilities** | Org CRUD, invites, roles, branding, GDPR erasure |
| **Dependencies** | M-01, M-09 (billing for plan tier) |
| **Public APIs** | `/organizations/*`, `/members/*` |
| **Database Tables** | `organizations`, `organization_members`, `invites`, `roles`, `role_permissions` |
| **Frontend** | S-009, S-010, S-017 |
| **Backend** | tenancy.* |
| **Security** | org_id scoping, BR-001 |
| **Testing** | Cross-tenant isolation tests |

### Module M-03: Subscription Billing

| Attribute | Detail |
|-----------|--------|
| **Purpose** | Plan tiers, payments, dunning, capacity limits |
| **Responsibilities** | Subscribe, pay, enforce limits (BR-008), dunning escalation |
| **Dependencies** | M-02, Payment Gateway |
| **Public APIs** | `/billing/*`, webhook `/webhooks/payment` |
| **Database Tables** | `subscription_plans`, `subscriptions`, `invoices`, `payment_events` |
| **Frontend** | S-011 |
| **Backend** | billing.*, capacity-check middleware |
| **Testing** | Capacity limit boundary tests |

### Module M-04: Spatial CAD Hierarchy

| Attribute | Detail |
|-----------|--------|
| **Purpose** | 2D/3D spatial design tree management |
| **Responsibilities** | CRUD spatial nodes, snapping, floor export, 2D/3D sync |
| **Dependencies** | M-02, M-05 (panel regen on save) |
| **Public APIs** | `/projects/:id/tree`, `/nodes/*`, `/projects/:id/export` |
| **Database Tables** | `projects`, `spatial_nodes` |
| **Frontend** | S-006e (Canvas2D, Viewport3D, SpatialSyncBridge) |
| **Backend** | spatial.* |
| **Security** | edit-lock-guard (BR-011), attachment_ref_v3 validation |
| **Testing** | 100-cycle sync test, geometry validation |

### Module M-05: Parametric Rule Engine

| Attribute | Detail |
|-----------|--------|
| **Purpose** | Authoritative server-side rule evaluation |
| **Responsibilities** | Load rules, validate JSON, evaluate constraints, panel generation |
| **Dependencies** | M-04, M-06, M-07 |
| **Public APIs** | `/projects/:id/validate`, `/admin/rules/*`, `/modules/:id/generate-panels` |
| **Database Tables** | `rule_registries`, `global_rule_catalog`, `hardware_catalog` |
| **Frontend** | S-006g, rule warnings in workspace |
| **Backend** | rules.*, panels.* |
| **Security** | rules.manage permission, schema validation |
| **Testing** | ±0.5mm panel tests, 17 module type coverage |

### Module M-06: Materials Management

| Attribute | Detail |
|-----------|--------|
| **Purpose** | Three-tier material hierarchy and inventory |
| **Responsibilities** | CRUD materials, resolve hierarchy, inventory stock |
| **Dependencies** | M-02 |
| **Public APIs** | `/materials/*`, `/inventory/*` |
| **Database Tables** | `global_materials`, `materials`, `material_inventory` |
| **Frontend** | S-007, S-018 |
| **Backend** | materials.* |
| **Testing** | 100% panel material assignment |

### Module M-07: BOM & Costing

| Attribute | Detail |
|-----------|--------|
| **Purpose** | Authoritative financial BOM (BR-054) |
| **Responsibilities** | Compute line items, margins, GST split, waste % |
| **Dependencies** | M-05, M-06 |
| **Public APIs** | `/projects/:id/bom`, `/quotes/:id/line-items` |
| **Database Tables** | `quote_line_items`, `bom_audit_logs` |
| **Frontend** | BOM sidebar in S-006e, S-015 |
| **Backend** | bom.* |
| **Testing** | Formula accuracy, discrepancy logging |

### Module M-08: Quotation Lifecycle

| Attribute | Detail |
|-----------|--------|
| **Purpose** | Quote state machine, snapshots, edit lock |
| **Responsibilities** | State transitions, immutable snapshot, version history |
| **Dependencies** | M-07, M-04, M-13 |
| **Public APIs** | `/quotes/*`, `/projects/:id/quotes` |
| **Database Tables** | `quotes`, `structural_snapshots`, `quote_revision_logs` |
| **Frontend** | S-015, quote panel in workspace |
| **Backend** | quotes.* |
| **Security** | State machine guard, idempotency key |
| **Testing** | All transition paths, post-approval edit block |

### Module M-09: Nesting Optimization

| Attribute | Detail |
|-----------|--------|
| **Purpose** | Async sheet nesting (Guillotine MVP) |
| **Responsibilities** | Enqueue jobs, guillotine algorithm, waste calculation |
| **Dependencies** | M-08 (approved quote), BullMQ, M-05 (panels) |
| **Public APIs** | `/projects/:id/optimize`, `/optimization/:id/status` |
| **Database Tables** | `optimization_runs`, `sheet_layout_items`, `background_jobs` |
| **Frontend** | S-014, manufacturing panel |
| **Backend** | manufacturing.* (producer), worker (consumer) |
| **Testing** | Async completion, grain/kerf constraints, BR-036 |

### Module M-10: CNC & Shop Automation

| Attribute | Detail |
|-----------|--------|
| **Purpose** | Cutlists, edge-band cards, G-code export |
| **Responsibilities** | Validate boring points, generate files, store in S3 |
| **Dependencies** | M-09, Object Storage |
| **Public APIs** | `/optimization/:id/export` |
| **Database Tables** | `cutlist_items`, `cnc_metadata`, `export_artifacts` |
| **Frontend** | Export panel in S-014 |
| **Backend** | cnc.* (in worker) |
| **Testing** | Export blocked without boring points |

### Module M-11: External Client Portal

| Attribute | Detail |
|-----------|--------|
| **Purpose** | Token + OTP quote approval |
| **Responsibilities** | Token validation, OTP send/verify, approve/reject |
| **Dependencies** | M-08, Email/SMS |
| **Public APIs** | `/portal/:token/*` |
| **Database Tables** | `portal_tokens`, `portal_otp_attempts` |
| **Frontend** | S-008 (separate layout, no auth cookies) |
| **Security** | Rate limit OTP, token expiry, no session cookies |
| **Testing** | OTP brute force prevention |

### Module M-12: Integrations Platform

| Attribute | Detail |
|-----------|--------|
| **Purpose** | API keys, webhooks, SSE |
| **Responsibilities** | Key provisioning, webhook dispatch, event streaming |
| **Dependencies** | M-02, Redis (SSE pub/sub) |
| **Public APIs** | `/api-keys/*`, `/webhooks/*`, `/projects/:id/events` (SSE) |
| **Database Tables** | `api_keys`, `webhook_configs`, `webhook_deliveries` |
| **Frontend** | S-012 |
| **Testing** | Webhook signature verification |

### Module M-13: Templates

| Attribute | Detail |
|-----------|--------|
| **Purpose** | Reusable module/layout templates |
| **Dependencies** | M-04 |
| **Database Tables** | `templates`, `template_items` |
| **Frontend** | S-013 |
| **Priority** | P2 |

### Module M-14: Platform Administration

| Attribute | Detail |
|-----------|--------|
| **Purpose** | Super-user operations |
| **Database Tables** | `audit_ledger`, `sso_metadata_mappings`, `user_lockouts` |
| **Frontend** | S-016 |
| **Security** | is_super_user only |

---

## 4. Cross-Cutting Concerns

### 4.1 Authentication Flow

```
Login → Validate → Issue JWT (15min) + Set refresh cookie (HttpOnly, Secure, SameSite=Strict)
Request → JWT verify → Extract userId, orgId, permissions[], isSuperUser
Refresh → Validate cookie → Rotate → New JWT
```

### 4.2 Tenant Isolation (MySQL — No RLS)

```typescript
// Prisma middleware — applied globally
prisma.$use(async (params, next) => {
  if (TENANT_SCOPED_MODELS.includes(params.model)) {
    if (params.action === 'findMany' || params.action === 'findFirst') {
      params.args.where = { ...params.args.where, orgId: currentOrgId };
    }
  }
  return next(params);
});
```

Additional enforcement: repository base class, Fastify tenant plugin, integration tests.

### 4.3 Logging & Monitoring

- **Logging:** Pino (Fastify native), JSON structured, correlation_id
- **Monitoring:** Prometheus metrics + Grafana
- **Tracing:** OpenTelemetry (optional P2)
- **Error tracking:** Sentry

### 4.4 Deployment

- Docker containers for api, worker, web (static)
- docker-compose for dev; Kubernetes or ECS for production
- Blue-green deployment for API
- Prisma migrate deploy in CI/CD pipeline

---

*End of Phase 2 — Architecture Analysis*
