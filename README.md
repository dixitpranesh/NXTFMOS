# FMOS — Next Gen Furniture Manufacturing Operating System

Multi-tenant SaaS platform for the modular furniture and interior design industry.

## Status

**Phases 0–6 implemented** — through enterprise features and hardening (performance cache, security tests, E2E, UAT docs).

## Quick Start

See [Development Setup Guide](docs/DEV-SETUP.md).

```bash
docker compose -f infrastructure/docker/docker-compose.yml up -d
npx tsx scripts/generate-jwt-keys.ts
npm install
npx prisma migrate dev
npm run db:seed
npm run dev
```

- **API:** http://localhost:3001
- **Web:** http://localhost:5173

## Documentation

| Document | Description |
|----------|-------------|
| [FRD](docs/FRD-Functional-Requirements-Document.md) | Functional Requirements |
| [SRS](docs/SRS-Software-Requirements-Specification.md) | Software Requirements |
| [TDD](docs/Technical-Design-Document.md) | Technical Design |
| [Implementation Plan](docs/implementation-plan/00-MASTER-INDEX.md) | Master Blueprint |
| [Dev Setup](docs/DEV-SETUP.md) | Local development guide |
| [Deployment Runbook](docs/DEPLOYMENT-RUNBOOK.md) | Production deployment |
| [UAT Checklist](docs/UAT-CHECKLIST.md) | Stakeholder acceptance |
| [User Documentation](docs/user-documentation/00-INDEX.md) | User guides, SOPs, training, happy paths |
| [Legacy Config Migration](docs/migration/LEGACY-CONFIG-MIGRATION.md) | FMOS V2 → Next Gen data migration |
| [Greenlam Catalog](docs/migration/GREENLAM-CATALOG.md) | Laminate catalog integration from FMOS V2 |

## Stack

| Layer | Technology |
|-------|------------|
| Frontend | React 19, TypeScript, Vite, Tailwind CSS |
| Backend | Node.js, Fastify 5, Prisma |
| Database | MySQL 8+ |
| Cache | Redis 7 |
| Storage | MinIO (S3-compatible) |

## License

Proprietary — All rights reserved.
