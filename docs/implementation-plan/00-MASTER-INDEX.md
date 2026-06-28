# FMOS Master Implementation Plan

## Next Gen Furniture Manufacturing Operating System

| Field | Value |
|-------|-------|
| **Version** | 1.0 |
| **Date** | June 28, 2026 |
| **Status** | Master Blueprint — Pre-Development |
| **Target Stack** | React + Node.js (Fastify) + MySQL 8+ + Prisma + Redis |
| **Source Documents** | PRD, FRD v1.0, SRS v1.0, TDD v1.0 |

---

## Purpose

This implementation plan is the **master blueprint** for rebuilding FMOS. It enables multiple development teams to work in parallel while maintaining architectural consistency. **No code is included** — this is planning only.

---

## Document Index

| # | Document | Phases Covered | Primary Audience |
|---|----------|----------------|------------------|
| 01 | [Documentation Analysis & Domain Model](./01-PHASE-01-DOCUMENTATION-ANALYSIS.md) | Phase 1 | PM, Architects, Leads |
| 02 | [Architecture & Module Breakdown](./02-PHASE-02-ARCHITECTURE-ANALYSIS.md) | Phase 2 | Architects, Tech Leads |
| 03 | [Database Planning](./03-PHASE-03-DATABASE-PLANNING.md) | Phase 3 | DB Architects, Backend |
| 04 | [API Planning](./04-PHASE-04-API-PLANNING.md) | Phase 4 | Backend, Integration |
| 05 | [Frontend & Backend Planning](./05-PHASE-05-06-FRONTEND-BACKEND-PLANNING.md) | Phases 5 & 6 | Frontend + Backend Teams |
| 06 | [Security, Performance & Testing](./06-PHASE-07-09-SECURITY-PERF-TESTING.md) | Phases 7, 8 & 9 | Security, QA, All Engineering |
| 07 | [Implementation Roadmap](./07-PHASE-10-IMPLEMENTATION-ROADMAP.md) | Phase 10 | PM, Engineering Managers |
| 08 | [Sprint Planning (22 Sprints)](./08-PHASE-11-SPRINT-PLANNING.md) | Phase 11 | Scrum Masters, Teams |
| 09 | [Development Priority Matrix](./09-PHASE-12-PRIORITY-MATRIX.md) | Phase 12 | PM, Product |
| 10 | [Risk Assessment](./10-PHASE-13-RISK-ASSESSMENT.md) | Phase 13 | Leadership, Architects |
| 11 | [Gap Analysis](./11-PHASE-14-GAP-ANALYSIS.md) | Phase 14 | All Stakeholders |
| 12 | [Requirement Traceability Matrix](./12-TRACEABILITY-MATRIX.md) | Cross-cutting | QA, Architects |

---

## Stack Decision Summary (User Stack vs. TDD)

| Area | TDD v1.0 | **Approved Implementation Stack** | Resolution |
|------|----------|-----------------------------------|------------|
| Database | PostgreSQL + RLS | **MySQL 8+** | App-layer tenant isolation via Prisma middleware; no DB RLS |
| Backend Framework | NestJS or FastAPI | **Node.js + Fastify** | Fastify for performance; modular monolith structure |
| ORM | Not specified | **Prisma** | Migrations, type-safe queries, middleware for org_id |
| Job Queue | pg-boss (PostgreSQL) | **BullMQ + Redis** | MySQL-compatible; Redis already required |
| Nesting ILP | Python OR-Tools sidecar | **Guillotine in Node (MVP); ILP deferred to Phase 2** | Documented assumption — see Gap Analysis |
| Real-time | SSE | **SSE (primary); WebSocket optional P3** | SRS REQ-API-003 specifies SSE |
| Navigation | Route-less workspace | **React Router + workspace shell** | Routes for auth/portal/admin; single-workspace for S-006e |
| Payment | Stripe/Razorpay TBD | **Razorpay (India MVP) + Stripe (international P2)** | Stakeholder decision required |
| 2D Canvas | Konva vs Fabric TBD | **Konva.js + react-konva** | Better React integration per TDD TD-003 |

---

## Team Parallelization Model

```
┌─────────────────────────────────────────────────────────────────┐
│                        PROGRAM LEVEL                             │
│  Architect │ PM │ QA Lead │ DevOps │ Security                    │
└─────────────────────────────────────────────────────────────────┘
         │              │              │              │
         ▼              ▼              ▼              ▼
┌──────────────┐ ┌──────────────┐ ┌──────────────┐ ┌──────────────┐
│  TEAM ALPHA  │ │  TEAM BETA   │ │ TEAM GAMMA   │ │ TEAM DELTA   │
│  Platform    │ │  Spatial/CAD │ │ Manufacturing│ │  Commercial  │
│  IAM/Tenancy │ │  2D/3D/Rules │ │  Nesting/CNC │ │  Quotes/BOM  │
│  Billing     │ │              │ │              │ │  Portal      │
└──────────────┘ └──────────────┘ └──────────────┘ └──────────────┘
         │              │              │              │
         └──────────────┴──────────────┴──────────────┘
                              │
                    Shared: API contracts, Prisma schema,
                    RBAC middleware, CI/CD, design system
```

---

## Critical Pre-Development Gates

Before Sprint 1 coding begins, the following **must** be resolved:

| Gate | Owner | Document Reference |
|------|-------|-------------------|
| G-01: Unified spatial data model (Q-003) | Architect | Phase 14 §14.1 |
| G-02: Single authoritative server engine (Q-010) | Architect | Phase 02 §2.3 |
| G-03: `material_inventory` schema sign-off (Q-001) | DB Architect | Phase 03 §3.4 |
| G-04: Rule catalog completeness — 17 missing types (Q-028) | Product + Engineering | Phase 14 §14.4 |
| G-05: Payment provider selection (TD-005) | Product + Finance | Phase 14 §14.5 |
| G-06: Prisma schema v1 review | All Teams | Phase 03 |
| G-07: OpenAPI contract v1 review | All Teams | Phase 04 |

---

## Estimated Program Timeline

| Phase | Duration | Cumulative |
|-------|----------|------------|
| Phase 0: Foundation (IAM, Tenancy, DB, CI/CD) | 6 weeks | 6 weeks |
| Phase 1: Spatial Core (CAD hierarchy, 2D canvas) | 8 weeks | 14 weeks |
| Phase 2: Engineering (Rules, Panels, BOM) | 8 weeks | 22 weeks |
| Phase 3: Commercial (Quotes, Portal, Billing) | 6 weeks | 28 weeks |
| Phase 4: Manufacturing (Nesting, CNC Export) | 8 weeks | 36 weeks |
| Phase 5: Enterprise (API Keys, Webhooks, GDPR) | 4 weeks | 40 weeks |
| Phase 6: Hardening (Performance, Security, UAT) | 4 weeks | 44 weeks |

**Total estimated duration: ~44 weeks (11 months)** with 4 parallel teams.

---

*This index is the entry point for all implementation planning documents.*
