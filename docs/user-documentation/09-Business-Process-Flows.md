# Business Process Flows — FMOS

End-to-end process documentation for every major business workflow.

---

## BP-001: Core Operational Pipeline (WF-001)

### Business Objective

Deliver a complete furniture project from onboarding through CNC-ready manufacturing files in a single digital thread.

### Process Flow

```mermaid
flowchart TD
    A[Onboard & Configure Org] --> B[Spatial Design]
    B --> C[Parametric Rule Check]
    C --> D{Validation Pass?}
    D -->|No| B
    D -->|Yes| E[Authoritative BOM]
    E --> F[Quote Approval]
    F --> G[Nesting Optimization]
    G --> H[CNC Machine Output]
```

### Detailed Steps

| Step | Actor | Action | System Processing | Data Updates |
|------|-------|--------|-------------------|--------------|
| 1 | Owner | Register organization | Create user, org, Owner role | `users`, `organizations` |
| 2 | Admin | Configure materials, rules | Load rule catalog | `materials`, `rule_registries` |
| 3 | Designer | Create project, design layout | Create spatial nodes | `projects`, `spatial_nodes` |
| 4 | System | Generate panels | Apply structural rules | `panels` |
| 5 | Designer | Run validation | Evaluate rule engine | Validation result (SSE) |
| 6 | Designer | Generate quote | Compute pricing from BOM | `quotes`, `quote_line_items` |
| 7 | Admin/Client | Approve quote | Lock project, snapshot | `structural_snapshots` |
| 8 | Designer | Run optimization | Guillotine nesting (async) | `optimization_runs`, `sheet_layout_items` |
| 9 | Designer | Export artifacts | Generate cutlist, G-code | `export_artifacts` |

### Notifications

- SSE: `validation_complete`, `quote_status_changed`, `optimization_complete`
- Webhooks: `quote.approved`, `optimization.complete`

### Completion Criteria

- CNC files downloaded and verified on factory machine

---

## BP-002: Quote-to-Production Sequence (WF-002)

### Business Objective

Convert an approved design into optimized sheet layouts and manufacturing exports.

### Preconditions

- Project has complete spatial design with panels
- Validation passed
- Quote approved (project edit-locked)

### Process Flow

```mermaid
sequenceDiagram
    participant D as Designer
    participant API as FMOS API
    participant Q as Bull Queue
    participant W as Worker
    participant F as Factory

    D->>API: POST /projects/:id/validate
    API-->>D: Validation result (SSE)
    D->>API: POST /projects/:id/quotes
    API-->>D: Quote (draft)
    D->>API: Transition to pending_review
    Note over API: Admin approves
    API->>API: Lock project, capture snapshot
    D->>API: POST /projects/:id/optimize
    API->>Q: Enqueue nesting job
    API-->>D: 202 Accepted
    Q->>W: Process job
    W->>API: Write sheet layouts
    API-->>D: SSE optimization_complete
    D->>API: GET /optimization/:id/export
    API-->>D: Download URLs
    D->>F: Transfer CNC files
```

### Database Updates

| Stage | Tables Affected |
|-------|-----------------|
| Validation | (in-memory result; SSE event) |
| Quote creation | `quotes`, `quote_line_items` |
| Approval | `quotes`, `projects` (editLocked), `structural_snapshots` |
| Optimization | `optimization_runs`, `sheet_layout_items` |
| Export | `cutlist_items`, `cnc_metadata`, `export_artifacts` |

---

## BP-003: Design Verification Phase (WF-003)

### Business Objective

Ensure spatial design meets manufacturing and structural rules before quoting.

### Process Flow

```
Evaluate 2D CAD structures
    ↓
Compile placement rules
    ↓
Check wall overlaps and clearances
    ↓
Generate panel layouts
    ↓
Assign materials (3-tier lookup)
    ↓
Return pass/fail with warnings
```

### User Actions

1. Designer completes spatial layout
2. Designer triggers validation (Rules tab or API)
3. Designer reviews results and fixes blocking errors

### System Processing

- `ruleEngine.validateProject()` evaluates all spatial nodes
- Checks manufacturing rules from `rule_registries` and `global_rule_catalog`
- Returns structured pass/fail with warning details

### Completion

- All blocking errors resolved
- Validation status = pass

---

## BP-004: Client Approval Workflow

### Business Objective

Obtain binding client sign-off on quote without requiring FMOS account.

### Process Flow

```mermaid
flowchart TD
    A[Designer generates portal link] --> B[Client opens link]
    B --> C[Client views quote summary]
    C --> D[Client requests OTP]
    D --> E[Client enters OTP]
    E --> F{Decision}
    F -->|Approve| G[Quote = approved]
    F -->|Reject| H[Quote = draft]
    G --> I[Project locked]
    G --> J[Webhook: quote.approved]
    H --> K[Designer notified via SSE]
```

### Rate Limits

- OTP send: 3 per hour per token
- OTP verify: 5 attempts per token
- Token TTL: 7 days
- OTP TTL: 10 minutes

### Reports

- Quote revision log shows client action with timestamp

---

## BP-005: Member Invite & Acceptance

### Business Objective

Expand organization team with role-appropriate access.

### Process Flow

```
Admin invites member (email + role)
    ↓
System creates invite_token
    ↓
[Email sent — stub in MVP]
    ↓
Invitee accepts (API: accept-invite)
    ↓
Membership created with assigned role
    ↓
Webhook: member.invited
```

### Gap Note

No dedicated `/invite/:token` UI screen exists. Acceptance is API-only in current implementation.

---

## BP-006: Subscription & Dunning

### Business Objective

Manage subscription lifecycle and handle payment failures.

### Process Flow

```mermaid
flowchart TD
    A[Active subscription] --> B{Payment fails?}
    B -->|No| A
    B -->|Yes| C[Day 3: Alert]
    C --> D[Day 7: Suspend]
    D --> E[Day 14: Cancel]
    E --> F[Access restricted]
```

### User Actions

- Owner views billing dashboard
- Owner upgrades plan via checkout (stub)

### System Processing

- Dunning events scheduled in `dunning_events`
- Subscription status updated: `active` → `past_due` → `suspended` → `canceled`

---

## BP-007: GDPR Data Lifecycle

### Business Objective

Support regulatory data portability and right to erasure.

### Export Flow

```
Owner requests export
    ↓
Background job collects org data
    ↓
JSON file written to storage
    ↓
Owner downloads export
```

### Erasure Flow

```
Owner cancels subscription
    ↓
Owner schedules erasure
    ↓
30-day grace period
    ↓
Permanent deletion job
```

### Tables Involved

`gdpr_jobs`, all tenant-scoped tables (on erasure)

---

## BP-008: Integration Event Delivery

### Business Objective

Notify external systems of FMOS lifecycle events in real time.

### Event Catalog

| Event | Trigger Point | Payload Includes |
|-------|---------------|------------------|
| `quote.approved` | Quote transition to approved | Quote ID, project ID, org ID |
| `quote.sent_to_factory` | Quote transition to sent_to_factory | Quote ID, project ID |
| `optimization.complete` | Nesting job completes | Run ID, project ID, status |
| `member.invited` | Member invite created | Email, role, org ID |

### Delivery Flow

```
Event occurs in FMOS
    ↓
Webhook service finds matching configs
    ↓
HMAC-signed POST to destination URL
    ↓
Delivery logged in webhook_deliveries
    ↓
Retry on failure (per delivery policy)
```

---

## Process Completion Matrix

| Process | Entry Point | Exit Point | Key Report |
|---------|-------------|------------|------------|
| BP-001 | Registration | CNC download | Export artifacts |
| BP-002 | Validation pass | CNC download | Sheet layout |
| BP-003 | Design complete | Validation pass | Rules panel |
| BP-004 | Portal link sent | Quote approved/rejected | Revision log |
| BP-005 | Invite sent | Member active | Members table |
| BP-006 | Subscription active | Payment resolved or canceled | Billing dashboard |
| BP-007 | Export/erasure request | File delivered or data deleted | GDPR job status |
| BP-008 | Lifecycle event | Webhook delivered | Delivery log |
