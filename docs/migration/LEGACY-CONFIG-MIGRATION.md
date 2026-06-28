# Legacy Furniture Configuration Migration — Analysis & Guide

**Source (read-only):** `C:\xampp\htdocs\FMOSV2\frontend\data`  
**Target:** Next Gen FMOS (React + Node.js + MySQL + Prisma)  
**Status:** Phase 1–7 implemented; Phase 8 validation partial  
**Date:** June 29, 2026

---

## Executive Summary

The legacy FMOS V2 `frontend/data` folder contains **32 files** (~33,500 lines of JSON) that drive modular furniture design, validation, costing, and manufacturing. This migration:

1. **Analyzes** every file and maps it to the new architecture
2. **Imports** relational data (materials, hardware, billing) into MySQL tables
3. **Stores** large rule/composition JSON bundles in `platform_config_entries`
4. **Exposes** configuration via REST APIs (`/v1/config`, `/v1/catalog`)
5. **Provides** React hooks (`usePlatformConfig`) — no direct file access from UI

**Run migration:**

```bash
npx prisma db push          # if platform_config_entries table missing
npm run migrate:legacy-config
```

---

## Phase 1 — Legacy Data Inventory

### Folder Structure

```
C:\xampp\htdocs\FMOSV2\frontend\data\
├── (flat — no subfolders)
├── 31 × JSON configuration files
└── 1 × master_furniture.md (documentation only)
```

### Complete File Inventory

| File | Purpose | Used By (Legacy) | Migration Strategy |
|------|---------|------------------|-------------------|
| `moduleMappings.json` | Module type → sections, layouts, dimensions | SectionLibrary, FurnitureTypeRegistry | `platform_config_entries` → `module_mappings` |
| `sections.json` | ~72 universal section types | SectionLibrary, sectionPanels | `platform_config` → `sections` |
| `components.json` | ~62 room canvas components | componentLibrary | `platform_config` → `components` |
| `sectionPanels.json` | Section → panel cut formulas | componentLibrary, BOM | `platform_config` → `section_panels` |
| `placementRules.json` | Canvas snap/clearance | componentLibrary | `platform_config` → `placement_rules` |
| `roomTypes.json` | Room definitions | componentLibrary | `platform_config` → `room_types` |
| `ruleConstants.json` | Thickness, sheet, CNC constants | Backend RuleConstantsLoader, ParametricEngine | `platform_config` → `rule_constants` + enrich `GlobalRuleCatalog` |
| `furnitureRules.json` | Unified cross-cutting rules | FurnitureRuleValidator | `platform_config` → `furniture_rules` |
| `material-library.json` | 12 substrate definitions | MaterialLibrary, catalogApi | **`global_materials`** + `material_library` config |
| `finish-library.json` | 10 finish types | FinishLibrary | `platform_config` → `finish_library` |
| `greenlam.json` | 15 laminate SKUs | catalogApi | `platform_config` → `greenlam_catalog` |
| `hardware-catalog.json` | ~65 hardware SKUs | HardwareLibrary, CostEngine | **`hardware_catalog`** table + JSON backup |
| `hardware-rules.json` | HRD001+ compatibility | HardwareCompatibilityEngine | `platform_config` → `hardware_rules` |
| `material-rules.json` | MAT001+ span rules | MaterialRuleEngine | `platform_config` → `material_rules` |
| `finish-rules.json` | FIN001+ rules | FinishCompatibilityEngine | `platform_config` → `finish_rules` |
| `structural-rules.json` | STR001+ validation | StructuralEngine | `platform_config` → `structural_rules` |
| `configuration-rules.json` | CFG001+ engine | ConfigurationEngine | `platform_config` → `configuration_rules` |
| `cost-rules.json` | CST001+ costing | CostEngine, QuotationEngine | **`billing_matrices`** + `cost_rules` config |
| `ergonomics-rules.json` | ERG001+ rules | ErgonomicsEngine | `platform_config` → `ergonomics_rules` |
| `manufacturing-optimization.json` | OPT001+ nesting | ManufacturingOptimizationEngine (API) | `platform_config` → `manufacturing_optimization` |
| `design-collections.json` | 7 curated presets | CollectionEngine | `platform_config` → `design_collections` |
| `metadata-engine.json` | AI/NLP taxonomy | ClientBriefResolver | `platform_config` → `metadata_engine` |
| `domain-id-registry.json` | DKB domain IDs | domainIdResolver | `platform_config` → `domain_id_registry` |
| `substrate-registry.json` | DKB substrate physics | substrateRegistry | `platform_config` → `substrate_registry` |
| `carcass-topology-registry.json` | Carcass Case A/B | carcassTopology | `platform_config` → `carcass_topology_registry` |
| `dkb-feature-flags.json` | DKB rollout flags | dkbFeatureFlags | `platform_config` → `dkb_feature_flags` |
| `tv-unit-rules.json` | TV001+ rules | TVUnitRuleEngine (hardcoded duplicate) | `platform_config` → `tv_unit_rules` |
| `tv-unit-sections.json` | TV section catalog | Not loaded in legacy JS | `platform_config` → `tv_unit_sections` |
| `tv-unit-presets.json` | TV layout presets | Not loaded in legacy JS | `platform_config` → `tv_unit_presets` |
| `WardrobePresets.json` | Wardrobe presets | PresetLoader (fetch) | `platform_config` → `wardrobe_presets` |
| `cncProfiles.json` | CNC machine profiles | CNC API (not file loader) | `platform_config` → `cnc_profiles` |
| `master_furniture.md` | Taxonomy reference | Documentation only | **Not migrated** |

---

## Phase 2 — Data Model Relationships

### Core Design-to-Manufacturing Chain

```
roomTypes → components → moduleMappings → sections → sectionPanels
                ↓              ↓
         placementRules   furnitureRules + ruleConstants
                ↓              ↓
         material-library → material-rules → finish-library → finish-rules
                ↓
         hardware-catalog → hardware-rules → cost-rules → BOM
```

### Parent-Child Relationships

| Parent | Child | Relationship |
|--------|-------|--------------|
| `module_mappings` | `sections` | `allowed_sections` references section IDs |
| `sections` | `section_panels` | Panel formulas per section type |
| `components` | `module_mappings` | `moduleType` foreign key |
| `material-library` | `material-rules` | Rules reference material IDs |
| `finish-library` | `finish-rules` | Rules reference finish types |
| `hardware-catalog` | `hardware-rules` | Rules reference SKU/category |

### Duplicated / Embedded Logic

| Issue | Legacy Behavior | New App Approach |
|-------|-----------------|------------------|
| TV rules in JS + JSON | `TVUnitRuleEngine.js` hardcodes tables | Store canonical JSON; refactor engine to load from API |
| `ROOM_TYPES` constant + `roomTypes.json` | Potential drift | Single source: `room_types` config API |
| `ruleConstants` frontend + backend | Mirrored in PHP + JS | `platform_config` + shared constants package |
| 41 module types vs 17 `FURNITURE_TYPES` | Legacy has more module keys | `LEGACY_MODULE_TO_FURNITURE_TYPE` mapping in `shared-constants` |

---

## Phase 3 — Business Rules Extracted

### Manufacturing Constants (`ruleConstants.json`)

| Category | Key Values |
|----------|------------|
| Thickness | carcass_T=18, back_Tb=6, drawer_Td=15, gap_G=3 |
| Sheet | 2440×1220mm, margin 10mm, panel gap 5mm |
| Spatial | grid 50mm, walkway 800mm clearance |
| CNC | feed 3000, plunge 1500, hinge cup 35mm, shelf pin 32mm pitch |
| BOM | waste factor 0.15, target utilization 0.85 |

### Dimensional Rules (`furnitureRules.json`)

- Module limits: W 150–2400, H 200–2700, D 150–800 mm
- Per-type overrides: wardrobe depth 570–800, tv_wall_unit width 2400–6000

### Rule Engines (by prefix)

| Prefix | File | Count | Domain |
|--------|------|-------|--------|
| STR | structural-rules | 75 | Deflection, stability, tip-over |
| CFG | configuration-rules | 75 | Doors, hardware deps, dimensions |
| MAT | material-rules | 50+ | Span, context, procurement |
| FIN | finish-rules | 59 | Substrate compatibility |
| HRD | hardware-rules | 69 | Hinges, runners, lift systems |
| CST | cost-rules | 99 | Rates, margins, waste |
| ERG | ergonomics-rules | 99 | Kitchen, wardrobe, accessibility |
| OPT | manufacturing-optimization | 99 | Nesting, edge-band, grain |
| TV | tv-unit-rules | 50+ | Viewing distance, ventilation |

---

## Phase 4 — New Storage Strategy

| Legacy Data | Storage | Rationale |
|-------------|---------|-----------|
| Material substrates (12) | `global_materials` table | Relational; referenced by BOM, panels, pricing |
| Hardware SKUs (~65) | `hardware_catalog` table | Queryable; future BOM integration |
| Cost margin/GST/labor | `billing_matrices` table | Relational pricing; org overrides possible |
| Manufacturing rule params | `global_rule_catalog.manufacturingRuleJson` | Validated Zod schema; per furniture type |
| Sections, modules, panels | `platform_config_entries` | Deep hierarchical JSON; normalize later |
| Rule engines (STR, CFG, MAT…) | `platform_config_entries` | Rule engine not yet ported; preserve intact |
| Presets (wardrobe, TV, collections) | `platform_config_entries` | Template seed source (future) |
| DKB registries | `platform_config_entries` | Feature-flagged rollout data |
| Greenlam SKUs | `platform_config_entries` | Visual catalog; images remain legacy assets |
| CNC profiles | `platform_config_entries` | Until machine profile API is built |
| `master_furniture.md` | Not stored | Reference documentation only |

---

## Phase 5 — Database Migration (Implemented)

### New Table

```prisma
model PlatformConfigEntry {
  configKey     String @unique   // e.g. "sections", "module_mappings"
  category      String          // composition, rules, catalog, etc.
  payload       Json            // full legacy JSON
  sourceFile    String?         // original filename
  checksum      String?         // SHA-256 for drift detection
}
```

### Enriched Existing Tables

| Table | Records After Migration |
|-------|------------------------|
| `global_materials` | 12 (from material-library) |
| `hardware_catalog` | 62 global SKUs |
| `billing_matrices` | 1 (margin/GST/labor from cost-rules) |
| `global_rule_catalog` | 17 (enriched with legacy thickness defaults) |
| `platform_config_entries` | 31 JSON bundles |

### Migration Script

`scripts/migrate-legacy-config.ts` — idempotent upserts, SHA-256 checksums, dry-run support.

---

## Phase 6 — Backend Integration (Implemented)

| Endpoint | Purpose |
|----------|---------|
| `GET /v1/config/catalog` | List loaded configuration keys |
| `GET /v1/config/:key` | Get configuration payload (cached 1hr) |
| `GET /v1/catalog/materials` | List global materials |
| `GET /v1/catalog/hardware` | List global hardware SKUs |

**Permission:** `projects.read` (any designer+ role)

**Files:**
- `apps/api/src/modules/config/config.service.ts`
- `apps/api/src/modules/config/config.routes.ts`

---

## Phase 7 — Frontend Integration (Implemented)

```typescript
import { usePlatformConfig } from '@/features/config/hooks/usePlatformConfig';

// In a component:
const { data: sections } = usePlatformConfig('sections');
const { data: moduleMappings } = usePlatformConfig('module_mappings');
```

**Do not** import legacy JSON files directly in React components.

---

## Phase 8 — Validation & Migration Report

### Migration Results (Live Run)

See `docs/migration/legacy-migration-report.json`:

| Metric | Count |
|--------|------:|
| Platform config entries | 31 |
| Global materials | 12 |
| Hardware SKUs | 62 |
| Rule catalog enriched | 17 |
| Billing matrix updated | Yes |

### Not Yet Migrated / Deferred

| Item | Reason | Recommendation |
|------|--------|----------------|
| Legacy images/PDFs in greenlam | Static assets outside `data/` | Copy to MinIO; add `assetUrl` in config |
| `master_furniture.md` | Documentation only | Keep as reference doc |
| TV rule engine port | Logic hardcoded in legacy JS | Build `TvRuleService` loading `tv_unit_rules` |
| Section-based panel generation | New app uses 4 panel sets only | Port `sectionPanels` formulas to layout engine |
| 50+ legacy module types | Only 17 map to `FURNITURE_TYPES` | Extend `FURNITURE_TYPES` or use `module_mappings` at runtime |
| Hardware in BOM | Not wired in new app | Extend `BomService` to read `hardware_catalog` |
| Labor rate in BOM | `laborRatePerSqFt` seeded but unused | Wire `BomService` to billing matrix |

### Validation Checklist

- [x] Every legacy JSON file analyzed
- [x] 31/31 JSON configs loaded to database
- [x] Materials imported with code mapping
- [x] Hardware SKUs imported
- [x] APIs return configuration
- [x] React hook available
- [ ] Panel generation matches legacy sectionPanels formulas
- [ ] All 41 module types produce correct layouts
- [ ] Cost engine parity with legacy CST rules
- [ ] TV/wardrobe preset loaders use API

---

## Module Type Mapping (Legacy → Next Gen)

Defined in `packages/shared-constants/src/legacy-config.ts`:

| Legacy Module | Next Gen `FurnitureType` |
|---------------|--------------------------|
| `kitchen_base` | `base_cabinet` |
| `kitchen_wall` | `wall_cabinet` |
| `wardrobe` | `wardrobe_carcass` |
| `tv_unit` | `tv_unit` |
| `study_unit` | `study_unit` |
| … | See `LEGACY_MODULE_TO_FURNITURE_TYPE` |

Unmapped legacy modules (sofa, bed, chair, etc.) remain in `module_mappings` config for future spatial types.

---

## Recommended Next Steps

### P1 — Engine Port

1. Port `SectionLibrary` to load `sections` + `module_mappings` from `usePlatformConfig`
2. Port `StructuralEngine` to evaluate `structural_rules` server-side
3. Wire `BomService` to `hardware_catalog` and `cost_rules`

### P2 — Panel Formula Migration

1. Parse `sectionPanels.json` into panel generation service
2. Replace stub `splitPanelsBySection` with legacy width-split logic

### P3 — Asset Migration

1. Copy Greenlam images to MinIO
2. Update `greenlam_catalog` entries with `storageKey`

---

## Files Created / Modified

| Path | Purpose |
|------|---------|
| `prisma/schema.prisma` | `PlatformConfigEntry` model |
| `prisma/migrations/20250628270000_platform_config/` | Migration SQL |
| `packages/shared-constants/src/legacy-config.ts` | Keys, manifest, mappings |
| `scripts/migrate-legacy-config.ts` | Import script |
| `apps/api/src/modules/config/*` | Config API |
| `apps/web/src/features/config/*` | React hooks |
| `docs/migration/legacy-migration-report.json` | Run report |
| `package.json` | `migrate:legacy-config` script |

---

## Important Notes

- **Legacy files are never modified** — migration is read-only from source path
- Re-run `npm run migrate:legacy-config` safely after legacy updates (checksum-based upsert)
- Set `LEGACY_DATA_PATH` if legacy data is not at default XAMPP path
- Use `--dry-run` to preview without database writes
