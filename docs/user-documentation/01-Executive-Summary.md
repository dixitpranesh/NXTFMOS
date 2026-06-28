# Executive Summary — FMOS

## What Is FMOS?

**FMOS (Next Gen Furniture Manufacturing Operating System)** is a multi-tenant SaaS platform for the modular furniture and interior design industry. It connects interior designers, commercial reviewers, and factory operations in a single digital thread—from 2D floor plan layout through 3D visualization to parametric manufacturing outputs (BOM, sheet nesting, CNC exports).

## Business Problem Solved

Traditional furniture projects suffer from manual handoffs between design, costing, client approval, and factory production. FMOS eliminates translational errors by:

- Generating parametric panels automatically from module designs
- Running server-authoritative validation and BOM generation
- Locking approved designs before manufacturing
- Optimizing sheet nesting and exporting cutlists, edge-band data, and G-code

## Current Implementation Status

**Phases 0–6 are implemented**, including:

- Identity, tenancy, and RBAC (4 tenant roles + platform super user)
- Spatial CAD workspace (2D canvas + 3D viewport)
- Panel generation, rule validation, and BOM
- Quote lifecycle with client portal approval
- Async nesting optimization and CNC export
- Templates, materials, inventory, billing (stub), integrations (API keys, webhooks)
- GDPR data export/erasure
- Security hardening, E2E tests, and UAT documentation

## Key User Roles

| Role | Primary Use |
|------|-------------|
| **Owner** | Full organization control including billing |
| **Admin** | Organization and project administration |
| **Designer** | Design projects, generate quotes, run manufacturing |
| **Viewer** | Read-only access to projects and templates |
| **Client (external)** | Approve or reject quotes via portal link (no login) |
| **Platform Super User** | Cross-tenant audit and user unlock |

## Core Value Chain

```
Register → Design (2D/3D) → Validate → Generate Quote → Client Approval
    → Lock Project → Optimize Nesting → Export Cutlist/G-code
```

## Known Limitations (MVP)

| Area | Status |
|------|--------|
| Email/SMS (invites, OTP, password reset) | Stub only — logged to console in development |
| Payment provider | Stub checkout; Razorpay integration deferred |
| Forgot password | UI placeholder; API returns success without sending email |
| Invite acceptance UI | API exists; no dedicated `/invite/:token` screen |
| Factory operator portal | No separate factory UI; uses Manufacturing screen |
| Dedicated reporting module | Not implemented; BOM, audit log, invoices serve as reports |

See [14-Gap-Analysis-Report.md](./14-Gap-Analysis-Report.md) for the full gap inventory.

## Documentation Scope

This documentation set enables a new employee to:

1. Understand what FMOS does and who uses it
2. Navigate every implemented screen
3. Execute core business workflows successfully
4. Troubleshoot common errors
5. Complete UAT and training exercises

All content is based on verified requirements and source code—not assumed functionality.
