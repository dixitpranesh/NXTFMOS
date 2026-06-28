# Phase 11 — Sprint Planning

## FMOS Implementation Plan | 2-Week Sprints

**Sprint cadence:** 2 weeks | **Velocity assumption:** 40 story points per team per sprint

---

## Sprint 1–3: Foundation (Phase 0)

### Sprint 1 — Monorepo & Auth Backend
| Item | Points | Team |
|------|--------|------|
| Monorepo setup (Turborepo, TS, ESLint) | 5 | All |
| Prisma schema: users, orgs, roles | 8 | Alpha |
| Fastify bootstrap + plugins | 5 | Alpha |
| POST /auth/register, /login | 8 | Alpha |
| JWT + refresh cookie implementation | 8 | Alpha |
| Shared Zod validation package | 5 | Alpha |
| **Sprint Goal:** Backend auth endpoints functional | | |
| **Total** | **39** | |

**Definition of Done:** Unit tests pass; OpenAPI documented; CI green.

### Sprint 2 — Tenancy & RBAC
| Item | Points | Team |
|------|--------|------|
| RBAC seed (4 roles, 19 permissions) | 5 | Alpha |
| authorize middleware | 8 | Alpha |
| Org CRUD + member invite APIs | 13 | Alpha |
| Tenant Prisma middleware | 8 | Alpha |
| React auth pages (login, register) | 8 | Delta |
| AuthProvider + protected routes | 5 | Delta |
| **Sprint Goal:** RBAC enforced; org management works | | |
| **Total** | **47** | |

### Sprint 3 — Frontend Shell & DevOps
| Item | Points | Team |
|------|--------|------|
| AppLayout, SettingsLayout | 5 | Delta |
| Dashboard + project list pages | 8 | Delta |
| Member management UI | 8 | Delta |
| Docker compose (MySQL, Redis, MinIO) | 5 | DevOps |
| CI/CD pipeline | 8 | DevOps |
| Integration tests: auth + tenant isolation | 8 | Alpha |
| Capacity service skeleton | 5 | Alpha |
| **Sprint Goal:** End-to-end auth + org management in dev | | |
| **Total** | **47** | |

---

## Sprint 4–7: Spatial Core (Phase 1)

### Sprint 4 — Spatial Backend
| Item | Points | Team |
|------|--------|------|
| Prisma: projects, spatial_nodes | 5 | Beta |
| Spatial CRUD APIs | 13 | Beta |
| GET /projects/:id/tree (recursive) | 8 | Beta |
| Project CRUD APIs + UI | 8 | Delta |
| Gate G-01: spatial_nodes model sign-off | 3 | Architect |
| **Sprint Goal:** Spatial API complete | | |

### Sprint 5 — 2D Canvas Foundation
| Item | Points | Team |
|------|--------|------|
| WorkspaceLayout shell | 8 | Beta |
| Konva Canvas2D — wall drawing | 13 | Beta |
| Snapping engine | 13 | Beta |
| Hierarchy tree panel | 5 | Delta |
| **Sprint Goal:** Draw walls on 2D canvas | | |

### Sprint 6 — Module Placement
| Item | Points | Team |
|------|--------|------|
| Module placement on walls | 13 | Beta |
| attachment_ref_v3 validation | 5 | Beta |
| Node properties panel | 8 | Delta |
| Debounced save to server | 8 | Beta |
| Edit lock middleware (stub) | 5 | Alpha |
| **Sprint Goal:** Full spatial hierarchy placeable | | |

### Sprint 7 — Spatial Polish
| Item | Points | Team |
|------|--------|------|
| Spatial integration tests | 8 | Beta |
| Canvas toolbar + UX polish | 8 | Beta |
| Permission-gated sidebar panels | 5 | Delta |
| Project settings page | 5 | Delta |
| **Sprint Goal:** Spatial core acceptance | | |

---

## Sprint 8–11: Engineering Core (Phase 2)

### Sprint 8 — Rules & Materials Backend
| Item | Points | Team |
|------|--------|------|
| Materials tables + APIs | 8 | Gamma |
| material_inventory (Q-001) | 5 | Gamma |
| Rule registry CRUD | 8 | Gamma |
| JSON schema validation (AJV) | 8 | Gamma |
| Rule manager UI (S-006g) | 8 | Delta |
| **Sprint Goal:** Rules and materials manageable | | |

### Sprint 9 — Panel Generation
| Item | Points | Team |
|------|--------|------|
| RuleEngineService (authoritative) | 13 | Gamma |
| Panel generation pipeline (F-001) | 13 | Gamma |
| Material resolver (F-002) | 8 | Gamma |
| Panel unit tests (±0.5mm) | 8 | Gamma |
| Seed 17 rule types (Q-028) | 5 | Gamma |
| **Sprint Goal:** Panels generated on module save | | |

### Sprint 10 — 3D & BOM
| Item | Points | Team |
|------|--------|------|
| Three.js Viewport3D | 13 | Beta |
| SpatialSyncBridge | 13 | Beta |
| BOMService + GST computation | 8 | Gamma |
| BOM preview panel (diagnostic) | 5 | Delta |
| Client rule warnings panel | 5 | Beta |
| **Sprint Goal:** 2D/3D sync + BOM preview | | |

### Sprint 11 — Engineering Validation
| Item | Points | Team |
|------|--------|------|
| POST /projects/:id/validate | 8 | Gamma |
| BOM discrepancy logging (BR-054) | 5 | Gamma |
| Materials admin UI | 8 | Delta |
| 100-cycle sync E2E test | 8 | QA |
| Engineering integration tests | 8 | Gamma |
| **Sprint Goal:** AC-F001, F002, F004, F005 pass | | |

---

## Sprint 12–14: Commercial (Phase 3)

### Sprint 12 — Quote State Machine
| Item | Points | Team |
|------|--------|------|
| Quote tables + APIs | 8 | Delta |
| State machine service | 13 | Delta |
| Structural snapshot job | 8 | Delta |
| Edit lock enforcement (BR-011) | 8 | Alpha |
| Quote panel UI | 8 | Delta |
| **Sprint Goal:** Quote workflow functional | | |

### Sprint 13 — External Portal
| Item | Points | Team |
|------|--------|------|
| Portal token + OTP backend | 13 | Delta |
| Email/SMS integration | 8 | Alpha |
| Portal frontend (S-008) | 8 | Delta |
| OTP rate limiting | 5 | Alpha |
| **Sprint Goal:** Client can approve quote via portal | | |

### Sprint 14 — Billing
| Item | Points | Team |
|------|--------|------|
| Razorpay integration | 13 | Alpha |
| Subscription management UI | 8 | Delta |
| Capacity enforcement (BR-008) | 8 | Alpha |
| Dunning job skeleton | 5 | Alpha |
| **Sprint Goal:** Billing + capacity limits live | | |

---

## Sprint 15–18: Manufacturing (Phase 4)

### Sprint 15 — Job Infrastructure
| Item | Points | Team |
|------|--------|------|
| BullMQ setup + worker app | 8 | Gamma |
| Optimization tables | 5 | Gamma |
| POST /projects/:id/optimize | 8 | Gamma |
| Status polling API | 5 | Gamma |
| **Sprint Goal:** Job queue operational | | |

### Sprint 16 — Nesting Algorithm
| Item | Points | Team |
|------|--------|------|
| Guillotine algorithm | 21 | Gamma |
| Kerf + grain constraints | 8 | Gamma |
| Waste percentage calculation | 5 | Gamma |
| Nesting unit tests | 8 | Gamma |
| **Sprint Goal:** Nesting produces valid layouts | | |

### Sprint 17 — CNC Export
| Item | Points | Team |
|------|--------|------|
| Cutlist generator | 8 | Gamma |
| Edge-band card generator | 5 | Gamma |
| G-code generator | 13 | Gamma |
| Boring validation | 5 | Gamma |
| S3 storage integration | 5 | Alpha |
| **Sprint Goal:** CNC export functional | | |

### Sprint 18 — Manufacturing UI
| Item | Points | Team |
|------|--------|------|
| Manufacturing dashboard (S-014) | 8 | Beta |
| Sheet layout visualization | 13 | Beta |
| SSE optimization events | 8 | Beta |
| Export download UI | 5 | Delta |
| Manufacturing E2E test | 8 | QA |
| **Sprint Goal:** Full manufacturing pipeline UI | | |

---

## Sprint 19–20: Enterprise (Phase 5)

### Sprint 19 — Integrations
| Item | Points | Team |
|------|--------|------|
| API key provisioning | 8 | Alpha |
| Webhook dispatch + HMAC | 8 | Alpha |
| SSE event stream | 8 | Beta |
| Integrations settings UI | 5 | Delta |
| Template CRUD | 8 | Beta |
| **Sprint Goal:** Integrations platform live | | |

### Sprint 20 — Compliance & Admin
| Item | Points | Team |
|------|--------|------|
| GDPR export job | 8 | Alpha |
| GDPR erasure job | 8 | Alpha |
| Floor plan export (DXF, SVG, PNG) | 13 | Beta |
| Platform admin console | 8 | Alpha |
| Inventory UI (S-018) | 5 | Delta |
| **Sprint Goal:** Enterprise features complete | | |

---

## Sprint 21–22: Hardening (Phase 6)

### Sprint 21 — Performance & Security
| Item | Points | Team |
|------|--------|------|
| k6 load testing | 8 | QA |
| Performance optimization | 13 | All |
| OWASP ZAP scan + fixes | 8 | Alpha |
| Accessibility audit | 8 | Delta |
| **Sprint Goal:** NFR targets met | | |

### Sprint 22 — UAT & Launch
| Item | Points | Team |
|------|--------|------|
| E2E test suite completion | 8 | QA |
| UAT bug fixes | 21 | All |
| Production deployment runbook | 5 | DevOps |
| Production go-live | 8 | DevOps |
| **Sprint Goal:** Production launch | | |

---

## Definition of Done (Global)

- [ ] Code reviewed and merged to main
- [ ] Unit tests written and passing (≥80% coverage on new code)
- [ ] Integration tests for API endpoints
- [ ] Zod schemas for all request/response types
- [ ] OpenAPI spec updated
- [ ] No lint errors
- [ ] RBAC permissions applied
- [ ] org_id scoping verified
- [ ] Feature documented in CHANGELOG

---

*End of Phase 11 — Sprint Planning*
