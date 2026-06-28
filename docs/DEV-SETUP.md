# FMOS — Phase 0 Development Guide

## Prerequisites

- Node.js 20+
- Docker Desktop (for MySQL, Redis, MinIO)
- npm 10+

## Quick Start

### 1. Start infrastructure

```bash
docker compose -f infrastructure/docker/docker-compose.yml up -d
```

### 2. Configure environment

```bash
npx tsx scripts/generate-jwt-keys.ts
```

Or copy `.env.example` to `.env` and set JWT keys manually.

### 3. Install dependencies

```bash
npm install
```

### 4. Database setup

```bash
npx prisma generate
npx prisma migrate dev
npm run db:seed
```

### 5. Run development servers

```bash
npm run dev
```

- **API:** http://localhost:3001
- **Web:** http://localhost:5173
- **MinIO Console:** http://localhost:9001

## Phase 0 Scope

This phase delivers:

- Monorepo (Turborepo + npm workspaces)
- Authentication (register, login, refresh, logout)
- Multi-tenant organization management
- RBAC with 19 permissions across 4 roles
- React app shell with auth flows
- Docker Compose dev environment
- CI/CD pipeline

## API Endpoints

| Method | Path | Auth | Permission |
|--------|------|------|------------|
| POST | /v1/auth/register | Public | — |
| POST | /v1/auth/login | Public | — |
| POST | /v1/auth/refresh | Cookie | — |
| POST | /v1/auth/logout | Bearer | — |
| POST | /v1/auth/forgot-password | Public | — |
| POST | /v1/auth/accept-invite | Public | — |
| GET | /v1/organizations/current | Bearer | Member |
| PATCH | /v1/organizations/current | Bearer | org.manage |
| GET | /v1/organizations/current/members | Bearer | org.manage |
| POST | /v1/organizations/current/members/invite | Bearer | org.invite |
| DELETE | /v1/organizations/current/members/:userId | Bearer | org.remove_members |
| GET | /v1/organizations/roles | Bearer | Member |
| GET | /health | Public | — |

## Known Gaps (Documented)

- **GAP-02:** Subscription tier limit numbers are placeholders pending product sign-off
- **GAP-06:** Email delivery for invites/password reset deferred to Phase 3
- **GAP-07:** Payment provider integration deferred; billing is skeleton only
