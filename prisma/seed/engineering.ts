import type { PrismaClient } from '@prisma/client';
import {
  DEFAULT_GST_RATE_PERCENT,
  DEFAULT_MARGIN_MULTIPLIER,
  FURNITURE_TYPES,
  RULE_SCHEMA_VERSION,
} from '@fmos/shared-constants';
import type { ManufacturingRuleJson } from '@fmos/shared-validation';

export function defaultManufacturingRule(
  overrides: Partial<ManufacturingRuleJson> = {},
): ManufacturingRuleJson {
  return {
    carcassReductionMarginMm: 2,
    panelThicknessMm: 18,
    backPanelThicknessMm: 6,
    topLaminateThicknessMm: 1,
    bottomLaminateThicknessMm: 1,
    defaultMaterialCode: 'particle_board_18',
    panelSet: 'standard_box',
    maxSectionWidthMm: 900,
    edgeBandOnExposed: true,
    edgeBandRatePerMm: 0.05,
    ...overrides,
  };
}

const FURNITURE_RULE_OVERRIDES: Record<string, Partial<ManufacturingRuleJson>> = {
  wall_cabinet: { panelSet: 'wall_box' },
  corner_wall_cabinet: { panelSet: 'wall_box' },
  loft_cabinet: { panelSet: 'wall_box' },
  open_shelf: { panelSet: 'open_shelf' },
  filler_panel: { panelSet: 'filler' },
  plinth: { panelSet: 'filler', panelThicknessMm: 16 },
};

const FURNITURE_DISPLAY_NAMES: Record<string, string> = {
  base_cabinet: 'Base Cabinet',
  wall_cabinet: 'Wall Cabinet',
  tall_cabinet: 'Tall Cabinet',
  corner_base_cabinet: 'Corner Base Cabinet',
  corner_wall_cabinet: 'Corner Wall Cabinet',
  drawer_unit: 'Drawer Unit',
  shutter_door: 'Shutter Door',
  open_shelf: 'Open Shelf',
  loft_cabinet: 'Loft Cabinet',
  vanity_base: 'Vanity Base',
  wardrobe_carcass: 'Wardrobe Carcass',
  wardrobe_shutter: 'Wardrobe Shutter',
  study_unit: 'Study Unit',
  tv_unit: 'TV Unit',
  countertop_support: 'Countertop Support',
  filler_panel: 'Filler Panel',
  plinth: 'Plinth',
};

export async function seedGlobalMaterials(prisma: PrismaClient) {
  const materials = [
    {
      code: 'particle_board_18',
      name: 'Particle Board 18mm',
      baseRate: 85,
      density: 650,
      laminateThickness: 1,
    },
    {
      code: 'mdf_18',
      name: 'MDF 18mm',
      baseRate: 95,
      density: 720,
      laminateThickness: 1,
    },
    {
      code: 'plywood_18',
      name: 'Commercial Plywood 18mm',
      baseRate: 120,
      density: 680,
      laminateThickness: 1,
    },
    {
      code: 'back_panel_6',
      name: 'Back Panel 6mm',
      baseRate: 45,
      density: 600,
      laminateThickness: 0,
    },
  ];

  for (const m of materials) {
    await prisma.globalMaterial.upsert({
      where: { code: m.code },
      update: {
        name: m.name,
        baseRate: m.baseRate,
        density: m.density,
        laminateThickness: m.laminateThickness,
      },
      create: {
        code: m.code,
        name: m.name,
        baseRate: m.baseRate,
        density: m.density,
        laminateThickness: m.laminateThickness,
      },
    });
  }

  console.log(`Seeded ${materials.length} global materials`);
}

export async function seedGlobalRuleCatalog(prisma: PrismaClient) {
  for (const furnitureType of FURNITURE_TYPES) {
    const ruleJson = defaultManufacturingRule(FURNITURE_RULE_OVERRIDES[furnitureType] ?? {});
    await prisma.globalRuleCatalog.upsert({
      where: { furnitureType },
      update: {
        displayName: FURNITURE_DISPLAY_NAMES[furnitureType] ?? furnitureType,
        manufacturingRuleJson: ruleJson,
        schemaVersion: RULE_SCHEMA_VERSION,
      },
      create: {
        furnitureType,
        displayName: FURNITURE_DISPLAY_NAMES[furnitureType] ?? furnitureType,
        manufacturingRuleJson: ruleJson,
        schemaVersion: RULE_SCHEMA_VERSION,
      },
    });
  }

  console.log(`Seeded ${FURNITURE_TYPES.length} global rule catalog entries (Q-028)`);
}

export async function seedBillingMatrix(prisma: PrismaClient) {
  await prisma.billingMatrix.upsert({
    where: { id: '00000000-0000-4000-8000-000000000001' },
    update: {
      marginMultiplier: DEFAULT_MARGIN_MULTIPLIER,
      gstRatePercent: DEFAULT_GST_RATE_PERCENT,
    },
    create: {
      id: '00000000-0000-4000-8000-000000000001',
      orgId: null,
      name: 'Default MVP Matrix',
      marginMultiplier: DEFAULT_MARGIN_MULTIPLIER,
      gstRatePercent: DEFAULT_GST_RATE_PERCENT,
      laborRatePerSqFt: 25,
      matrixJson: { note: 'GAP-05 placeholder — pending product sign-off' },
    },
  });

  console.log('Seeded default billing matrix');
}

export async function seedHardwareCatalog(prisma: PrismaClient) {
  const items = [
    { sku: 'HINGE-SOFT-110', name: 'Soft Close Hinge 110°', unitRate: 45 },
    { sku: 'SLIDE-450', name: 'Drawer Slide 450mm', unitRate: 320 },
    { sku: 'HANDLE-128', name: 'Handle 128mm', unitRate: 85 },
  ];

  for (const item of items) {
    const existing = await prisma.hardwareCatalog.findFirst({
      where: { orgId: null, sku: item.sku },
    });
    if (!existing) {
      await prisma.hardwareCatalog.create({
        data: { orgId: null, ...item },
      });
    }
  }

  console.log(`Seeded ${items.length} global hardware catalog items`);
}

export async function seedEngineering(prisma: PrismaClient) {
  await seedGlobalMaterials(prisma);
  await seedGlobalRuleCatalog(prisma);
  await seedBillingMatrix(prisma);
  await seedHardwareCatalog(prisma);
}
