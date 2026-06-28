# FMOS Load Tests (k6)

Phase 6 performance verification scripts aligned with NFR targets from SRS §5.

## Prerequisites

Install [k6](https://k6.io/docs/get-started/installation/) and ensure the API is running locally.

Obtain an access token:

```bash
curl -s -X POST http://localhost:3001/v1/auth/login \
  -H "Content-Type: application/json" \
  -d '{"email":"your@email","password":"password123"}' | jq -r .accessToken
```

## Scripts

| Script | NFR | Threshold |
|--------|-----|-----------|
| `api-read.js` | NFR-PER-004 | p95 < 500ms, 50 VUs |
| `validate-project.js` | NFR-PER-002 | p95 < 3000ms |

### API read load

```bash
k6 run tests/load/api-read.js \
  -e API_URL=http://localhost:3001 \
  -e AUTH_TOKEN=<token>
```

### Project validation load

```bash
k6 run tests/load/validate-project.js \
  -e API_URL=http://localhost:3001 \
  -e AUTH_TOKEN=<token> \
  -e PROJECT_ID=<uuid>
```

Results should be captured in `docs/PHASE-6-PERFORMANCE-REPORT.md` during UAT.
