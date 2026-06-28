# FMOS UAT Checklist

Phase 6 stakeholder acceptance — map each item to FRD acceptance criteria.

## Sign-Off

| Role | Name | Date | Signature |
|------|------|------|-----------|
| Product Owner | | | |
| Engineering Lead | | | |
| QA Lead | | | |

## P1 Functional Acceptance

| ID | Scenario | Pass | Notes |
|----|----------|------|-------|
| AC-F001-01 | Panel dimensions within ±0.5mm of reference scripts | ☐ | Automated: `acceptance-p1.test.ts` |
| AC-F002-01 | 100% panels have material IDs | ☐ | |
| AC-F003-01 | Nesting completes without UI lockup | ☐ | |
| AC-F004-01 | 2D/3D sync after 100 edits | ☐ | Manual workspace test |
| AC-F005-01 | Export blocked on server validation failure | ☐ | |
| AC-F006-01 | Post-approval edits rejected | ☐ | |
| AC-F007-01 | CNC export blocked without boring points | ☐ | |
| AC-F008-01 | Cross-tenant access blocked | ☐ | |
| AC-F009-01 | Capacity limits enforced with clear error | ☐ | |

## Non-Functional Acceptance

| ID | Target | Pass | Notes |
|----|--------|------|-------|
| NFR-PER-002 | Validation ≤ 3s p95 | ☐ | k6 `validate-project.js` |
| NFR-PER-004 | API reads ≤ 500ms p95 | ☐ | k6 `api-read.js` |
| NFR-USA-001 | Responsive ≥ 320px | ☐ | Manual |
| NFR-USA-002 | Unauthorized UI hidden | ☐ | PermissionGate review |
| NFR-CMP-001 | GDPR export complete | ☐ | Phase 5 feature |

## Security Acceptance

| Check | Pass | Notes |
|-------|------|-------|
| No critical/high npm audit findings | ☐ | `npm run audit:security` |
| JWT tampering rejected | ☐ | `security.test.ts` |
| Webhook SSRF blocked | ☐ | |
| Rate limiting on auth endpoints | ☐ | |

## E2E Smoke

| Flow | Pass |
|------|------|
| Register → create project → workspace | ☐ |
| Login / logout | ☐ |
| Quote approve → manufacturing | ☐ |
| Portal OTP approve (stub) | ☐ |

---

Complete all P1 rows before production go-live per Phase 6 acceptance criteria.
