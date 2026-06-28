# Quick Start Guide — FMOS

Get up and running in 15 minutes.

---

## Step 1: Access FMOS

Open your web browser and navigate to:

- **Development:** http://localhost:5173
- **Production:** *(your organization's FMOS URL)*

[Screenshot: FMOS login page]

---

## Step 2: Create Your Account (First Time Only)

1. Click **Create account**
2. Enter your **organization name**, **email**, and **password**
3. Click **Create account**

You are now the **Owner** of your organization.

**Already have an account?** Click **Sign in** and enter your credentials.

---

## Step 3: Explore the Dashboard

After login, you'll see the Dashboard with:

- Your organization name and plan
- Number of team members
- Link to your projects

[Screenshot: Dashboard]

---

## Step 4: Create Your First Project

1. Click **Projects** in the left sidebar
2. Click **New project**
3. Enter a name (e.g., "My First Kitchen")
4. Click **Create**

You'll enter the **Design Workspace**.

[Screenshot: New project form]

---

## Step 5: Design Your Layout

### Draw a Wall

1. Click the **Wall** tool in the toolbar
2. Click on the canvas to set the start point
3. Click again to set the end point

### Place a Module

1. Select your wall in the left hierarchy tree
2. Click the **Module** tool
3. Click on the wall to place a cabinet module

### Adjust Dimensions

1. Select the module in the hierarchy
2. Open the **Properties** tab on the right
3. Set width, height, and depth (in millimeters)

[Screenshot: Workspace with wall and module]

---

## Step 6: Validate and Quote

1. Open the **Rules** tab → run validation
2. Fix any red errors shown
3. Open the **BOM** tab → verify line items
4. Open the **Quote** tab → click **Generate quote from BOM**
5. Click **Submit for review**

---

## Step 7: Approve the Quote (Admin/Owner)

If you're the Owner or Admin:

1. Open the **Quote** tab
2. Click **Approve**
3. Notice the project is now **Locked**

---

## Step 8: Run Manufacturing

1. Click **Manufacturing** in the workspace header
2. Click **Run optimization**
3. Wait for status: **completed**
4. Click **Export all**
5. Download your cutlist, edgeband, and G-code files

[Screenshot: Manufacturing page with completed optimization]

---

## Quick Reference: Navigation

| I want to… | Go to… |
|------------|--------|
| See all projects | Sidebar → **Projects** |
| Design a layout | Open project → **Workspace** |
| Manage team | Sidebar → **Settings** → **Members** |
| View billing | Settings → **Billing** (Owner only) |
| Create templates | Sidebar → **Templates** |
| Manage inventory | Sidebar → **Inventory** |

---

## Quick Reference: Quote States

| Status | Meaning | What to do |
|--------|---------|------------|
| draft | Quote created | Submit for review |
| pending review | Awaiting approval | Admin approves or client uses portal |
| approved | Locked and ready | Run manufacturing |
| sent to factory | Released to production | Export CNC files |

---

## Invite Your Team

1. Go to **Settings → Members**
2. Click **Invite member**
3. Enter email and select role
4. Click **Send invite**

| Role | Best for |
|------|----------|
| Admin | Project managers |
| Designer | Interior designers |
| Viewer | Read-only stakeholders |

---

## Need Help?

| Resource | Location |
|----------|----------|
| Full user guide | [05-End-User-Guide.md](./05-End-User-Guide.md) |
| Role-specific guide | [07-Role-Based-User-Guides.md](./07-Role-Based-User-Guides.md) |
| Troubleshooting | [13-Troubleshooting-Guide.md](./13-Troubleshooting-Guide.md) |
| FAQ | [12-FAQ.md](./12-FAQ.md) |

---

## Development Environment Quick Start

For developers setting up locally:

```bash
docker compose -f infrastructure/docker/docker-compose.yml up -d
npx tsx scripts/generate-jwt-keys.ts
npm install
npx prisma migrate dev
npm run db:seed
npm run dev
```

- API: http://localhost:3001
- Web: http://localhost:5173

See [DEV-SETUP.md](../DEV-SETUP.md) for full instructions.
