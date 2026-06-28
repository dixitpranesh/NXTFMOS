/**
 * Migrate legacy FMOS V2 configuration from read-only source folder into Next Gen FMOS.
 *
 * Usage:
 *   npx tsx scripts/migrate-legacy-config.ts
 *   LEGACY_DATA_PATH=C:\custom\path npx tsx scripts/migrate-legacy-config.ts
 *   npx tsx scripts/migrate-legacy-config.ts --dry-run
 */
import { createHash } from 'node:crypto';
import { readFile, access } from 'node:fs/promises';
import { join, resolve } from 'node:path';
import { PrismaClient } from '@prisma/client';
import {
  DEFAULT_GST_RATE_PERCENT,
  DEFAULT_MARGIN_MULTIPLIER,
  FURNITURE_TYPES,
  LEGACY_DATA_MANIFEST,
  LEGACY_MATERIAL_TO_GLOBAL_CODE,
  LEGACY_MODULE_TO_FURNITURE_TYPE,
  RULE_SCHEMA_VERSION,
  type PlatformConfigKey,
} from '@fmos/shared-constants';
import { defaultManufacturingRule } from '../prisma/seed/engineering.js';

const DEFAULT_LEGACY_PATH = 'C:\\xampp\\htdocs\\FMOSV2\\frontend\\data';

interface MigrationReport {
  analyzed: string[];
  platformConfig: string[];
  materials: number;
  hardware: number;
  rulesEnriched: number;
  billingUpdated: boolean;
  skipped: Array<{ file: string; reason: string }>;
  errors: Array<{ file: string; error: string }>;
}

function sha256(content: string): string {
  return createHash('sha256').update(content).digest('hex');
}

async function readLegacyJson(legacyRoot: string, fileName: string): Promise<unknown> {
  const filePath = join(legacyRoot, fileName);
  await access(filePath);
  const raw = await readFile(filePath, 'utf-8');
  return JSON.parse(raw) as unknown;
}

async function upsertPlatformConfig(
  prisma: PrismaClient,
  entry: {
    configKey: PlatformConfigKey;
    category: string;
    sourceFile: string;
    payload: unknown;
    checksum: string;
    version?: string;
  },
  dryRun: boolean,
): Promise<void> {
  if (dryRun) return;

  const version =
    entry.version ??
    (typeof entry.payload === 'object' &&
    entry.payload !== null &&
    '_meta' in entry.payload &&
    typeof (entry.payload as { _meta?: { version?: string } })._meta?.version === 'string'
      ? (entry.payload as { _meta: { version: string } })._meta.version
      : '1.0.0');

  await prisma.platformConfigEntry.upsert({
    where: { configKey: entry.configKey },
    update: {
      category: entry.category,
      version,
      sourceFile: entry.sourceFile,
      checksum: entry.checksum,
      payload: entry.payload as object,
    },
    create: {
      configKey: entry.configKey,
      category: entry.category,
      version,
      schemaVersion: 'legacy_v2',
      sourceFile: entry.sourceFile,
      checksum: entry.checksum,
      payload: entry.payload as object,
    },
  });
}

async function migrateMaterials(
  prisma: PrismaClient,
  legacyRoot: string,
  report: MigrationReport,
  dryRun: boolean,
): Promise<void> {
  const data = (await readLegacyJson(legacyRoot, 'material-library.json')) as {
    materials: Record<
      string,
      {
        label: string;
        physical_properties?: { default_thickness_mm?: number; density_kg_m3?: number };
        commercial_properties?: { cost_index?: number };
      }
    >;
  };

  const baselineRate = 85;
  let count = 0;

  for (const [legacyId, material] of Object.entries(data.materials)) {
    const code = LEGACY_MATERIAL_TO_GLOBAL_CODE[legacyId];
    if (!code) {
      report.skipped.push({ file: `material-library.json:${legacyId}`, reason: 'No global code mapping' });
      continue;
    }

    const thickness = material.physical_properties?.default_thickness_mm ?? 18;
    const costIndex = material.commercial_properties?.cost_index ?? 1;
    const baseRate = Math.round(baselineRate * costIndex * 100) / 100;

    const rawDensity = material.physical_properties?.density_kg_m3;
    const density =
      typeof rawDensity === 'number'
        ? rawDensity
        : typeof rawDensity === 'object' && rawDensity !== null
          ? Object.values(rawDensity as Record<string, number>).find((v) => typeof v === 'number') ?? null
          : null;

    if (!dryRun) {
      await prisma.globalMaterial.upsert({
        where: { code },
        update: {
          name: `${material.label} ${thickness}mm`,
          baseRate,
          density,
          laminateThickness: thickness >= 12 ? 1 : 0,
          metadata: {
            legacyId,
            migratedFrom: 'material-library.json',
            ...(typeof rawDensity === 'object' && rawDensity !== null
              ? { densityBySpecies: rawDensity }
              : {}),
          },
        },
        create: {
          code,
          name: `${material.label} ${thickness}mm`,
          baseRate,
          density,
          laminateThickness: thickness >= 12 ? 1 : 0,
          metadata: {
            legacyId,
            migratedFrom: 'material-library.json',
            ...(typeof rawDensity === 'object' && rawDensity !== null
              ? { densityBySpecies: rawDensity }
              : {}),
          },
        },
      });
    }
    count++;
  }

  report.materials = count;

  const raw = await readFile(join(legacyRoot, 'material-library.json'), 'utf-8');
  await upsertPlatformConfig(
    prisma,
    {
      configKey: 'material_library',
      category: 'catalog',
      sourceFile: 'material-library.json',
      payload: JSON.parse(raw),
      checksum: sha256(raw),
    },
    dryRun,
  );
  report.platformConfig.push('material_library');
}

async function migrateHardware(
  prisma: PrismaClient,
  legacyRoot: string,
  report: MigrationReport,
  dryRun: boolean,
): Promise<void> {
  const raw = await readFile(join(legacyRoot, 'hardware-catalog.json'), 'utf-8');
  const data = JSON.parse(raw) as {
    items: Record<
      string,
      {
        sku: string;
        name: string;
        commercial?: { unit_price_inr?: number };
        brand?: string;
        category?: string;
        specifications?: Record<string, unknown>;
      }
    >;
  };

  let count = 0;
  const seenSkus = new Set<string>();

  for (const item of Object.values(data.items ?? {})) {
    if (!item.sku || seenSkus.has(item.sku)) continue;
    seenSkus.add(item.sku);

    if (!dryRun) {
      const existing = await prisma.hardwareCatalog.findFirst({
        where: { orgId: null, sku: item.sku },
      });
      const payload = {
        orgId: null as string | null,
        sku: item.sku,
        name: item.name,
        unitRate: item.commercial?.unit_price_inr ?? 0,
        metadata: {
          brand: item.brand,
          category: item.category,
          specifications: item.specifications,
          legacyItemId: item.sku,
        },
      };
      if (existing) {
        await prisma.hardwareCatalog.update({
          where: { id: existing.id },
          data: payload,
        });
      } else {
        await prisma.hardwareCatalog.create({ data: payload });
      }
    }
    count++;
  }

  report.hardware = count;

  await upsertPlatformConfig(
    prisma,
    {
      configKey: 'hardware_catalog',
      category: 'catalog',
      sourceFile: 'hardware-catalog.json',
      payload: JSON.parse(raw),
      checksum: sha256(raw),
    },
    dryRun,
  );
  report.platformConfig.push('hardware_catalog');
}

async function migrateBillingFromCostRules(
  prisma: PrismaClient,
  legacyRoot: string,
  report: MigrationReport,
  dryRun: boolean,
): Promise<void> {
  const raw = await readFile(join(legacyRoot, 'cost-rules.json'), 'utf-8');
  const data = JSON.parse(raw) as {
    margin_defaults?: { standard_margin_pct?: number };
    gst?: { intra_state_cgst_pct?: number; intra_state_sgst_pct?: number };
    labour?: { installation_per_sqft_inr?: number };
  };

  const marginPct = data.margin_defaults?.standard_margin_pct ?? DEFAULT_MARGIN_MULTIPLIER * 100;
  const marginMultiplier = marginPct > 1 ? marginPct / 100 : marginPct;
  const gstRate =
    (data.gst?.intra_state_cgst_pct ?? 9) + (data.gst?.intra_state_sgst_pct ?? 9) ||
    DEFAULT_GST_RATE_PERCENT;
  const laborRate = data.labour?.installation_per_sqft_inr ?? 25;

  if (!dryRun) {
    await prisma.billingMatrix.upsert({
      where: { id: '00000000-0000-4000-8000-000000000001' },
      update: {
        marginMultiplier,
        gstRatePercent: gstRate,
        laborRatePerSqFt: laborRate,
        matrixJson: {
          migratedFrom: 'cost-rules.json',
          legacyCostRules: true,
          fullPayloadRef: 'cost_rules',
        },
      },
      create: {
        id: '00000000-0000-4000-8000-000000000001',
        orgId: null,
        name: 'Legacy Cost Rules Matrix',
        marginMultiplier,
        gstRatePercent: gstRate,
        laborRatePerSqFt: laborRate,
        matrixJson: { migratedFrom: 'cost-rules.json' },
      },
    });
  }

  report.billingUpdated = true;

  await upsertPlatformConfig(
    prisma,
    {
      configKey: 'cost_rules',
      category: 'rules',
      sourceFile: 'cost-rules.json',
      payload: JSON.parse(raw),
      checksum: sha256(raw),
    },
    dryRun,
  );
  report.platformConfig.push('cost_rules');
}

async function enrichRulesFromLegacy(
  prisma: PrismaClient,
  legacyRoot: string,
  report: MigrationReport,
  dryRun: boolean,
): Promise<void> {
  const ruleConstants = (await readLegacyJson(legacyRoot, 'ruleConstants.json')) as {
    thickness?: { carcass_T?: number; back_Tb?: number; gap_G?: number };
    sheet?: { length_mm?: number; width_mm?: number };
  };

  const moduleMappings = (await readLegacyJson(legacyRoot, 'moduleMappings.json')) as {
    module_mappings?: Record<
      string,
      { label?: string; default_dimensions?: { width?: number; height?: number; depth?: number } }
    >;
  };

  const carcassT = ruleConstants.thickness?.carcass_T ?? 18;
  const backTb = ruleConstants.thickness?.back_Tb ?? 6;

  let enriched = 0;

  for (const furnitureType of FURNITURE_TYPES) {
    const legacyEntry = Object.entries(LEGACY_MODULE_TO_FURNITURE_TYPE).find(
      ([, mapped]) => mapped === furnitureType,
    );
    const legacyKey = legacyEntry?.[0];
    const legacyModule = legacyKey ? moduleMappings.module_mappings?.[legacyKey] : undefined;

    const overrides: Record<string, unknown> = {
      panelThicknessMm: carcassT,
      backPanelThicknessMm: backTb,
    };

    if (legacyModule?.default_dimensions?.width) {
      overrides.maxSectionWidthMm = Math.min(
        legacyModule.default_dimensions.width,
        900,
      );
    }

    const ruleJson = defaultManufacturingRule(overrides);

    if (!dryRun) {
      await prisma.globalRuleCatalog.upsert({
        where: { furnitureType },
        update: {
          displayName: legacyModule?.label ?? furnitureType,
          manufacturingRuleJson: ruleJson,
          schemaVersion: RULE_SCHEMA_VERSION,
        },
        create: {
          furnitureType,
          displayName: legacyModule?.label ?? furnitureType,
          manufacturingRuleJson: ruleJson,
          schemaVersion: RULE_SCHEMA_VERSION,
        },
      });
    }
    enriched++;
  }

  report.rulesEnriched = enriched;
}

async function migratePlatformConfigFiles(
  prisma: PrismaClient,
  legacyRoot: string,
  report: MigrationReport,
  dryRun: boolean,
): Promise<void> {
  const handled = new Set([
    'material-library.json',
    'hardware-catalog.json',
    'cost-rules.json',
    'master_furniture.md',
  ]);

  for (const entry of LEGACY_DATA_MANIFEST) {
    if (entry.migrateAs !== 'platform_config' || handled.has(entry.sourceFile)) continue;

    try {
      if (entry.sourceFile.endsWith('.md')) {
        report.skipped.push({ file: entry.sourceFile, reason: 'Markdown documentation only' });
        continue;
      }

      const raw = await readFile(join(legacyRoot, entry.sourceFile), 'utf-8');
      const payload = JSON.parse(raw) as unknown;

      await upsertPlatformConfig(
        prisma,
        {
          configKey: entry.configKey,
          category: entry.category,
          sourceFile: entry.sourceFile,
          payload,
          checksum: sha256(raw),
        },
        dryRun,
      );

      report.platformConfig.push(entry.configKey);
      report.analyzed.push(entry.sourceFile);
    } catch (err) {
      report.errors.push({
        file: entry.sourceFile,
        error: err instanceof Error ? err.message : String(err),
      });
    }
  }
}

async function main() {
  const dryRun = process.argv.includes('--dry-run');
  const legacyRoot = resolve(process.env.LEGACY_DATA_PATH ?? DEFAULT_LEGACY_PATH);

  console.log(`Legacy data path: ${legacyRoot}`);
  console.log(dryRun ? 'DRY RUN — no database writes' : 'LIVE — writing to database');

  try {
    await access(legacyRoot);
  } catch {
    console.error(`Legacy path not found: ${legacyRoot}`);
    console.error('Set LEGACY_DATA_PATH or install legacy FMOS V2 at the default XAMPP path.');
    process.exit(1);
  }

  const prisma = new PrismaClient();
  const report: MigrationReport = {
    analyzed: [],
    platformConfig: [],
    materials: 0,
    hardware: 0,
    rulesEnriched: 0,
    billingUpdated: false,
    skipped: [],
    errors: [],
  };

  try {
    report.analyzed = LEGACY_DATA_MANIFEST.map((e) => e.sourceFile);

    await migrateMaterials(prisma, legacyRoot, report, dryRun);
    await migrateHardware(prisma, legacyRoot, report, dryRun);
    await migrateBillingFromCostRules(prisma, legacyRoot, report, dryRun);
    await enrichRulesFromLegacy(prisma, legacyRoot, report, dryRun);
    await migratePlatformConfigFiles(prisma, legacyRoot, report, dryRun);

    const reportPath = resolve(process.cwd(), 'docs/migration/legacy-migration-report.json');
    if (!dryRun) {
      const { writeFile, mkdir } = await import('node:fs/promises');
      await mkdir(resolve(process.cwd(), 'docs/migration'), { recursive: true });
      await writeFile(reportPath, JSON.stringify({ migratedAt: new Date().toISOString(), legacyRoot, ...report }, null, 2));
      console.log(`Report written: ${reportPath}`);
    }

    console.log('\n=== Migration Summary ===');
    console.log(`Platform config entries: ${report.platformConfig.length}`);
    console.log(`Global materials upserted: ${report.materials}`);
    console.log(`Hardware SKUs upserted: ${report.hardware}`);
    console.log(`Rule catalog entries enriched: ${report.rulesEnriched}`);
    console.log(`Billing matrix updated: ${report.billingUpdated}`);
    if (report.skipped.length) console.log(`Skipped: ${report.skipped.length}`);
    if (report.errors.length) {
      console.error(`Errors: ${report.errors.length}`);
      for (const e of report.errors) console.error(`  - ${e.file}: ${e.error}`);
      process.exit(1);
    }
  } finally {
    await prisma.$disconnect();
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
