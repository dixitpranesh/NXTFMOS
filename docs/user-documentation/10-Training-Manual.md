# Training Manual — FMOS

Instructor-led and self-paced training materials for new users.

---

## Part 1: New User Onboarding Guide

### Welcome to FMOS

FMOS is your platform for designing modular furniture, generating quotes, and producing factory-ready manufacturing files—all in one place.

### What You'll Learn

1. How to sign in and navigate the application
2. How to create and design a project
3. How to generate quotes and get client approval
4. How to run manufacturing optimization and export files

### Your Role Determines Your Path

| Role | Training Focus |
|------|----------------|
| Owner | Full platform + billing + team management |
| Admin | Team management + quote approval + admin screens |
| Designer | Workspace design + quotes + manufacturing |
| Viewer | Navigation + read-only project browsing |

### First Login Checklist

- [ ] Sign in successfully
- [ ] Identify your role (check Settings → Members for your entry)
- [ ] Locate Dashboard, Projects, and Settings in sidebar
- [ ] Open a project or create a test project
- [ ] Explore the workspace layout (hierarchy, canvas, right panels)

---

## Part 2: Day-One Training Checklist

### For Designers (4 hours)

| Time | Activity | Reference |
|------|----------|-----------|
| 0:00–0:30 | Platform overview and login | Quick Start Guide |
| 0:30–1:00 | Create project, navigate workspace | End User Guide §4 |
| 1:00–2:00 | Hands-on: Draw walls, place modules | Exercise E-01 |
| 2:00–2:30 | Panels, validation, BOM | End User Guide §4 |
| 2:30–3:00 | Generate and submit quote | Exercise E-02 |
| 3:00–3:30 | Manufacturing optimization demo | End User Guide §6 |
| 3:30–4:00 | Knowledge check | Section below |

### For Admins (3 hours)

| Time | Activity | Reference |
|------|----------|-----------|
| 0:00–0:30 | Platform overview and admin screens | Administrator Guide |
| 0:30–1:00 | Member management and roles | SOP-002 |
| 1:00–1:30 | Materials and inventory setup | Admin Guide §3 |
| 1:30–2:00 | Quote approval workflow | SOP-004 |
| 2:00–2:30 | Integrations overview | Admin Guide §5 |
| 2:30–3:00 | Knowledge check | Section below |

### For Viewers (1 hour)

| Time | Activity |
|------|----------|
| 0:00–0:20 | Login and navigation |
| 0:20–0:40 | Browse projects and workspace (read-only) |
| 0:40–1:00 | Knowledge check |

---

## Part 3: Instructor Notes

### Session Setup

**Environment:**

- FMOS dev instance running (see `docs/DEV-SETUP.md`)
- Test accounts pre-created for each role
- Sample project with walls and modules pre-loaded (optional)

**Materials needed:**

- This training manual
- Quick Start Guide (handout)
- Role-Based User Guides (per attendee)
- Projector for live demo

### Demo Script: End-to-End Flow (30 minutes)

1. **Login as Designer** — show dashboard and projects
2. **Open workspace** — demonstrate toolbar, hierarchy, 2D/3D tabs
3. **Draw a wall** — place start and end points
4. **Place a module** — select wall, use Module tool
5. **Show Properties** — adjust dimensions
6. **Panels tab** — show generated panels
7. **Rules tab** — run validation
8. **BOM tab** — show line items
9. **Quote tab** — generate quote, submit for review
10. **Switch to Admin** — approve quote, show lock badge
11. **Manufacturing** — run optimization, show sheet layout
12. **Export** — download files

### Teaching Tips

- Emphasize the **quote lock** — once approved, design cannot change
- Explain **role permissions** early to avoid confusion
- Demo the **portal** separately for client-facing training
- Note that **email/OTP is stubbed** in development environment
- Use real project names (client + room) to reinforce naming conventions

### Common Trainee Questions

See [12-FAQ.md](./12-FAQ.md) for prepared answers.

---

## Part 4: Hands-On Exercises

### Exercise E-01: Design a Kitchen Layout

**Objective:** Create a basic kitchen design with walls and modules.

**Role:** Designer  
**Time:** 45 minutes

**Steps:**

1. Create a new project named "Training Kitchen".
2. In the workspace, draw 3 walls forming an L-shape.
3. Place 2 base cabinet modules on the walls.
4. Set each module to 600mm width × 720mm height × 560mm depth.
5. Verify the hierarchy tree shows all nodes.
6. Switch between 2D and 3D views to confirm sync.

**Success criteria:**

- [ ] 3 walls visible in hierarchy
- [ ] 2 modules placed on walls
- [ ] 2D and 3D views match
- [ ] Module dimensions saved correctly

### Exercise E-02: Quote Workflow

**Objective:** Generate a quote and submit for approval.

**Role:** Designer  
**Time:** 30 minutes  
**Prerequisite:** Exercise E-01 completed

**Steps:**

1. Open Rules tab; run validation; fix any errors.
2. Open BOM tab; verify line items exist.
3. Open Quote tab; click **Generate quote from BOM**.
4. Review line items and total.
5. Click **Submit for review**.
6. Switch to Admin account; open same project.
7. Approve the quote.
8. Verify **Locked** badge appears.

**Success criteria:**

- [ ] Quote status = `approved`
- [ ] Project is edit-locked
- [ ] Revision history shows submission and approval

### Exercise E-03: Manufacturing Export

**Objective:** Run optimization and download manufacturing files.

**Role:** Designer  
**Time:** 30 minutes  
**Prerequisite:** Exercise E-02 completed (quote approved)

**Steps:**

1. Navigate to Manufacturing page.
2. Click **Run optimization**.
3. Wait for completion.
4. Review sheet layout canvas.
5. Click **Export all**.
6. Download and open cutlist CSV file.

**Success criteria:**

- [ ] Optimization status = completed
- [ ] Sheet layout shows panel placements
- [ ] Cutlist CSV downloaded with panel data

### Exercise E-04: Team Management

**Objective:** Invite a team member and verify role access.

**Role:** Admin  
**Time:** 20 minutes

**Steps:**

1. Go to Settings → Members.
2. Invite a new member with Viewer role.
3. Note the success message.
4. Log in as the new member (or verify in members table).
5. Confirm Viewer can see projects but cannot create new ones.

**Success criteria:**

- [ ] Member appears in members table
- [ ] Viewer role has read-only access

### Exercise E-05: Client Portal Simulation

**Objective:** Walk through client approval flow.

**Role:** Designer + Client (simulated)  
**Time:** 20 minutes

**Steps:**

1. As Designer: generate portal link for active quote.
2. Copy the portal URL.
3. Open URL in incognito/private browser window.
4. Request OTP (check server console for code in dev).
5. Enter OTP and approve quote.

**Success criteria:**

- [ ] Portal shows quote summary
- [ ] Approval changes quote status to `approved`

---

## Part 5: Practice Scenarios

### Scenario P-01: Rush Quote Approval

*"A client needs approval by end of day. The designer has submitted a quote for the Johnson Residence project."*

**Tasks:**

1. Log in as Admin
2. Find Johnson Residence project
3. Review quote in workspace
4. Approve quote
5. Generate portal link and share with client (simulated)

### Scenario P-02: Design Revision After Rejection

*"A client rejected the quote. The designer needs to modify the design and resubmit."*

**Tasks:**

1. Verify quote is in `draft` status (after rejection)
2. Modify a module dimension
3. Re-run validation
4. Regenerate quote
5. Resubmit for review

### Scenario P-03: Factory Handoff

*"An approved project needs manufacturing files for the CNC machine."*

**Tasks:**

1. Navigate to Manufacturing
2. Run optimization
3. Export all artifacts
4. Verify cutlist contains expected panel count

---

## Part 6: Knowledge Check Questions

### General (All Roles)

1. What are the four tenant roles in FMOS?
2. What happens to a project when a quote is approved?
3. Name three right-panel tabs in the workspace.
4. What file formats can floor plans be exported as?

<details>
<summary>Answers</summary>

1. Owner, Admin, Designer, Viewer
2. Project becomes edit-locked; structural snapshot captured
3. Properties, Panels, BOM, Rules, Quote (any three)
4. DXF, SVG, PNG
</details>

### Designer

5. What quote transition can a Designer perform?
6. What must pass before generating a quote?
7. What three files are produced by manufacturing export?

<details>
<summary>Answers</summary>

5. draft → pending_review only
6. Validation must pass; BOM must be generated
7. Cutlist (CSV), edgeband (JSON), G-code (NC)
</details>

### Admin

8. Which role can access billing settings?
9. What events can webhooks subscribe to?
10. How do you remove a team member?

<details>
<summary>Answers</summary>

8. Owner only (`billing.manage`)
9. quote.approved, quote.sent_to_factory, optimization.complete, member.invited
10. Settings → Members → Remove button (requires org.remove_members)
</details>

### Security

11. What authentication method does the client portal use?
12. What prevents editing after quote approval?

<details>
<summary>Answers</summary>

11. Token-based access with OTP verification (no standard login)
12. Edit lock guard middleware; project.editLocked = true
</details>

---

## Part 7: Training FAQ

**Q: Can I practice without affecting real projects?**  
A: Yes. Create projects with "Training" or "Test" prefix and delete them after exercises.

**Q: Why don't I receive OTP emails during training?**  
A: Email delivery is not yet integrated (GAP-06). In development, OTP codes appear in the API server console log.

**Q: Can I change a member's role after inviting?**  
A: Not directly in MVP. Remove the member and re-invite with the correct role.

**Q: How long is training valid before I need a refresher?**  
A: Recommended refresher after major platform updates or every 6 months.

---

## Certification Checklist

Trainee demonstrates proficiency when they can independently:

- [ ] Create a project and complete spatial design
- [ ] Generate panels, validate, and create a quote
- [ ] Submit quote and (as Admin) approve it
- [ ] Run manufacturing optimization and export files
- [ ] Navigate role-appropriate screens without assistance
- [ ] Explain the quote lifecycle states

**Trainer sign-off:**

| Trainee | Role | Date | Trainer |
|---------|------|------|---------|
| | | | |
