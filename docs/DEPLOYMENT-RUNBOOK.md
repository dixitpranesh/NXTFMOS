# FMOS Production Deployment Runbook

Phase 6 deliverable — localhost-first MVP with minimal changes for staging/production.

## 1. Prerequisites

| Component | Version |
|-----------|---------|
| Node.js | ≥ 20 |
| MySQL | 8+ |
| Redis | 7+ |
| S3-compatible storage | MinIO (dev) / AWS S3 (prod) |

## 2. Environment Variables

Copy `.env.example` to `.env` and configure:

| Variable | Required | Notes |
|----------|----------|-------|
| `DATABASE_URL` | Yes | MySQL connection string |
| `REDIS_URL` | Yes | BullMQ + cache |
| `JWT_PRIVATE_KEY` / `JWT_PUBLIC_KEY` | Yes | RS256 key pair |
| `COOKIE_SECRET` | Yes | ≥ 32 characters |
| `CORS_ORIGIN` | Yes | Frontend origin |
| `WEB_URL` | Yes | Public web URL |
| `STORAGE_PATH` | Dev | Local file storage |
| `NODE_ENV` | Yes | `production` in prod |

Generate JWT keys: `npx tsx scripts/generate-jwt-keys.ts`

## 3. Database Migration

```bash
npx prisma migrate deploy
npx prisma generate
npm run db:seed   # first deploy only
```

## 4. Build & Start

```bash
npm ci
npm run build
NODE_ENV=production node apps/api/dist/server.js
# Serve apps/web/dist via nginx or static host on port 443
```

## 5. Health Checks

- API: `GET /health` → `{ status: "ok" }`
- DB: Prisma connectivity on startup
- Redis: Required for nesting queue in production (`NESTING_QUEUE_INLINE` must not be set)

## 6. Security Checklist (Pre-Go-Live)

- [ ] TLS 1.2+ terminated at reverse proxy
- [ ] Helmet CSP/HSTS enabled (`NODE_ENV=production`)
- [ ] Webhook URLs cannot target private IPs
- [ ] Auth rate limits active (10/min login)
- [ ] Secrets not committed to git
- [ ] `npm audit --audit-level=high` passes

## 7. Rollback

1. Stop API processes
2. `npx prisma migrate resolve --rolled-back <migration>` if schema rollback needed
3. Redeploy previous artifact tag
4. Verify `/health` and smoke E2E tests

## 8. Monitoring (Recommended)

- Structured logs with `X-Correlation-Id`
- Audit ledger for quote transitions and super-user actions
- BullMQ queue depth for nesting jobs

---

*Aligned with Phase 6 Implementation Roadmap — Sprint 22.*
