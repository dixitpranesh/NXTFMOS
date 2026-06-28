# Phase 3 — Database Planning

## FMOS Implementation Plan | MySQL 8+ with Prisma

---

## 1. Design Principles

| Principle | Implementation |
|-----------|----------------|
| Tenant isolation | `org_id` on every tenant-scoped table; Prisma middleware |
| UUID primary keys | `CHAR(36)` or Prisma `@db.Char(36)` for distributed IDs |
| JSON columns | MySQL `JSON` type for geometry, rules, edge_band, boring_points |
| Soft delete | `deleted_at DATETIME(3) NULL` on organizations, projects, users |
| Audit trail | Append-only `audit_ledger`; no UPDATE/DELETE |
| Immutable snapshots | `structural_snapshots` — INSERT only |
| Optimistic locking | `version INT` on spatial_nodes, projects |
| Decimal precision | `DECIMAL(10,2)` for mm; `DECIMAL(14,2)` for currency |
| Timestamps | `DATETIME(3)` with UTC; Prisma `@default(now())` |

---

## 2. Entity Inventory

### 2.1 Master Data Domain

| Entity | Table | PK | Tenant Scoped |
|--------|-------|-----|---------------|
| Organization | `organizations` | id | — (root) |
| User | `users` | id | No (global) |
| Organization Member | `organization_members` | id | org_id |
| Role | `roles` | id | System + org custom |
| Role Permission | `role_permissions` | id | via role |
| Subscription Plan | `subscription_plans` | id | No (global) |
| Global Material | `global_materials` | id | No |
| Global Rule Catalog | `global_rule_catalog` | id | No |
| Hardware Catalog | `hardware_catalog` | id | org_id nullable |

### 2.2 Transactional Data Domain

| Entity | Table | PK | Tenant Scoped |
|--------|-------|-----|---------------|
| Project | `projects` | id | org_id |
| Spatial Node | `spatial_nodes` | id | org_id |
| Panel | `panels` | id | org_id |
| Tenant Material | `materials` | id | org_id |
| Material Inventory | `material_inventory` | id | org_id |
| Rule Registry | `rule_registries` | id | org_id nullable |
| Quote | `quotes` | id | org_id |
| Quote Line Item | `quote_line_items` | id | org_id |
| Structural Snapshot | `structural_snapshots` | id | org_id |
| Quote Revision Log | `quote_revision_logs` | id | org_id |
| Optimization Run | `optimization_runs` | id | org_id |
| Sheet Layout Item | `sheet_layout_items` | id | via run |
| Cutlist Item | `cutlist_items` | id | org_id |
| CNC Metadata | `cnc_metadata` | id | org_id |
| Export Artifact | `export_artifacts` | id | org_id |
| Template | `templates` | id | org_id |
| Portal Token | `portal_tokens` | id | org_id |
| Subscription | `subscriptions` | id | org_id |
| Invoice | `invoices` | id | org_id |
| API Key | `api_keys` | id | org_id |
| Webhook Config | `webhook_configs` | id | org_id |
| Webhook Delivery | `webhook_deliveries` | id | org_id |
| BOM Audit Log | `bom_audit_logs` | id | org_id |

### 2.3 System / Audit Domain

| Entity | Table | PK | Notes |
|--------|-------|-----|-------|
| Audit Ledger | `audit_ledger` | id | Immutable, 7-year retention |
| Refresh Token | `refresh_tokens` | id | Hashed, revocable |
| Background Job | `background_jobs` | id | BullMQ mirror/audit (optional) |
| User Lockout | `user_lockouts` | id | Platform admin |
| SSO Metadata | `sso_metadata_mappings` | id | Platform admin — schema TBD |

---

## 3. Prisma Schema (Core Models)

```prisma
// prisma/schema.prisma — excerpt of critical models

model Organization {
  id        String    @id @default(uuid())
  name      String    @db.VarChar(255)
  slug      String    @unique @db.VarChar(100)
  branding  Json      @default("{}")
  planTier  String    @default("free") @map("plan_tier")
  createdAt DateTime  @default(now()) @map("created_at")
  deletedAt DateTime? @map("deleted_at")

  members   OrganizationMember[]
  projects  Project[]
  materials Material[]

  @@map("organizations")
}

model User {
  id           String   @id @default(uuid())
  email        String   @unique @db.VarChar(255)
  passwordHash String   @map("password_hash")
  isSuperUser  Boolean  @default(false) @map("is_super_user")
  createdAt    DateTime @default(now()) @map("created_at")
  deletedAt    DateTime? @map("deleted_at")

  memberships OrganizationMember[]

  @@map("users")
}

model OrganizationMember {
  id     String @id @default(uuid())
  orgId  String @map("org_id")
  userId String @map("user_id")
  roleId String @map("role_id")

  org  Organization @relation(fields: [orgId], references: [id])
  user User         @relation(fields: [userId], references: [id])
  role Role         @relation(fields: [roleId], references: [id])

  @@unique([orgId, userId])
  @@index([orgId])
  @@map("organization_members")
}

model Role {
  id          String @id @default(uuid())
  name        String @db.VarChar(50)  // Owner, Admin, Designer, Viewer
  orgId       String? @map("org_id")  // null = system role
  permissions RolePermission[]

  @@map("roles")
}

model RolePermission {
  id             String @id @default(uuid())
  roleId         String @map("role_id")
  permissionCode String @map("permission_code") @db.VarChar(50)

  role Role @relation(fields: [roleId], references: [id])

  @@unique([roleId, permissionCode])
  @@map("role_permissions")
}

model Project {
  id          String   @id @default(uuid())
  orgId       String   @map("org_id")
  name        String   @db.VarChar(255)
  quoteStatus String   @default("draft") @map("quote_status")
  editLocked  Boolean  @default(false) @map("edit_locked")
  createdBy   String   @map("created_by")
  version     Int      @default(1)
  createdAt   DateTime @default(now()) @map("created_at")
  updatedAt   DateTime @updatedAt @map("updated_at")
  deletedAt   DateTime? @map("deleted_at")

  org         Organization @relation(fields: [orgId], references: [id])
  spatialNodes SpatialNode[]
  quotes      Quote[]

  @@index([orgId])
  @@index([orgId, quoteStatus])
  @@map("projects")
}

model SpatialNode {
  id              String   @id @default(uuid())
  orgId           String   @map("org_id")
  projectId       String   @map("project_id")
  parentId        String?  @map("parent_id")
  nodeType        String   @map("node_type") @db.VarChar(20)
  geometry        Json
  attachmentRefV3 String?  @map("attachment_ref_v3") @db.VarChar(255)
  metadata        Json     @default("{}")
  version         Int      @default(1)
  createdAt       DateTime @default(now()) @map("created_at")
  updatedAt       DateTime @updatedAt @map("updated_at")

  project  Project      @relation(fields: [projectId], references: [id])
  parent   SpatialNode? @relation("NodeHierarchy", fields: [parentId], references: [id])
  children SpatialNode[] @relation("NodeHierarchy")
  panels   Panel[]

  @@index([orgId, projectId])
  @@index([parentId])
  @@index([nodeType])
  @@map("spatial_nodes")
}

model Panel {
  id           String   @id @default(uuid())
  orgId        String   @map("org_id")
  moduleId     String   @map("module_id")
  lengthMm     Decimal  @map("length_mm") @db.Decimal(10, 2)
  widthMm      Decimal  @map("width_mm") @db.Decimal(10, 2)
  thicknessMm  Decimal  @map("thickness_mm") @db.Decimal(10, 2)
  grainVector  String?  @map("grain_vector") @db.VarChar(20)
  materialId   String?  @map("material_id")
  edgeBand     Json     @default("{}") @map("edge_band")
  boringPoints Json     @default("[]") @map("boring_points")
  createdAt    DateTime @default(now()) @map("created_at")

  module   SpatialNode @relation(fields: [moduleId], references: [id], onDelete: Cascade)
  material Material?   @relation(fields: [materialId], references: [id])

  @@index([moduleId])
  @@index([orgId])
  @@map("panels")
}

model Material {
  id               String  @id @default(uuid())
  orgId            String  @map("org_id")
  globalMaterialId String? @map("global_material_id")
  name             String  @db.VarChar(255)
  overrideRate     Decimal? @map("override_rate") @db.Decimal(12, 2)
  overrideMetadata Json    @default("{}") @map("override_metadata")

  org      Organization    @relation(fields: [orgId], references: [id])
  global   GlobalMaterial? @relation(fields: [globalMaterialId], references: [id])
  panels   Panel[]
  inventory MaterialInventory[]

  @@index([orgId])
  @@map("materials")
}

model GlobalMaterial {
  id                 String  @id @default(uuid())
  name               String  @db.VarChar(255)
  density            Decimal? @db.Decimal(10, 4)
  laminateThickness  Decimal? @map("laminate_thickness") @db.Decimal(10, 2)
  baseRate           Decimal  @map("base_rate") @db.Decimal(12, 2)
  metadata           Json     @default("{}")

  materials Material[]

  @@map("global_materials")
}

// Q-001 RESOLUTION — required before inventory features
model MaterialInventory {
  id           String  @id @default(uuid())
  orgId        String  @map("org_id")
  materialId   String  @map("material_id")
  sheetLength  Decimal @default(2440) @map("sheet_length") @db.Decimal(10, 2)
  sheetWidth   Decimal @default(1220) @map("sheet_width") @db.Decimal(10, 2)
  quantity     Int     @default(0)
  reorderLevel Int     @default(10) @map("reorder_level")
  updatedAt    DateTime @updatedAt @map("updated_at")

  material Material @relation(fields: [materialId], references: [id])

  @@index([orgId])
  @@unique([orgId, materialId])
  @@map("material_inventory")
}

model RuleRegistry {
  id                    String   @id @default(uuid())
  orgId                   String?  @map("org_id")
  furnitureType           String   @map("furniture_type") @db.VarChar(100)
  manufacturingRuleJson   Json     @map("manufacturing_rule_json")
  schemaVersion           String   @map("schema_version") @db.VarChar(20)
  createdAt               DateTime @default(now()) @map("created_at")
  updatedAt               DateTime @updatedAt @map("updated_at")

  @@index([orgId, furnitureType])
  @@map("rule_registries")
}

model Quote {
  id           String   @id @default(uuid())
  orgId        String   @map("org_id")
  projectId    String   @map("project_id")
  status       String   @default("draft") @db.VarChar(50)
  version      Int      @default(1)
  taxableValue Decimal? @map("taxable_value") @db.Decimal(14, 2)
  cgst         Decimal? @db.Decimal(14, 2)
  sgst         Decimal? @db.Decimal(14, 2)
  createdAt    DateTime @default(now()) @map("created_at")

  project   Project @relation(fields: [projectId], references: [id])
  lineItems QuoteLineItem[]
  snapshots StructuralSnapshot[]

  @@index([projectId, status])
  @@map("quotes")
}

model StructuralSnapshot {
  id           String   @id @default(uuid())
  orgId        String   @map("org_id")
  quoteId      String   @map("quote_id")
  snapshotJson Json     @map("snapshot_json")
  createdAt    DateTime @default(now()) @map("created_at")

  quote Quote @relation(fields: [quoteId], references: [id])

  @@map("structural_snapshots")
}

model OptimizationRun {
  id           String    @id @default(uuid())
  orgId        String    @map("org_id")
  projectId    String    @map("project_id")
  status       String    @default("pending") @db.VarChar(20)
  algorithm    String    @default("guillotine") @db.VarChar(20)
  kerfMm       Decimal   @default(3) @map("kerf_mm") @db.Decimal(5, 2)
  wastePct     Decimal?  @map("waste_pct") @db.Decimal(5, 2)
  startedAt    DateTime? @map("started_at")
  completedAt  DateTime? @map("completed_at")
  errorMessage String?   @map("error_message") @db.Text

  layoutItems SheetLayoutItem[]

  @@index([orgId, projectId])
  @@index([status])
  @@map("optimization_runs")
}

model SheetLayoutItem {
  id                String  @id @default(uuid())
  optimizationRunId String  @map("optimization_run_id")
  sheetIndex        Int     @map("sheet_index")
  panelId           String  @map("panel_id")
  xMm               Decimal @map("x_mm") @db.Decimal(10, 2)
  yMm               Decimal @map("y_mm") @db.Decimal(10, 2)
  rotated           Boolean @default(false)

  run OptimizationRun @relation(fields: [optimizationRunId], references: [id])

  @@index([optimizationRunId])
  @@map("sheet_layout_items")
}

model AuditLedger {
  id        String   @id @default(uuid())
  orgId     String?  @map("org_id")
  userId    String?  @map("user_id")
  action    String   @db.VarChar(100)
  entity    String   @db.VarChar(50)
  entityId  String?  @map("entity_id")
  payload   Json?
  createdAt DateTime @default(now()) @map("created_at")

  @@index([orgId, createdAt])
  @@map("audit_ledger")
}
```

---

## 4. Relationships Diagram

```
organizations ──1:N── organization_members ──N:1── users
organizations ──1:N── projects
organizations ──1:N── materials ──N:1── global_materials
organizations ──1:N── material_inventory
organizations ──1:N── rule_registries
organizations ──1:N── quotes (via projects)
organizations ──1:N── optimization_runs

projects ──1:N── spatial_nodes (self-referential parent_id)
spatial_nodes ──1:N── panels (where node_type = 'module')
panels ──N:1── materials

projects ──1:N── quotes
quotes ──1:N── quote_line_items
quotes ──1:N── structural_snapshots (append-only)

optimization_runs ──1:N── sheet_layout_items ──N:1── panels
optimization_runs ──1:N── cutlist_items
optimization_runs ──1:1── cnc_metadata
```

---

## 5. Indexes Strategy

| Table | Index | Purpose |
|-------|-------|---------|
| spatial_nodes | (org_id, project_id) | Tree fetch |
| spatial_nodes | (parent_id) | Child lookup |
| spatial_nodes | (node_type) | Filter by type |
| panels | (module_id) | Panel list per module |
| panels | (org_id) | Tenant queries |
| projects | (org_id, quote_status) | Dashboard filters |
| quotes | (project_id, status) | Active quote lookup |
| optimization_runs | (status) | Worker polling |
| background_jobs | (status, scheduled_at) | Job claim |
| audit_ledger | (org_id, created_at DESC) | Audit queries |
| organization_members | (org_id, user_id) UNIQUE | Membership lookup |
| portal_tokens | (token_hash) UNIQUE | Portal access |

---

## 6. Constraints

| Constraint | Table | Rule |
|------------|-------|------|
| FK org_id | All tenant tables | REFERENCES organizations(id) |
| Module attachment | spatial_nodes | App-layer: node_type='module' requires attachment_ref_v3 |
| Material on panel | panels | App-layer: material_id required before validation |
| Quote status enum | quotes | CHECK or app-layer enum validation |
| Immutable snapshot | structural_snapshots | No UPDATE/DELETE in repository |
| Unique slug | organizations | UNIQUE(slug) |
| Unique membership | organization_members | UNIQUE(org_id, user_id) |

---

## 7. Lookup Tables

| Table | Values |
|-------|--------|
| `roles` (system) | Owner, Admin, Designer, Viewer |
| `role_permissions` | 19 permission codes from FRD |
| `subscription_plans` | free, starter, professional, enterprise |
| `spatial_node_types` | building, floor, room, wall, module *(enum in code)* |
| `quote_statuses` | draft, pending_review, approved, sent_to_factory |
| `optimization_statuses` | pending, processing, completed, failed |
| `job_types` | nesting_optimization, structural_snapshot, webhook_dispatch, gdpr_erasure, dunning_check |

---

## 8. Soft Delete Strategy

| Table | Soft Delete | Hard Delete |
|-------|-------------|-------------|
| organizations | deleted_at + 30-day grace | GDPR job after grace |
| projects | deleted_at | Cascade spatial_nodes after grace |
| users | deleted_at | Anonymize PII |
| spatial_nodes | No — hard delete with cascade | On user delete node |
| structural_snapshots | Never | Never |
| audit_ledger | Never | Never (7-year retention) |

---

## 9. Migration Strategy

### 9.1 Phase 0 Migrations (Sprint 1-2)

1. `001_initial_auth` — users, organizations, roles, permissions, members
2. `002_subscription_plans` — plans, subscriptions
3. `003_spatial_core` — projects, spatial_nodes
4. `004_materials` — global_materials, materials, material_inventory
5. `005_rules` — rule_registries, global_rule_catalog, hardware_catalog
6. `006_panels` — panels
7. `007_quotes` — quotes, line_items, snapshots, revision_logs
8. `008_manufacturing` — optimization_runs, sheet_layout_items, cutlist, cnc
9. `009_integrations` — api_keys, webhooks, portal_tokens
10. `010_audit` — audit_ledger, bom_audit_logs

### 9.2 Legacy Migration (Post-MVP)

- Script: legacy module_mapping → spatial_nodes (Q-003)
- Script: seed 17 missing rule types (Q-028)
- Validation: panel dimension parity ±0.5mm vs legacy

### 9.3 Prisma Workflow

```bash
npx prisma migrate dev --name <migration_name>   # Development
npx prisma migrate deploy                       # CI/CD Production
npx prisma db seed                              # Seed roles, permissions, plans
```

---

## 10. Data Retention

| Data Type | Retention | Mechanism |
|-----------|-----------|-----------|
| Active project data | Subscription + 30 days | Soft delete → hard delete job |
| Audit ledger | 7 years minimum | No delete policy |
| Structural snapshots | Indefinite | Append-only |
| Background job logs | 90 days | Scheduled cleanup cron |
| Portal OTP attempts | 24 hours | TTL cleanup |
| Refresh tokens | 7 days | Expiry + revocation |
| Export artifacts (S3) | 24h signed URL; 90d storage | S3 lifecycle policy |
| GDPR export archives | 30 days | Auto-delete post-download |

---

## 11. MySQL-Specific Adaptations (from TDD PostgreSQL)

| TDD Feature | PostgreSQL | MySQL 8+ Adaptation |
|-------------|------------|---------------------|
| JSONB | JSONB | `JSON` column type |
| RLS | Row-Level Security | Prisma middleware + repository scoping |
| SKIP LOCKED | Native | `FOR UPDATE SKIP LOCKED` supported in 8.0+ |
| gen_random_uuid() | Built-in | Application-level UUID (Prisma @default(uuid())) |
| Partial indexes | Supported | Functional indexes limited; use composite indexes |
| jsonb_matches_schema | pg_jsonschema | App-layer Zod/AJV validation before insert |

---

*End of Phase 3 — Database Planning*
