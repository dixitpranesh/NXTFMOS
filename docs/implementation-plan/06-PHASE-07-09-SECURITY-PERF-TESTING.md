# Phases 7, 8 & 9 — Security, Performance, and Testing

## FMOS Implementation Plan

---

# PART A — SECURITY PLANNING (Phase 7)

## 1. Authentication Strategy

| Aspect | Implementation |
|--------|----------------|
| Password hash | Argon2id (OWASP recommended params) |
| Access token | JWT, RS256, 15-minute TTL |
| Refresh token | Opaque token, HttpOnly/Secure/SameSite=Strict cookie, 7-day TTL, rotated on use |
| Token payload | `{ sub, orgId, permissions[], isSuperUser, iat, exp }` |
| Password policy | Min 8 alphanumeric (REQ-IAM-001) |
| Account lockout | 5 failed attempts → 15-min lock (user_lockouts table) |
| Super-user | `is_super_user` flag bypasses tenant RBAC only |

## 2. Authorization Strategy

```
Request → JWT verified → orgId extracted → permission checked against route metadata
Portal routes → token hash lookup (no JWT)
API key routes → key scope validation
Platform routes → isSuperUser required
```

## 3. RBAC Matrix

Full 19-permission × 4-role matrix per FRD §3.3. Implemented as:

```typescript
// packages/shared-constants/permissions.ts
export const ROLE_PERMISSIONS: Record<RoleName, PermissionCode[]> = {
  Owner: [/* all 19 + billing.manage */],
  Admin: [/* 18 — no billing.manage */],
  Designer: [/* 12 create/read/run permissions */],
  Viewer: ['projects.read', 'modules.read', 'templates.read'],
};
```

## 4. Encryption

| Data | Method |
|------|--------|
| Passwords | Argon2id |
| PII (email, phone) | AES-256-GCM at rest; key from env/KMS |
| Portal tokens | SHA-256 hash stored; raw in URL only |
| API key secrets | SHA-256 hash; prefix visible |
| Refresh tokens | SHA-256 hash stored |
| Webhook payloads | HMAC-SHA256 signature |
| TLS | 1.2+ everywhere |

## 5. API Security

| Control | Implementation |
|---------|----------------|
| SQL injection | Prisma parameterized queries only |
| XSS | React escaping; CSP headers |
| CSRF | SameSite=Strict cookies; no cookie auth on mutations without token |
| Input validation | Zod on all endpoints |
| Rate limiting | Redis: auth 10/min, OTP 5/15min, API 100/min |
| Security headers | Helmet.js: HSTS, X-Frame-Options, CSP |
| CORS | Whitelist frontend origin only |
| File upload | Type validation, size limit, virus scan (P2) |

## 6. Audit Logging

| Event | Logged Fields |
|-------|---------------|
| Login/logout | userId, IP, success/fail |
| Quote transition | orgId, quoteId, from→to, actorId |
| Super-user action | action, target, actorId |
| BOM discrepancy | orgId, projectId, previewHash, serverHash |
| Cross-tenant attempt | requestedOrgId, actualOrgId, userId |
| GDPR erasure | orgId, actorId, timestamp |

## 7. OWASP Top 10 Compliance

| Risk | Mitigation |
|------|------------|
| A01 Broken Access Control | RBAC + tenant middleware + integration tests |
| A02 Cryptographic Failures | Argon2id, AES-256, TLS |
| A03 Injection | Prisma ORM, Zod validation |
| A04 Insecure Design | Edit lock, state machine, authoritative server |
| A05 Security Misconfiguration | Helmet, env validation, no default secrets |
| A06 Vulnerable Components | Dependabot, npm audit in CI |
| A07 Auth Failures | Rate limit, lockout, short JWT |
| A08 Data Integrity | HMAC webhooks, idempotency keys |
| A09 Logging Failures | Audit ledger, structured logs |
| A10 SSRF | Webhook URL validation, no internal IP |

---

# PART B — PERFORMANCE PLANNING (Phase 8)

## 1. Caching Strategy

| Cache | Store | TTL | Invalidation |
|-------|-------|-----|--------------|
| Spatial tree | Redis | 30s | On node mutation |
| Plan tier limits | Redis | 5min | On subscription change |
| Material catalog | Redis | 10min | On material CRUD |
| Rule registry | Redis | 10min | On rule update |
| JWT permissions | In-memory | Token TTL | On role change (force refresh) |
| Static assets | CDN | 1 year | Hash-based filename |

## 2. Frontend Performance

| Technique | Application |
|-----------|-------------|
| Code splitting | Lazy routes, lazy 3D viewport |
| Tree shaking | Vite production build |
| Virtualization | react-window for panel lists >100 items |
| Debounced save | 500ms debounce on canvas edits |
| Web Worker | Client BOM preview calculation (optional) |
| Image optimization | SVG for icons; compressed PNG exports |
| Query staleTime | 30s for tree; 0 for optimization status |

## 3. Backend Performance

| Technique | Application |
|-----------|-------------|
| Connection pooling | Prisma pool: min 5, max 20 per instance |
| Optimized queries | Select specific fields; avoid N+1 with include |
| Recursive CTE | Spatial tree in single query |
| Pagination | Cursor-based; never offset on large tables |
| Background jobs | Nesting never in request thread |
| Index coverage | All FK columns indexed |

## 4. NFR Targets

| Metric | Target | Verification |
|--------|--------|--------------|
| 2D/3D sync | ≤200ms p95 | Frontend perf test |
| Quote validation | ≤3s p95 (500 modules) | k6 load test |
| Nesting (200 panels) | ≤60s background | Worker benchmark |
| API reads | ≤500ms p95 | k6 |
| Concurrent users/tenant | ≥50 | Load test |

## 5. Scalability Strategy

| Component | Scaling |
|-----------|---------|
| API servers | Horizontal; stateless |
| Workers | Horizontal; BullMQ concurrency |
| MySQL | Read replica for reports (P2); primary for writes |
| Redis | Sentinel/cluster for HA |
| S3 | Unlimited; prefix per org |

## 6. CDN Usage

- React SPA static files via CloudFront/Cloudflare
- Exported floor plans and CNC files via signed S3 URLs (not CDN cached)

---

# PART C — TESTING STRATEGY (Phase 9)

## 1. Test Pyramid

```
        ╱ E2E (Playwright) ╲         ~10% — critical paths
       ╱ Integration Tests  ╲        ~20% — API + DB
      ╱   Component Tests   ╲      ~30% — React Testing Library
     ╱      Unit Tests        ╲    ~40% — Services, algorithms
```

## 2. Unit Tests

| Area | Framework | Coverage Target |
|------|-----------|-----------------|
| Panel generation algorithm | Vitest | 100% — ±0.5mm cases |
| Guillotine nesting | Vitest | 90% |
| BOM calculations | Vitest | 100% — GST, margin, waste |
| Quote state machine | Vitest | 100% — all transitions |
| RBAC permission check | Vitest | 100% — all 19 permissions |
| Zod schemas | Vitest | 100% |
| Material resolver | Vitest | 90% |

## 3. Integration Tests

| Test | Framework | Scope |
|------|-----------|-------|
| Auth flow | Supertest + Vitest | Register → login → refresh → logout |
| Tenant isolation | Supertest | Cross-org_id query returns 404 |
| Spatial CRUD | Supertest + test DB | Create tree, update, delete cascade |
| Quote lifecycle | Supertest | Full state machine + edit lock |
| Panel generation | Supertest | Module save → panels created |
| Optimization job | Supertest + BullMQ | Enqueue → worker → status complete |

## 4. API Tests

- Contract tests against OpenAPI spec (schemathesis or Dredd)
- All endpoints: happy path + auth failure + RBAC failure + validation failure

## 5. Component Tests

| Component | Tests |
|-----------|-------|
| PermissionGate | Renders/hides based on permission |
| QuotePanel | Disables invalid transitions |
| Canvas2D | Snap behavior, wall drawing |
| LoginForm | Validation messages |

## 6. E2E Tests (Playwright)

| Flow | Priority |
|------|----------|
| Register → create project → draw wall → place module | P1 |
| Validate → generate quote → approve → optimize → export | P1 |
| Portal token → OTP → approve quote | P1 |
| Admin: create rule → apply to module | P1 |
| Cross-tenant access attempt blocked | P1 |
| Post-approval edit blocked | P1 |

## 7. Performance Tests

| Test | Tool | Target |
|------|------|--------|
| API load | k6 | 50 concurrent users, p95 <500ms |
| Nesting throughput | k6 + worker | 200 panels <60s |
| Canvas sync | Playwright perf | 100 edits <200ms each |

## 8. Security Tests

| Test | Method |
|------|--------|
| OWASP ZAP scan | CI weekly |
| Cross-tenant penetration | Custom integration suite |
| OTP brute force | Rate limit verification |
| JWT tampering | Rejected 401 |

## 9. Acceptance Tests

Mapped to FRD acceptance criteria AC-F001-01 through AC-F009-01.

## 10. Test Data Strategy

| Environment | Data |
|-------------|------|
| Unit | Factory functions (faker) |
| Integration | Docker MySQL + seed script |
| E2E | Dedicated seed: org, project, rules, materials |
| Performance | Generated projects with 500 modules |

## 11. CI/CD Automation

```yaml
# .github/workflows/ci.yml
on: [push, pull_request]
jobs:
  lint: ESLint + Prettier
  unit: Vitest (packages + apps)
  integration: Vitest + Docker MySQL + Redis
  e2e: Playwright (on staging deploy)
  security: npm audit + OWASP ZAP (weekly)
  migrate: prisma migrate deploy (staging)
```

---

*End of Phases 7, 8 & 9*
