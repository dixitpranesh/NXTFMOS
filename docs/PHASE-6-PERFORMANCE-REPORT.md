# Phase 6 Performance Report Template

Record k6 results during UAT. Targets from SRS §5.

## Environment

| Field | Value |
|-------|-------|
| Date | |
| API URL | |
| Node version | |
| MySQL version | |
| Redis | Yes / No |

## NFR-PER-004 — API Reads (p95 ≤ 500ms)

Command: `k6 run tests/load/api-read.js -e AUTH_TOKEN=...`

| Metric | Target | Result |
|--------|--------|--------|
| http_req_duration p95 | < 500ms | |
| http_req_failed | < 1% | |
| VUs | 50 | |

## NFR-PER-002 — Validation (p95 ≤ 3s)

Command: `k6 run tests/load/validate-project.js -e AUTH_TOKEN=... -e PROJECT_ID=...`

| Metric | Target | Result |
|--------|--------|--------|
| http_req_duration p95 | < 3000ms | |
| VUs | 10 | |

## Cache Layer (Phase 6)

Redis-backed cache enabled for:

- Spatial tree (30s TTL)
- Plan limits (5min TTL)
- Materials list (10min TTL)
- Rule registry (10min TTL)

## Sign-Off

| Role | Pass | Notes |
|------|------|-------|
| QA Lead | ☐ | |
| Architect | ☐ | |

---

*Complete during Sprint 21 performance verification.*
