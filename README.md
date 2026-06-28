# FMOS — Next Gen Furniture Manufacturing Operating System

Multi-tenant SaaS platform for the modular furniture and interior design industry.

## Status

**Phase 0 (Foundation) and Phase 1 (Spatial Core) implemented** — auth, tenancy, RBAC, projects, spatial hierarchy, and 2D Konva canvas.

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
