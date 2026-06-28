# Greenlam Laminate Catalog Integration

This document describes how Next Gen FMOS reuses the legacy FMOS V2 Greenlam laminate catalog without modifying the original source files.

## Source data (read-only)

| Asset | Path |
|-------|------|
| Catalog JSON | `C:\xampp\htdocs\FMOSV2\frontend\data\greenlam.json` |
| Swatch images | `C:\xampp\htdocs\FMOSV2\assets\laminates\` |

Configure overrides via environment variables:

- `LEGACY_LAMINATE_DATA_PATH`
- `LEGACY_LAMINATE_ASSETS_PATH`
- `LAMINATE_IMAGE_URL_PREFIX` (optional absolute API prefix for image URLs)

## JSON schema (per entry)

| Field | Type | Notes |
|-------|------|-------|
| `id` | string | Primary key preserved (e.g. `greenlam_20107_shr`) |
| `brand` | string | e.g. `Greenlam` |
| `catalog` | string | Catalogue collection name |
| `collection` | string | Optional sub-collection |
| `code` | string | Product code with finish suffix (e.g. `20107 SHR`) |
| `name` | string | Display name |
| `page_number` | number | Source PDF page |
| `source_pdf` | string | Source PDF filename |
| `images` | string[] | Legacy paths (`assets/laminates/*.webp`) |
| `primary_image` | string | Main swatch path |
| `material_type` | string | Always `Laminate` |
| `status` | string | e.g. `active` |

Finish types are derived from the code suffix: **SHR**, **ECO**, **STR**.

Each laminate has **3 images** (primary + 2 alternates). The catalog currently contains **15 laminates** and **45 image files**.

## Storage strategy

The catalog is imported into MySQL table `laminate_catalog` via Prisma for:

- Search and filtering
- Pagination
- Future admin updates and multi-brand imports (Merino, Century, etc.)
- User favorites and org-specific overrides (future)

The raw `greenlam.json` remains in `platform_config_entries` (`greenlam_catalog` key) from the legacy config migration for audit/reference.

**Images are not duplicated.** The API serves files directly from `LEGACY_LAMINATE_ASSETS_PATH`.

## Path mapping (backward compatibility)

Legacy paths like `assets/laminates/20107_SHR_13_1.webp` are preserved in the database. At runtime they map to:

```text
/v1/laminates/files/20107_SHR_13_1.webp
```

API responses include:

- `primaryImagePath` — legacy path (unchanged)
- `primaryImageUrl` / `textureUrl` — resolved URL (legacy `catalogApi.js` used `texture_url`)

Module metadata stores `laminateId`, `textureUrl`, `laminateCode`, and `primaryImagePath` so existing furniture configurations continue to work.

## Scripts

```bash
# Phase 2 — validate and write report
npm run validate:greenlam

# Phase 4 — validate + import into MySQL
npm run import:greenlam

# Dry run (validation only, no DB writes)
npx tsx scripts/import-greenlam-catalog.ts --dry-run
```

Validation report: `docs/migration/greenlam-validation-report.json`

## API endpoints

| Method | Path | Auth | Description |
|--------|------|------|-------------|
| GET | `/v1/laminates` | Yes | List with search, brand, finish, catalog filters + pagination |
| GET | `/v1/laminates/brands` | Yes | Distinct brands |
| GET | `/v1/laminates/:id` | Yes | Single laminate by legacy ID |
| GET | `/v1/laminates/files/:filename` | No | Serve swatch image from legacy assets folder |

Query parameters for list: `search`, `brand`, `category` (alias for catalog), `catalog`, `finish`, `status`, `page`, `pageSize`.

## Frontend

Reusable components in `apps/web/src/features/laminates/`:

- `LaminatePicker` — modal grid with search, brand/finish filters, thumbnails
- `ModuleLaminateField` — integrated into module properties panel

## Future catalog imports

Use the same pattern:

1. Add brand JSON under legacy data path
2. Extend `scripts/import-greenlam-catalog.ts` or add `import-{brand}-catalog.ts`
3. Set `catalogSource` column (e.g. `merino`, `century`)
4. Reuse image serving and API filters
