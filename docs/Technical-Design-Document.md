# Technical Design Document (TDD)

## Next Gen Furniture Manufacturing Operating System (FMOS)

| Field | Value |
|-------|-------|
| **Document Version** | 1.0 |
| **Date** | June 28, 2026 |
| **Source Documents** | PRD, FRD v1.0, SRS v1.0 |
| **Status** | Draft for Architecture Review |
| **Audience** | Engineering, DevOps, Security, QA |

---

## Table of Contents

1. [Introduction](#1-introduction)
2. [Architecture Overview](#2-architecture-overview)
3. [Technology Stack](#3-technology-stack)
4. [Component Design](#4-component-design)
5. [Data Model & Database Design](#5-data-model--database-design)
6. [API Design](#6-api-design)
7. [Background Job Architecture](#7-background-job-architecture)
8. [Rule Engine & Manufacturing Pipeline](#8-rule-engine--manufacturing-pipeline)
9. [Frontend Architecture](#9-frontend-architecture)
10. [Security Architecture](#10-security-architecture)
11. [Integration Design](#11-integration-design)
12. [Deployment & Infrastructure](#12-deployment--infrastructure)
13. [Observability & Operations](#13-observability--operations)
14. [Migration & Legacy Resolution](#14-migration--legacy-resolution)
15. [Open Technical Decisions](#15-open-technical-decisions)

---

## 1. Introduction

### 1.1 Purpose

This Technical Design Document describes **how** FMOS will be architected, implemented, and deployed. It translates the SRS functional and non-functional requirements into concrete system design decisions, component boundaries, data schemas, and operational patterns.

### 1.2 Design Principles

| Principle | Rationale |
|-----------|-----------|
| **Single authoritative server engine** | Resolves Q-010: eliminates client/server spatial drift |
| **Tenant-first data isolation** | Every query scoped by `org_id` at ORM and gateway layers |
| **Async-by-default for heavy compute** | Nesting/optimization never blocks UI thread or API workers |
| **Schema-validated configuration** | `manufacturing_rule_json` validated before persistence |
| **Immutable approval artifacts** | Structural snapshots append-only after quote approval |
| **Circuit-breaker resilience** | External service failures fall back to local algorithms |

### 1.3 System Context Diagram

```
┌─────────────────────────────────────────────────────────────────────────────┐
│                              EXTERNAL ACTORS                                │
├──────────────┬──────────────┬──────────────┬──────────────┬───────────────┤
│   Designer   │ Ext. Client  │ Factory Op.  │ Platform Op. │ 3rd Party API │
│   (Browser)  │ (Token+OTP)  │ (File DL)    │ (Admin)      │ (Webhook/API) │
└──────┬───────┴──────┬───────┴──────┬───────┴──────┬───────┴───────┬───────┘
       │              │              │              │               │
       ▼              ▼              ▼              ▼               ▼
┌─────────────────────────────────────────────────────────────────────────────┐
│                         FMOS PLATFORM (Next Gen)                            │
│  ┌─────────────┐  ┌─────────────┐  ┌─────────────┐  ┌─────────────────────┐ │
│  │ Web Client  │  │  API Gateway │  │ Core Services│  │ Background Workers │ │
│  │ (SPA)       │──│  + Auth/RBAC │──│  (Modular)  │──│  (Job Queue)       │ │
│  └─────────────┘  └─────────────┘  └─────────────┘  └─────────────────────┘ │
│         │                │                │                    │            │
│         └────────────────┴────────────────┴────────────────────┘            │
│                                    │                                        │
│                          ┌─────────▼─────────┐                              │
│                          │   PostgreSQL DB   │                              │
│                          │  (+ JSONB, RLS)   │                              │
│                          └───────────────────┘                              │
└─────────────────────────────────────────────────────────────────────────────┘
       │                    │                    │
       ▼                    ▼                    ▼
┌─────────────┐    ┌─────────────────┐    ┌─────────────┐
│ Payment GW  │    │ Email/SMS Prov. │    │ Object Store│
│ (Stripe/etc)│    │ (OTP delivery)  │    │ (CNC files) │
└─────────────┘    └─────────────────┘    └─────────────┘
```

---

## 2. Architecture Overview

### 2.1 Architectural Style

**Modular Monolith with Async Worker Tier** — recommended for MVP}/1 given team size and domain cohesion, with clear module boundaries enabling future extraction.

| Tier | Responsibility |
|------|----------------|
| **Presentation** | Single-page application (SPA), SSE client, external portal |
| **API Gateway** | Authentication, RBAC, rate limiting, tenant scoping, request routing |
| **Application Services** | Domain modules: Identity, Tenancy, CAD, Rules, BOM, Quotes, Manufacturing |
| **Background Workers** | Nesting optimization, snapshot generation, webhook dispatch, dunning |
| **Data Layer** | PostgreSQL with Row-Level Security (RLS), Redis for cache/sessions |

### 2.2 Module Dependency Graph

```
                    ┌──────────────────┐
                    │  API Gateway     │
                    │  (Auth + RBAC)   │
                    └────────┬─────────┘
                             │
        ┌────────────────────┼────────────────────┐
        ▼                    ▼                    ▼
┌───────────────┐   ┌───────────────┐   ┌───────────────┐
│ Identity Svc  │   │ Tenancy Svc   │   │ Billing Svc   │
└───────┬───────┘   └───────┬───────┘   └───────┬───────┘
        │                   │                   │
        └───────────────────┼───────────────────┘
                            ▼
                  ┌───────────────────┐
                  │  Spatial CAD Svc  │
                  └─────────┬─────────┘
                            │
              ┌─────────────┼─────────────┐
              ▼             ▼             ▼
     ┌────────────┐ ┌────────────┐ ┌────────────┐
     │ Rule Engine│ │ BOM/Costing│ │ 3D Sync    │
     └─────┬──────┘ └─────┬──────┘ └────────────┘
           │              │
           └──────┬───────┘
                  ▼
         ┌─────────────────┐
         │ Quote Lifecycle │
         └────────┬────────┘
                  ▼
         ┌─────────────────┐       ┌─────────────────┐
         │ Nesting Worker  │──────>│ CNC Export Svc  │
         └─────────────────┘       └─────────────────┘
```

### 2.3 Authoritative Processing Model (Q-010 Resolution)

```
┌──────────────────────────────────────────────────────────────┐
│                     CLIENT (Browser SPA)                     │
│  ┌─────────────────┐    ┌─────────────────────────────────┐  │
│  │ 2D Canvas       │    │ 3D Viewport                     │  │
│  │ (Interactive)   │    │ (Render-only sync)              │  │
│  └────────┬────────┘    └──────────────┬──────────────────┘  │
│           │                            │                     │
│  ┌────────▼────────────────────────────▼──────────────────┐  │
│  │ Client Rule Preview (Diagnostic Only)                  │  │
│  │ - Interactive warnings                                 │  │
│  │ - Preview BOM (non-authoritative)                      │  │
│  └────────────────────────┬───────────────────────────────┘  │
└───────────────────────────┼──────────────────────────────────┘
                            │ REST API (save, validate, export)
                            ▼
┌──────────────────────────────────────────────────────────────┐
│                   SERVER (Authoritative)                     │
│  ┌─────────────────────────────────────────────────────────┐ │
│  │ Layout Engine Service                                   │ │
│  │ - Panel generation (F-001)                              │ │
│  │ - Material assignment (F-002)                           │ │
│  │ - Structural validation                                 │ │
│  └─────────────────────────────────────────────────────────┘ │
│  ┌─────────────────────────────────────────────────────────┐ │
│  │ BOM Service (Financial Source of Truth — BR-054)        │ │
│  └─────────────────────────────────────────────────────────┘ │
│  ┌─────────────────────────────────────────────────────────┐ │
│  │ Nesting Worker (Async — F-003)                          │ │
│  └─────────────────────────────────────────────────────────┘ │
└──────────────────────────────────────────────────────────────┘
```

**Design Decision:** Client performs optimistic UI updates and diagnostic previews. All manufacturing-critical calculations execute server-side. Client preview vs. server BOM discrepancies are logged (BR-054).

---

## 3. Technology Stack

### 3.1 Recommended Stack

| Layer | Technology | Justification |
|-------|------------|---------------|
| **Frontend** | React 19 + TypeScript | Component ecosystem, WebGL/Canvas libraries |
| **2D Canvas** | Konva.js or Fabric.js | Wall-first CAD, snapping, vector editing |
| **3D Rendering** | Three.js + React Three Fiber | Real-time sync, exploded views |
| **Backend** | Node.js (NestJS) or Python (FastAPI) | Type-safe modules, async support |
| **Database** | PostgreSQL 16+ | JSONB, RLS, SKIP LOCKED, deep indexing |
| **Job Queue** | PostgreSQL-backed (Graphile Worker or pg-boss) | Native SKIP LOCKED, no extra infra for MVP |
| **Cache/Sessions** | Redis 7 | Session store, rate limiting, SSE pub/sub |
| **Object Storage** | S3-compatible (AWS S3 / MinIO) | CNC files, export artifacts |
| **API Protocol** | REST (JSON) + SSE | Simplicity; GraphQL optional for spatial tree |
| **Auth** | JWT (access) + HttpOnly cookie (refresh) | SRS SEC-003 compliance |
| **Infrastructure** | Docker + Kubernetes (or ECS) | Horizontal worker scaling |
| **CI/CD** | GitHub Actions | Automated test, migrate, deploy |
| **Observability** | OpenTelemetry + Grafana/Loki/Tempo | Distributed tracing across API + workers |

### 3.2 Nesting Algorithm Libraries

| Algorithm | Implementation Option |
|-----------|----------------------|
| Guillotine | Custom implementation or `rectpack` (Python) / port to TS |
| ILP Optimization | Google OR-Tools (Python worker) or CBC solver |
| Kerf/Grain Constraints | Custom post-processor on layout output |

**Recommendation:** Implement nesting as a dedicated Python microservice or isolated worker process for OR-Tools access, invoked via job queue.

---

## 4. Component Design

### 4.1 API Gateway

**Responsibilities:**
- TLS termination
- JWT/cookie authentication validation
- RBAC permission check against route metadata
- Inject `org_id` context from membership
- Rate limiting (Redis sliding window)
- Request correlation ID propagation

**Middleware Chain:**
```
Request → TLS → Auth → TenantContext → RBAC → RateLimit → Handler → Response
```

### 4.2 Identity Service

| Operation | Endpoint Pattern | Notes |
|-----------|------------------|-------|
| Register | `POST /auth/register` | Password ≥ 8 alphanumeric |
| Login | `POST /auth/login` | Returns access JWT + sets refresh cookie |
| Refresh | `POST /auth/refresh` | HttpOnly cookie rotation |
| Logout | `POST /auth/logout` | Cookie invalidation |
| Super-user ops | `POST /admin/*` | Requires `is_super_user` |

### 4.3 Tenancy Service

- Organization CRUD with branding JSON
- Member invite flow (email token → accept → role assignment)
- Cascade tear-down job (GDPR) with audit ledger preservation
- Plan tier limit lookup cached in Redis (TTL 5 min)

### 4.4 Spatial CAD Service

**Hierarchy Management:**

```typescript
interface SpatialNode {
  id: UUID;
  org_id: UUID;
  parent_id: UUID | null;
  node_type: 'project' | 'building' | 'floor' | 'room' | 'wall' | 'module';
  geometry: GeoJSON | WallVector | ModulePlacement;
  attachment_ref_v3?: string;  // Required for modules
  metadata: Record<string, unknown>;
  version: number;             // Optimistic locking
}
```

**Key Operations:**
- `createModule(wallId, placement)` — validates `attachment_ref_v3`
- `updateGeometry(nodeId, geometry)` — triggers server panel regen
- `getSpatialTree(projectId)` — nested tree with depth indexing
- `exportFloorPlan(format: 'dxf' | 'svg' | 'png')`

### 4.5 Rule Engine Service

```typescript
interface RuleEvaluationResult {
  passed: boolean;
  warnings: RuleWarning[];    // Client may display
  errors: RuleError[];      // Blocks manufacturing
  panelSet?: Panel[];       // Authoritative output
}

interface RuleWarning {
  rule_id: string;
  module_id: UUID;
  severity: 'warning' | 'error';
  message: string;
}
```

**Pipeline:**
1. Load `manufacturing_rule_json` for furniture type
2. Validate JSON against structural schema (AJV / Pydantic)
3. Apply carcass reduction → section split → material assignment
4. Return evaluation result

### 4.6 BOM & Costing Service

```typescript
interface BOMLineItem {
  item_type: 'panel' | 'edge_band' | 'hardware' | 'labor';
  reference_id: UUID;
  quantity: number;
  base_rate: Decimal;
  margin_multiplier: Decimal;
  line_cost: Decimal;  // (qty × base_rate) × (1 + margin)
}

interface TaxSplit {
  cgst: Decimal;
  sgst: Decimal;
  taxable_value: Decimal;
}
```

- Server BOM persisted on quote validation
- Client preview BOM computed locally but never persisted as financial record
- Discrepancy logger compares preview hash vs. server hash on validation

### 4.7 Quote Lifecycle Service

**State Machine Implementation:**

```typescript
const QUOTE_TRANSITIONS: Record<QuoteStatus, QuoteStatus[]> = {
  draft: ['pending_review'],
  pending_review: ['approved', 'draft'],  // admin can reject back
  approved: ['sent_to_factory'],
  sent_to_factory: [],  // terminal
};

async function transitionQuote(quoteId: UUID, target: QuoteStatus, actor: User) {
  // 1. Validate transition allowed
  // 2. Check actor role (non-admin cannot skip)
  // 3. On 'approved': create structural snapshot, set edit lock
  // 4. Emit webhook + SSE event
}
```

### 4.8 Nesting Worker

**Job Payload:**
```json
{
  "job_type": "nesting_optimization",
  "org_id": "uuid",
  "project_id": "uuid",
  "optimization_run_id": "uuid",
  "panels": [{ "id": "uuid", "length": 600, "width": 400, "grain": "horizontal" }],
  "sheet": { "length": 2440, "width": 1220 },
  "kerf_mm": 3,
  "algorithm": "guillotine"
}
```

**Processing Steps:**
1. Claim job via `SELECT ... FOR UPDATE SKIP LOCKED`
2. Lock optimization_run record (status → `processing`)
3. Execute guillotine/ILP layout
4. Compute waste percentage
5. Persist sheet_layout_items[]
6. Update status → `completed`
7. Emit SSE + webhook

### 4.9 CNC Export Service

- Input: completed optimization_run_id
- Validates `cnc_boring_validation` (all panels have anchor/fastener points)
- Generates: cutlist CSV, edge-band card JSON, G-code blob
- Stores artifacts in object storage; returns signed download URLs

### 4.10 External Portal Service

- Token URL: `/portal/{token_hash}`
- OTP sent to verified client email/phone
- Read-only quote view + approve/reject actions
- No session cookies; token scoped to single quote

---

## 5. Data Model & Database Design

### 5.1 Entity-Relationship Overview

```
organizations ──┬── organization_members ── users
                ├── projects ── buildings ── floors ── rooms ── walls ── modules ── panels
                ├── materials (tenant overrides)
                ├── rule_registries
                ├── quotes ── quote_line_items
                │            └── structural_snapshots
                ├── optimization_runs ── sheet_layout_items
                │                      └── cutlist_items
                │                      └── cncorrect_metadata
                ├── subscriptions
                ├── api_keys
                └── webhook_configs

global_materials (no org_id)
global_rule_catalog
audit_ledger (immutable)
background_jobs
portal_tokens
```

### 5.2 Core Table Definitions

#### organizations
```sql
CREATE TABLE organizations (
  id            UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name          VARCHAR(255) NOT NULL,
  slug          VARCHAR(100) UNIQUE NOT NULL,
  branding      JSONB DEFAULT '{}',
  plan_tier     VARCHAR(50) NOT NULL DEFAULT 'free',
  created_at    TIMESTAMPTZ NOT NULL DEFAULT now(),
  deleted_at    TIMESTAMPTZ  -- soft delete for GDPR grace period
);
```

#### projects (spatial root)
```sql
CREATE TABLE projects (
  id            UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  org_id        UUID NOT NULL REFERENCES organizations(id),
  name          VARCHAR(255) NOT NULL,
  quote_status  VARCHAR(50) NOT NULL DEFAULT 'draft',
  edit_locked   BOOLEAN NOT NULL DEFAULT false,
  created_by    UUID NOT NULL REFERENCES users(id),
  created_at    TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at    TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX idx_projects_org ON projects(org_id);
```

#### spatial_nodes (unified hierarchy)
```sql
CREATE TABLE spatial_nodes (
  id                UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  org_id            UUID NOT NULL REFERENCES organizations(id),
  project_id        UUID NOT NULL REFERENCES projects(id),
  parent_id         UUID REFERENCES spatial_nodes(id),
  node_type         VARCHAR(20) NOT NULL,
  geometry          JSONB NOT NULL,
  attachment_ref_v3 VARCHAR(255),  -- required when node_type = 'module'
  metadata          JSONB DEFAULT '{}',
  version           INTEGER NOT NULL DEFAULT 1,
  created_at        TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at        TIMESTAMPTZ NOT NULL DEFAULT now(),
  CONSTRAINT chk_module_attachment
    CHECK (node_type != 'module' OR attachment_ref_v3 IS NOT NULL)
);
CREATE INDEX idx_spatial_org_project ON spatial_nodes(org_id, project_id);
CREATE INDEX idx_spatial_parent ON spatial_nodes(parent_id);
CREATE INDEX idx_spatial_type ON spatial_nodes(node_type);
```

#### panels
```sql
CREATE TABLE panels (
  id            UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  org_id        UUID NOT NULL REFERENCES organizations(id),
  module_id     UUID NOT NULL REFERENCES spatial_nodes(id),
  length_mm     NUMERIC(10,2) NOT NULL,
  width_mm      NUMERIC(10,2) NOT NULL,
  thickness_mm  NUMERIC(10,2) NOT NULL,
  grain_vector  VARCHAR(20),
  material_id   UUID REFERENCES materials(id),
  edge_band     JSONB DEFAULT '{}',  -- perimeter metrics per face
  boring_points JSONB DEFAULT '[]',    -- CNC anchor points
  created_at    TIMESTAMPTZ NOT NULL DEFAULT now(),
  CONSTRAINT chk_material_assigned CHECK (material_id IS NOT NULL)
);
```

#### materials (three-tier)
```sql
CREATE TABLE global_materials (
  id                  UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name                VARCHAR(255) NOT NULL,
  density             NUMERIC(10,4),
  laminate_thickness  NUMERIC(10,2),
  base_rate           NUMERIC(12,2),
  metadata            JSONB DEFAULT '{}'
);

CREATE TABLE materials (
  id                  UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  org_id              UUID NOT NULL REFERENCES organizations(id),
  global_material_id  UUID REFERENCES global_materials(id),
  override_rate       NUMERIC(12,2),
  override_metadata   JSONB DEFAULT '{}'
);
```

#### material_inventory (Q-001 Resolution)
```sql
-- MUST BE CREATED — referenced by legacy but missing migration
CREATE TABLE material_inventory (
  id            UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  org_id        UUID NOT NULL REFERENCES organizations(id),
  material_id   UUID NOT NULL REFERENCES materials(id),
  sheet_length  NUMERIC(10,2) NOT NULL DEFAULT 2440,
  sheet_width   NUMERIC(10,2) NOT NULL DEFAULT 1220,
  quantity      INTEGER NOT NULL DEFAULT 0,
  reorder_level INTEGER NOT NULL DEFAULT 10,
  updated_at    TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX idx_inventory_org ON material_inventory(org_id);
```

#### rule_registries
```sql
CREATE TABLE rule_registries (
  id                      UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  org_id                  UUID REFERENCES organizations(id),  -- NULL = global
  furniture_type          VARCHAR(100) NOT NULL,
  manufacturing_rule_json JSONB NOT NULL,
  schema_version          VARCHAR(20) NOT NULL,
  created_at              TIMESTAMPTZ NOT NULL DEFAULT now(),
  CONSTRAINT chk_rule_json CHECK (
    jsonb_matches_schema(manufacturing_rule_json, 'structural_rule_v1')
  )  -- via pg_jsonschema extension or app-layer validation
);
```

#### quotes & snapshots
```sql
CREATE TABLE quotes (
  id            UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  org_id        UUID NOT NULL REFERENCES organizations(id),
  project_id    UUID NOT NULL REFERENCES projects(id),
  status        VARCHAR(50) NOT NULL DEFAULT 'draft',
  version       INTEGER NOT NULL DEFAULT 1,
  taxable_value NUMERIC(14,2),
  cgst          NUMERIC(14,2),
  sgst          NUMERIC(14,2),
  created_at    TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE structural_snapshots (
  id            UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  org_id        UUID NOT NULL,
  quote_id      UUID NOT NULL REFERENCES quotes(id),
  snapshot_json JSONB NOT NULL,
  created_at    TIMESTAMPTZ NOT NULL DEFAULT now()
  -- NO UPDATE/DELETE — append-only
);
```

#### optimization_runs
```sql
CREATE TABLE optimization_runs (
  id            UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  org_id        UUID NOT NULL REFERENCES organizations(id),
  project_id    UUID NOT NULL REFERENCES projects(id),
  status        VARCHAR(20) NOT NULL DEFAULT 'pending',
  algorithm     VARCHAR(20) NOT NULL DEFAULT 'guillotine',
  kerf_mm       NUMERIC(5,2) NOT NULL DEFAULT 3,
  waste_pct     NUMERIC(5,2),
  started_at    TIMESTAMPTZ,
  completed_at  TIMESTAMPTZ,
  error_message TEXT
);

CREATE TABLE sheet_layout_items (
  id                  UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  optimization_run_id UUID NOT NULL REFERENCES optimization_runs(id),
  sheet_index         INTEGER NOT NULL,
  panel_id            UUID NOT NULL REFERENCES panels(id),
  x_mm                NUMERIC(10,2) NOT NULL,
  y_mm                NUMERIC(10,2) NOT NULL,
  rotated             BOOLEAN NOT NULL DEFAULT false
);
```

#### background_jobs
```sql
CREATE TABLE background_jobs (
  id            UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  org_id        UUID,
  job_type      VARCHAR(50) NOT NULL,
  payload       JSONB NOT NULL,
  status        VARCHAR(20) NOT NULL DEFAULT 'pending',
  attempts      INTEGER NOT NULL DEFAULT 0,
  max_attempts  INTEGER NOT NULL DEFAULT 3,
  locked_by     VARCHAR(100),
  locked_at     TIMESTAMPTZ,
  scheduled_at  TIMESTAMPTZ NOT NULL DEFAULT now(),
  completed_at  TIMESTAMPTZ,
  error         TEXT
);
CREATE INDEX idx_jobs_pending ON background_jobs(status, scheduled_at)
  WHERE status = 'pending';
```

### 5.3 Row-Level Security (RLS)

```sql
ALTER TABLE projects ENABLE ROW LEVEL SECURITY;
CREATE POLICY tenant_isolation ON projects
  USING (org_id = current_setting('app.current_org_id')::UUID);

-- Apply to ALL tenant-scoped tables
-- Set app.current_org_id in connection pool per request
```

### 5.4 Indexing Strategy

| Query Pattern | Index |
|---------------|-------|
| Spatial tree by project | `(org_id, project_id)` on spatial_nodes |
| Panel lookup by module | `(module_id)` on panels |
| Pending jobs | Partial index on `(status, scheduled_at) WHERE status = 'pending'` |
| Quote by project | `(project_id, status)` on quotes |
| Audit by org + time | `(org_id, created_at DESC)` on audit_ledger |

---

## 6. API Design

### 6.1 API Conventions

| Convention | Value |
|------------|-------|
| Base URL | `https://api.fmos.io/v1` |
| Format | JSON (Content-Type: application/json) |
| Auth | `Authorization: Bearer {access_token}` |
| Tenant Context | Derived from JWT membership (never from client-supplied org_id) |
| Pagination | Cursor-based: `?cursor=xxx&limit=50` |
| Errors | RFC 7807 Problem Details |
| Idempotency | `Idempotency-Key` header on POST for quote transitions |

### 6.2 Core Endpoint Catalogue

#### Spatial
| Method | Path | Permission | Description |
|--------|------|------------|-------------|
| GET | `/projects/{id}/tree` | projects.read | Full spatial hierarchy |
| POST | `/projects/{id}/nodes` | modules.create | Create spatial node |
| PATCH | `/nodes/{id}` | modules.update | Update geometry/metadata |
| DELETE | `/nodes/{id}` | modules.delete | Delete node (cascade) |
| GET | `/projects/{id}/export?format=dxf` | projects.read | Floor plan export |

#### Manufacturing
| Method | Path | Permission | Description |
|--------|------|------------|-------------|
| POST | `/modules/{id}/generate-panels` | manufacturing.run | Trigger panel generation |
| POST | `/projects/{id}/validate` | manufacturing.run | Run rule validation |
| GET | `/projects/{id}/bom` | projects.read | Authoritative server BOM |
| POST | `/projects/{id}/optimize` | optimization.run | Enqueue nesting job |
| GET | `/optimization/{runId}/status` | optimization.run | Poll job status |
| GET | `/optimization/{runId}/export` | manufacturing.export | Download CNC artifacts |

#### Quotes
| Method | Path | Permission | Description |
|--------|------|------------|-------------|
| POST | `/projects/{id}/quotes` | projects.update | Create/generate quote |
| POST | `/quotes/{id}/transition` | projects.update | State machine transition |
| GET | `/quotes/{id}/history` | projects.read | Version history |

#### External Portal
| Method | Path | Auth | Description |
|--------|------|------|-------------|
| GET | `/portal/{token}` | Token | View quote summary |
| POST | `/portal/{token}/otp` | Token | Request OTP |
| POST | `/portal/{token}/approve` | Token + OTP | Approve quote |

#### Admin
| Method | Path | Permission | Description |
|--------|------|------------|-------------|
| GET | `/admin/audit-log` | is_super_user | System audit log |
| POST | `/admin/users/{id}/unlock` | is_super_user | Override lockout |

### 6.3 SSE Event Stream

```
GET /projects/{id}/events
Authorization: Bearer {token}

event: optimization_complete
data: {"run_id": "uuid", "waste_pct": 12.5}

event: quote_status_changed
data: {"quote_id": "uuid", "status": "approved"}
```

### 6.4 Webhook Payload Schema

```json
{
  "event": "quote.approved",
  "org_id": "uuid",
  "timestamp": "2026-06-28T10:00:00Z",
  "data": {
    "quote_id": "uuid",
    "project_id": "uuid",
    "version": 3
  },
  "signature": "sha256=..."
}
```

---

## 7. Background Job Architecture

### 7.1 Job Types

| Job Type | Priority | Timeout | Retry |
|----------|----------|---------|-------|
| `nesting_optimization` | Normal | 120s | 3 |
| `structural_snapshot` | High | 30s | 3 |
| `webhook_dispatch` | Normal | 15s | 5 |
| `gdpr_erasure` | Low | 300s | 1 |
| `dunning_check` | Low | 60s | 3 |

### 7.2 Worker Claim Pattern

```sql
UPDATE background_jobs
SET status = 'processing',
    locked_by = $worker_id,
    locked_at = now(),
    attempts = attempts + 1
WHERE id = (
  SELECT id FROM background_jobs
  WHERE status = 'pending'
    AND scheduled_at <= now()
    AND attempts < max_attempts
  ORDER BY scheduled_at
  FOR UPDATE SKIP LOCKED
  LIMIT 1
)
RETURNING *;
```

### 7.3 Scaling

- Horizontal: N worker pods polling same job table
- SKIP LOCKED prevents duplicate processing
- Dead letter: jobs exceeding max_attempts → status `failed`, alert triggered

---

## 8. Rule Engine & Manufacturing Pipeline

### 8.1 Panel Generation Algorithm

```
Input: Module(W, H, D, carcass_type, material_rules)
       Wall(attachment_ref_v3, orientation)

1. Load carcass rules from rule_registry[furniture_type]
2. Apply carcass reduction margins:
     panel_length = section_length - carcass_reduction_margin
3. Validate lamination balance (top_thickness == bottom_thickness)
4. Split into panel sections per splitting matrix
5. Assign grain vectors per material substrate rules
6. For each panel:
     a. Resolve material (tenant → global → fallback)
     b. Evaluate face exposures → edge_band flags
     c. Compute boring anchor points
7. Persist panels[] linked to module_id
8. Return RuleEvaluationResult
```

### 8.2 Nesting Algorithm

```
Input: panels[], sheet(L×W), kerf, grain_constraints[]

Guillotine Mode:
1. Sort panels by area descending
2. Place panel on sheet respecting grain
3. Generate horizontal or vertical guillotine cut line through entire sheet
4. Recurse on remaining free rectangles
5. Add kerf_mm to all panel boundaries
6. Compute waste_pct = (1 - panel_area/sheet_area) × 100

ILP Mode (optional, for higher yield):
1. Formulate as integer programming: minimize sheets used
2. Constraints: no overlap, grain direction, guillotine cuts
3. Solve via OR-Tools CBC
4. Post-process with kerf adjustment
```

### 8.3 CNC Export Pipeline

```
Input: optimization_run_id

1. Load sheet_layout_items + panels
2. Validate cnc_boring_validation:
     FOR EACH panel: boring_points.length > 0
3. Generate cutlist (ordered by sheet_index, cut sequence)
4. Generate edge-band cards (grouped by material)
5. Generate G-code per machine_profile template
6. Upload to object storage
7. Return signed URLs (expiry: 24h)
```

---

## 9. Frontend Architecture

### 9.1 Application Structure

```
src/
├── app/                    # Route-less workspace shell
│   ├── WorkspaceLayout.tsx # Single-workspace container (S-006e)
│   └── PermissionGate.tsx  # RBAC visibility controller
├── modules/
│   ├── cad-2d/             # Konva canvas, wall drawing, snapping
│   ├── cad-3d/             # Three.js viewport, sync bridge
│   ├── rules/              # Client diagnostic preview
│   ├── bom/                # Preview BOM (non-authoritative)
│   ├── quotes/             # State machine UI
│   ├── manufacturing/      # Optimization trigger, export
│   └── admin/              # Rule manager (S-006g)
├── portal/                 # External verification (S-008)
├── shared/
│   ├── api/                # REST client, SSE subscriber
│   ├── auth/               # Token management
│   └── state/              # Zustand stores per domain
└── workers/                # Optional Web Worker for preview calc
```

### 9.2 2D/3D Sync Bridge

```typescript
// Sync contract: server geometry is source of truth after save
class SpatialSyncBridge {
  private pendingEdits: Map<string, Geometry>;

  on2DEdit(nodeId: string, geometry: Geometry) {
    this.pendingEdits.set(nodeId, geometry);
    this.render3DPreview(geometry);  // Optimistic 3D update
    this.debounceSave(nodeId);
  }

  async saveToServer(nodeId: string) {
    const response = await api.patchNode(nodeId, this.pendingEdits.get(nodeId));
    this.applyAuthoritativeGeometry(response.data);  // Server wins
    this.pendingEdits.delete(nodeId);
  }
}
```

### 9.3 UI State Management

| Store | Scope | Persistence |
|-------|-------|-------------|
| AuthStore | Global | Cookie + memory |
| ProjectStore | Active project | Memory + server sync |
| CanvasStore | 2D/3D geometry | Optimistic + server authoritative |
| UIStore | Sidebar toggles, panel visibility | LocalStorage |

---

## 10. Security Architecture

### 10.1 Authentication Flow

```
Login → Validate credentials → Issue access JWT (15 min)
                             → Set refresh token (HttpOnly, Secure, SameSite=Strict, 7 days)
API Request → Validate JWT → Extract user_id, org_id, permissions
Refresh → Validate cookie → Rotate refresh token → New access JWT
```

### 10.2 Tenant Isolation Layers

| Layer | Mechanism |
|-------|-----------|
| API Gateway | Reject requests where resource.org_id ≠ JWT.org_id |
| ORM | Global scope filter: `WHERE org_id = :current_org` |
| Database | Row-Level Security policies |
| Object Storage | Prefix per org: `s3://fmos/{org_id}/...` |
| Job Queue | Payload includes org_id; worker validates before processing |

### 10.3 PII Protection

- Email, phone encrypted at rest (AES-256-GCM, key from KMS)
- Passwords: Argon2id
- Portal tokens: SHA-256 hashed in database; raw token only in URL

### 10.4 Threat Mitigations

| Threat | Mitigation |
|--------|------------|
| Cross-tenant data access | RLS + gateway + ORM triple enforcement |
| Session hijacking | HttpOnly/Secure/SameSite cookies, short JWT TTL |
| OTP brute force | Rate limit 5 attempts/15 min per token |
| Webhook tampering | HMAC-SHA256 signature verification |
| SQL injection | Parameterized queries, ORM |
| XSS | CSP headers, React auto-escaping |

---

## 11. Integration Design

### 11.1 Payment Gateway (Stripe recommended)

```
Subscription Created → Stripe Checkout → Webhook: checkout.session.completed
                                     → Update org.plan_tier
Dunning: Cron job → Check overdue → Stripe retry → Webhook: invoice.payment_failed
                                                  → Escalation state machine
```

### 11.2 Email/SMS Provider

- OTP delivery for external portal
- Member invite emails
- Dunning notifications
- Template-based with tenant branding merge fields

### 11.3 Circuit Breaker Pattern

```typescript
class ExternalServiceClient {
  private breaker = new CircuitBreaker(this.callExternal, {
    timeout: 5000,
    errorThresholdPercentage: 50,
    resetTimeout: 30000,
  });

  async executeWithFallback<T>(fn: () => T, fallback: () => T): Promise<T> {
    try {
      return await this.breaker.fire();
    } catch {
      logger.warn('Circuit open, using local fallback');
      return fallback();
    }
  }
}
```

Apply to: payment status checks, external pricing APIs, optional cloud nesting service.

---

## 12. Deployment & Infrastructure

### 12.1 Environment Topology

```
┌─────────────────────────────────────────────────────────┐
│                    Production Cluster                    │
│                                                         │
│  ┌─────────┐  ┌─────────┐  ┌─────────┐  ┌───────────┐  │
│  │ API Pod │  │ API Pod │  │ API Pod │  │ Ingress   │  │
│  │  (×3)   │  │         │  │         │  │ (TLS)     │  │
│  └────┬────┘  └────┬────┘  └────┬────┘  └─────┬─────┘  │
│       └───────────┼────────────┘              │        │
│                   │                           │        │
│  ┌────────────────┼───────────────────────────┘        │
│  │                ▼                                     │
│  │  ┌─────────┐  ┌─────────┐  ┌──────────────────┐   │
│  │  │Worker Pod│  │Worker Pod│  │ Nesting Worker  │   │
│  │  │  (×2)   │  │         │  │ (Python, ×2)    │   │
│  │  └────┬────┘  └────┬────┘  └────────┬─────────┘   │
│  │       └─────────────┼────────────────┘              │
│  │                     ▼                              │
│  │  ┌──────────┐  ┌──────────┐  ┌──────────────┐     │
│  │  │PostgreSQL│  │  Redis   │  │  S3/MinIO    │     │
│  │  │ (Primary │  │          │  │              │     │
│  │  │ + Replica│  │          │  │              │     │
│  │  └──────────┘  └──────────┘  └──────────────┘     │
│  └─────────────────────────────────────────────────────┘
│                                                         │
│  ┌──────────────┐                                       │
│  │ CDN (Static) │ ← SPA assets                          │
│  └──────────────┘                                       │
└─────────────────────────────────────────────────────────┘
```

### 12.2 Environment Matrix

| Environment | Purpose | Data |
|-------------|---------|------|
| Development | Local docker-compose | Seed data |
| Staging | Pre-production validation | Anonymized production subset |
| Production | Live tenants | Full data with backups |

### 12.3 CI/CD Pipeline

```
Push to main → Lint + Unit Tests → Integration Tests → Build Docker Images
          → Run DB Migrations (staging) → Deploy staging → E2E Tests
          → Manual approval → Deploy production (blue-green)
```

---

## 13. Observability & Operations

### 13.1 Logging

- Structured JSON logs with fields: `timestamp`, `level`, `correlation_id`, `org_id`, `user_id`, `service`, `message`
- Request correlation ID propagated: API → Service → Worker

### 13.2 Metrics

| Metric | Type | Alert Threshold |
|--------|------|-----------------|
| API request latency p95 | Histogram | > 500ms |
| Nesting job duration | Histogram | > 120s |
| Job queue depth | Gauge | > 100 pending |
| Failed jobs rate | Counter | > 5/min |
| Cross-tenant access attempts | Counter | > 0 |

### 13.3 Tracing

OpenTelemetry spans across:
- HTTP request → service call → DB query → job enqueue → worker processing

### 13.4 Backup & Recovery

| Component | Strategy | RPO | RTO |
|-----------|----------|-----|-----|
| PostgreSQL | Continuous WAL + daily snapshot | 1 min | 30 min |
| Object Storage | Cross-region replication | 0 | 15 min |
| Redis | AOF persistence | 1 sec | 5 min |

---

## 14. Migration & Legacy Resolution

### 14.1 Q-001: material_inventory

**Action:** Create `material_inventory` table (see §5.2) in first migration sprint. Implement `InventoryStockChecker` against this schema.

### 14.2 Q-003: Module Mapping vs. Furniture Entity

**Recommended Approach:**
1. Adopt unified `spatial_nodes` table (see §5.2) as canonical model
2. Migration script: legacy module_mapping rows → spatial_nodes(type='module')
3. Deprecate parallel furniture entity; maintain read-only view for transition period

### 14.3 Q-010: Dual Layout Engines

**Action:** Remove client-side authoritative layout engine. Client retains diagnostic preview only. All panel generation routes through server `LayoutEngineService`.

### 14.4 Q-028: Missing Module Type Rules

**Action:**
1. Audit legacy rule catalog for 17 missing entries
2. Seed `rule_registries` with complete furniture type coverage before MVP launch
3. Add CI check: no module type without corresponding rule registry entry

---

## 15. Open Technical Decisions

| ID | Decision | Options | Recommendation | Status |
|----|----------|---------|----------------|--------|
| TD-001 | Backend language | NestJS (TS) vs FastAPI (Python) | NestJS for unified TS stack; Python worker for nesting | Pending |
| TD-002 | Spatial data model | Unified spatial_nodes vs. separate tables per level | Unified table with node_type discriminator | Recommended |
| TD-003 | 2D canvas library | Konva.js vs Fabric.js | Konva.js (better React integration) | Pending |
| TD-004 | Job queue | pg-boss vs Graphile Worker vs BullMQ+Redis | pg-boss (SKIP LOCKED native, fewer deps) | Recommended |
| TD-005 | Payment provider | Stripe vs Razorpay (India focus) | Razorpay primary + Stripe for international | Pending |
| TD-006 | Nesting service | In-process vs Python sidecar | Python sidecar for OR-Tools | Recommended |

---

## Appendix A: Document Cross-Reference

| FRD Feature | SRS Requirements | TDD Components |
|-------------|------------------|----------------|
| F-001 | REQ-PAN-001–004 | LayoutEngineService, panels table |
| F-002 | REQ-PAN-005–007 | MaterialResolver, materials tables |
| F-003 | REQ-NST-001–008 | NestingWorker, optimization_runs |
| F-004 | REQ-CAD-004 | SpatialSyncBridge, cad-2d/3d modules |
| F-005 | REQ-RUL-001–005 | RuleEngineService |
| F-006 | REQ-QTE-001–006 | QuoteLifecycleService, structural_snapshots |
| F-007 | REQ-MFG-001–006 | CNCExportService, object storage |
| F-008 | REQ-TEN-001–006 | TenancyService, RLS policies |
| F-009 | REQ-BIL-001–004 | BillingService, Stripe/Razorpay integration |

---

*End of Technical Design Document*
