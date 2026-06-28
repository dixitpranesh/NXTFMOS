# Phases 5 & 6 — Frontend and Backend Planning

## FMOS Implementation Plan

---

# PART A — FRONTEND PLANNING (Phase 5)

## 1. Application Routes

| Route | Page | Layout | Auth |
|-------|------|--------|------|
| `/login` | LoginPage | AuthLayout | Public |
| `/register` | RegisterPage | AuthLayout | Public |
| `/forgot-password` | ForgotPasswordPage | AuthLayout | Public |
| `/dashboard` | DashboardPage | AppLayout | Required |
| `/projects` | ProjectListPage | AppLayout | Required |
| `/projects/new` | ProjectCreatePage | AppLayout | projects.create |
| `/projects/:id/settings` | ProjectSettingsPage | AppLayout | projects.update |
| `/workspace/:projectId` | WorkspacePage | WorkspaceLayout | projects.read |
| `/admin/rules` | RuleManagerPage | AppLayout | rules.manage |
| `/admin/materials` | MaterialsPage | AppLayout | materials.manage |
| `/admin/hardware` | HardwarePage | AppLayout | rules.manage |
| `/admin/inventory` | InventoryPage | AppLayout | materials.manage |
| `/admin/billing-matrices` | BillingMatricesPage | AppLayout | rules.manage |
| `/templates` | TemplatesPage | AppLayout | templates.read |
| `/settings/org` | OrgSettingsPage | SettingsLayout | org.manage |
| `/settings/members` | MembersPage | SettingsLayout | org.invite |
| `/settings/billing` | BillingPage | SettingsLayout | billing.manage |
| `/settings/integrations` | IntegrationsPage | SettingsLayout | org.manage |
| `/settings/data-export` | DataExportPage | SettingsLayout | billing.manage |
| `/portal/:token` | PortalPage | PortalLayout | Token |
| `/platform/admin` | PlatformAdminPage | PlatformLayout | is_super_user |

## 2. Layouts

| Layout | Purpose | Components |
|--------|---------|------------|
| AuthLayout | Login/register | Centered card, logo, footer |
| AppLayout | Standard pages | TopNav, SideNav, Breadcrumbs, `<Outlet>` |
| WorkspaceLayout | S-006e design interface | Full-viewport, collapsible sidebars, no breadcrumbs |
| SettingsLayout | Org settings | Settings sidebar + content |
| PortalLayout | S-008 external | Minimal header, no app nav |
| PlatformLayout | Super-user | Admin nav |

## 3. State Management Strategy

| Store | Library | Scope | Data |
|-------|---------|-------|------|
| Server state | TanStack Query | API data | Projects, tree, BOM, quotes, optimization |
| Auth state | Zustand + Context | Global | user, org, permissions |
| Canvas state | Zustand | Workspace | 2D/3D geometry, selection, pending edits |
| UI state | Zustand | Global | Sidebar toggles, active panel, theme |
| Form state | React Hook Form | Local | All forms with Zod resolver |

## 4. Reusable Component Library

### 4.1 Shared Components

| Component | Purpose |
|-----------|---------|
| `PermissionGate` | Hide children if permission missing |
| `DataTable` | MUI table with sort, filter, pagination |
| `ConfirmDialog` | Destructive action confirmation |
| `LoadingOverlay` | Full-panel loading |
| `ErrorBoundary` | Feature-level error catch |
| `EmptyState` | No data placeholder |
| `StatusBadge` | Quote/optimization status chips |
| `Toast` | Notifications (sonner or MUI snackbar) |
| `FileDownloadButton` | Signed URL download |
| `JsonEditor` | Rule JSON editing with schema validation |

### 4.2 Workspace Components (S-006e)

| Component | Library | Responsibility |
|-----------|---------|----------------|
| `Canvas2D` | Konva + react-konva | Wall drawing, snapping, module placement |
| `Viewport3D` | Three.js + R3F | 3D render, exploded view |
| `SpatialSyncBridge` | Custom | 2D↔3D optimistic sync + server save |
| `ToolbarPanel` | Tailwind + MUI | Draw tools, view toggles |
| `HierarchyTree` | MUI TreeView | Spatial node tree |
| `PropertiesPanel` | React Hook Form | Node dimension editor |
| `PanelInspector` | DataTable | Generated panels list |
| `RuleWarningsPanel` | List | Client diagnostic warnings |
| `BOMPreviewPanel` | DataTable | Non-authoritative BOM preview |
| `QuotePanel` | Custom | State machine actions |
| `ManufacturingPanel` | Custom | Optimize, poll, export |

### 4.3 Canvas Architecture

```
Canvas2D ──onEdit──> SpatialSyncBridge ──optimistic──> Viewport3D
                          │
                          └──debounce 500ms──> PATCH /nodes/:id
                                                    │
                                              Server response
                                                    │
                                              Authoritative update
                                              both Canvas2D + Viewport3D
```

## 5. Custom Hooks

| Hook | Purpose |
|------|---------|
| `useAuth` | Login state, permissions check |
| `usePermission(code)` | Boolean permission check |
| `useProject(projectId)` | TanStack Query project fetch |
| `useSpatialTree(projectId)` | Tree fetch + cache invalidation |
| `useSpatialSync` | 2D/3D sync bridge instance |
| `useQuoteTransition` | Mutation with idempotency key |
| `useOptimizationStatus(runId)` | Polling + SSE fallback |
| `useSSE(projectId)` | EventSource subscription |
| `useDebounceSave` | Debounced server save |

## 6. Forms & Validation

All forms use React Hook Form + Zod schemas from `packages/shared-validation`.

| Form | Key Validations |
|------|-----------------|
| LoginForm | email, password ≥8 alphanumeric |
| ProjectForm | name required, max 255 |
| NodePropertiesForm | geometry schema per nodeType; attachmentRefV3 if module |
| RuleEditorForm | manufacturingRuleJson schema |
| MaterialForm | name, rate decimal |
| InviteMemberForm | email, roleId |
| PortalOTPForm | otp 6 digits |
| BillingCheckoutForm | planId |

## 7. Error, Loading & Offline States

| State | Implementation |
|-------|----------------|
| Loading | Skeleton screens (MUI); Query `isLoading` |
| Error | ErrorBoundary + retry button; toast for API errors |
| Empty | EmptyState component with action CTA |
| Offline | `navigator.onLine` listener; banner + queue edits locally *(P3 — document as future)* |
| Optimistic failure | Rollback canvas state on 409/422 |

## 8. Accessibility (WCAG 2.1 AA)

| Requirement | Implementation |
|-------------|----------------|
| Keyboard navigation | All toolbar actions keyboard accessible |
| Focus management | Dialog focus trap; canvas focus ring |
| ARIA labels | Canvas tools, status badges |
| Color contrast | Tailwind palette audit ≥4.5:1 |
| Screen reader | Live regions for validation warnings, job completion |

## 9. Responsive Strategy

| Breakpoint | Layout |
|------------|--------|
| ≥1280px | Full workspace: 2D + 3D side-by-side |
| 768–1279px | Tabbed 2D/3D toggle |
| 320–767px | Read-only project view; design editing disabled with message |

**Note:** Full CAD editing requires ≥768px per NFR-USA-001.

## 10. Code Splitting

```typescript
// Lazy load heavy modules
const WorkspacePage = lazy(() => import('./features/workspace/pages/WorkspacePage'));
const Viewport3D = lazy(() => import('./features/workspace/components/Viewport3D'));
const RuleManagerPage = lazy(() => import('./features/admin/rules/pages/RuleManagerPage'));
const PortalPage = lazy(() => import('./features/portal/pages/PortalPage'));
```

---

# PART B — BACKEND PLANNING (Phase 6)

## 1. Layer Architecture

```
Route → Controller → Service → Repository → Prisma → MySQL
         ↓              ↓
      Schema         Domain Logic
     Validation      Job Producer
```

## 2. Controllers (Fastify Route Handlers)

| Controller | Routes | Responsibility |
|------------|--------|----------------|
| AuthController | /auth/* | HTTP handling only |
| OrgController | /organizations/* | Member management |
| ProjectController | /projects/* | Project CRUD |
| SpatialController | /projects/:id/tree, /nodes/* | Spatial CRUD |
| RuleController | /admin/rules/*, /validate | Rule management |
| MaterialController | /materials/*, /inventory/* | Materials |
| BOMController | /projects/:id/bom | BOM retrieval |
| QuoteController | /quotes/* | State machine |
| ManufacturingController | /optimize, /export | Job enqueue |
| PortalController | /portal/* | Token + OTP |
| BillingController | /billing/* | Subscriptions |
| IntegrationController | /api-keys, /webhooks | Integrations |
| PlatformController | /platform/* | Super-user |
| SSEController | /projects/:id/events | Event stream |

## 3. Services

| Service | Key Methods | Business Logic |
|---------|-------------|----------------|
| AuthService | register, login, refresh, hashPassword | Argon2id, JWT |
| TenantService | getCurrentOrg, updateBranding, inviteMember | BR-001, BR-008 |
| CapacityService | checkLimit(resource, orgId) | Plan tier matrix |
| SpatialService | getTree, createNode, updateNode, deleteNode | Hierarchy, edit lock |
| RuleEngineService | evaluate(projectId), validateJson | Authoritative rules Q-010 |
| PanelService | generatePanels(moduleId) | F-001 pipeline |
| MaterialResolverService | resolve(materialId, orgId) | Three-tier hierarchy |
| BOMService | generate(projectId), computeTax | BR-054, GST formulas |
| QuoteService | transition(quoteId, status, actor) | State machine, snapshot |
| NestingService | enqueue(projectId, options) | BullMQ producer |
| CNCExportService | export(runId, type) | Boring validation |
| PortalService | validateToken, sendOtp, approve | OTP rate limit |
| BillingService | createCheckout, handleWebhook | Payment integration |
| WebhookService | dispatch(event, orgId) | HMAC signing |
| GDPRService | exportOrg, eraseOrg | Cascade + audit |
| AuditService | log(action, entity, payload) | Immutable ledger |

## 4. Repositories

| Repository | Entity | Notes |
|------------|--------|-------|
| UserRepository | users | |
| OrgRepository | organizations | Soft delete |
| MemberRepository | organization_members | |
| ProjectRepository | projects | org_id scoped |
| SpatialRepository | spatial_nodes | Tree queries, recursive CTE |
| PanelRepository | panels | Bulk upsert on regen |
| MaterialRepository | materials, global_materials | |
| InventoryRepository | material_inventory | Q-001 |
| RuleRepository | rule_registries | |
| QuoteRepository | quotes, line_items | |
| SnapshotRepository | structural_snapshots | Insert-only |
| OptimizationRepository | optimization_runs, layout_items | |
| AuditRepository | audit_ledger | Insert-only |

**Base Repository Pattern:**
```typescript
abstract class TenantScopedRepository {
  constructor(protected prisma: PrismaClient, protected orgId: string) {}
  // All queries auto-inject orgId
}
```

## 5. Middleware Stack

| Middleware | Order | Purpose |
|------------|-------|---------|
| correlationId | 1 | Request tracing |
| errorHandler | 2 | RFC 7807 |
| authenticate | 3 | JWT validation |
| tenantContext | 4 | Inject orgId from membership |
| authorize(permission) | 5 | RBAC check |
| editLockGuard | 6 | BR-011 on spatial/quote routes |
| capacityCheck(resource) | 7 | BR-008 on create routes |
| rateLimiter | 8 | Redis sliding window |
| validateSchema(Zod) | 9 | Request body validation |

## 6. Background Job Processors

| Processor | Queue | Timeout | Logic |
|-----------|-------|---------|-------|
| nestingProcessor | `nesting` | 120s | Guillotine algorithm, persist layouts |
| snapshotProcessor | `snapshot` | 30s | Build immutable JSON |
| webhookProcessor | `webhook` | 15s | HMAC POST with retries |
| dunningProcessor | `dunning` | 60s | Check overdue invoices |
| gdprProcessor | `gdpr` | 300s | Cascade delete |
| exportProcessor | `export` | 120s | GDPR data export to S3 |

## 7. Notification Services

| Service | Provider | Use Cases |
|---------|----------|-----------|
| EmailService | SendGrid/SES | Invites, OTP, dunning |
| SMSService | Twilio/MSG91 | OTP for portal |
| SSEService | Redis pub/sub | Real-time project events |

## 8. File Storage Abstraction

```typescript
interface StorageProvider {
  upload(key: string, buffer: Buffer, contentType: string): Promise<string>;
  getSignedUrl(key: string, expiresInSeconds: number): Promise<string>;
  delete(key: string): Promise<void>;
}
// Implementations: S3StorageProvider, LocalStorageProvider (dev)
```

**Key pattern:** `{orgId}/{type}/{entityId}/{filename}`

## 9. Configuration Management

```typescript
// config/env.ts — Zod validated
const envSchema = z.object({
  NODE_ENV: z.enum(['development', 'staging', 'production']),
  DATABASE_URL: z.string(),
  REDIS_URL: z.string(),
  JWT_SECRET: z.string().min(32),
  JWT_ACCESS_TTL: z.string().default('15m'),
  S3_BUCKET: z.string(),
  PAYMENT_PROVIDER_KEY: z.string(),
  // ...
});
```

## 10. Error Handling Strategy

| Error Type | HTTP Status | Handler |
|------------|-------------|---------|
| ZodError | 400 | Validation problem detail |
| UnauthorizedError | 401 | Auth problem detail |
| ForbiddenError | 403 | RBAC problem detail |
| NotFoundError | 404 | Generic not found |
| ConflictError | 409 | Version conflict |
| BusinessRuleError | 422 | Rule violation with code |
| EditLockedError | 423 | BR-011 message |
| Prisma P2002 | 409 | Unique constraint |

---

*End of Phases 5 & 6 — Frontend and Backend Planning*
