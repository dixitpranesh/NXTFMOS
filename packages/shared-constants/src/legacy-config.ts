/**
 * Legacy FMOS V2 → Next Gen FMOS mapping and platform config keys.
 * Source: C:\xampp\htdocs\FMOSV2\frontend\data (read-only during migration).
 */

import type { FurnitureType } from './engineering.js';

/** Platform config keys stored in `platform_config_entries` */
export const PLATFORM_CONFIG_KEYS = [
  'rule_constants',
  'furniture_rules',
  'module_mappings',
  'sections',
  'components',
  'section_panels',
  'placement_rules',
  'room_types',
  'material_library',
  'finish_library',
  'hardware_catalog',
  'finish_rules',
  'material_rules',
  'hardware_rules',
  'structural_rules',
  'configuration_rules',
  'cost_rules',
  'ergonomics_rules',
  'manufacturing_optimization',
  'design_collections',
  'metadata_engine',
  'domain_id_registry',
  'substrate_registry',
  'carcass_topology_registry',
  'dkb_feature_flags',
  'tv_unit_rules',
  'tv_unit_sections',
  'tv_unit_presets',
  'wardrobe_presets',
  'greenlam_catalog',
  'cnc_profiles',
] as const;

export type PlatformConfigKey = (typeof PLATFORM_CONFIG_KEYS)[number];

export const PLATFORM_CONFIG_CATEGORIES = [
  'constants',
  'composition',
  'taxonomy',
  'catalog',
  'rules',
  'presets',
  'optimization',
  'dkb',
] as const;

export type PlatformConfigCategory = (typeof PLATFORM_CONFIG_CATEGORIES)[number];

/** Legacy module_mappings keys → Next Gen `FurnitureType` where applicable */
export const LEGACY_MODULE_TO_FURNITURE_TYPE: Partial<Record<string, FurnitureType>> = {
  kitchen_base: 'base_cabinet',
  kitchen_wall: 'wall_cabinet',
  kitchen_tall: 'tall_cabinet',
  kitchen_corner: 'corner_base_cabinet',
  kitchen_corner_l: 'corner_base_cabinet',
  kitchen_corner_blind: 'corner_base_cabinet',
  wardrobe: 'wardrobe_carcass',
  tv_unit: 'tv_unit',
  study_unit: 'study_unit',
  vanity_unit: 'vanity_base',
  bookshelf: 'open_shelf',
  display_unit: 'open_shelf',
  shoe_cabinet: 'base_cabinet',
  bedside_table: 'base_cabinet',
  crockery_unit: 'base_cabinet',
  bar_unit: 'base_cabinet',
  utility_cabinet: 'tall_cabinet',
  linen_cupboard: 'tall_cabinet',
  filing_cabinet: 'drawer_unit',
  dresser: 'drawer_unit',
  sideboard: 'base_cabinet',
  media_console: 'tv_unit',
  wall_shelf: 'open_shelf',
  linear_trim: 'filler_panel',
  worktop_continuous: 'countertop_support',
  murphy_bed_unit: 'tall_cabinet',
  laundry_unit: 'tall_cabinet',
  walk_in_closet: 'wardrobe_carcass',
  modular_closet: 'wardrobe_carcass',
};

/** Legacy material-library id → GlobalMaterial.code */
export const LEGACY_MATERIAL_TO_GLOBAL_CODE: Record<string, string> = {
  particle_board: 'particle_board_18',
  mdf: 'mdf_18',
  hdhmr: 'hdhmr_18',
  plywood: 'plywood_18',
  marine_ply: 'marine_ply_18',
  block_board: 'block_board_18',
  solid_wood: 'solid_wood_25',
  aluminium: 'aluminium_3',
  glass: 'glass_8',
  stone: 'stone_20',
  quartz: 'quartz_20',
  acrylic: 'acrylic_8',
};

export interface LegacyFileManifestEntry {
  sourceFile: string;
  configKey: PlatformConfigKey;
  category: PlatformConfigCategory;
  migrateAs: 'platform_config' | 'global_material' | 'hardware_catalog' | 'billing_matrix' | 'rule_enrichment' | 'documentation_only';
  description: string;
}

export const LEGACY_DATA_MANIFEST: LegacyFileManifestEntry[] = [
  { sourceFile: 'ruleConstants.json', configKey: 'rule_constants', category: 'constants', migrateAs: 'platform_config', description: 'Manufacturing thickness, sheet, spatial, CNC constants' },
  { sourceFile: 'furnitureRules.json', configKey: 'furniture_rules', category: 'rules', migrateAs: 'platform_config', description: 'Unified material/dimensional/structural rule constants' },
  { sourceFile: 'moduleMappings.json', configKey: 'module_mappings', category: 'composition', migrateAs: 'platform_config', description: 'Module type → allowed sections, layouts, dimensions' },
  { sourceFile: 'sections.json', configKey: 'sections', category: 'composition', migrateAs: 'platform_config', description: 'Universal section library (~72 types)' },
  { sourceFile: 'components.json', configKey: 'components', category: 'taxonomy', migrateAs: 'platform_config', description: 'Room canvas component catalog' },
  { sourceFile: 'sectionPanels.json', configKey: 'section_panels', category: 'composition', migrateAs: 'platform_config', description: 'Section → panel cut formulas' },
  { sourceFile: 'placementRules.json', configKey: 'placement_rules', category: 'taxonomy', migrateAs: 'platform_config', description: 'Canvas placement snap/clearance rules' },
  { sourceFile: 'roomTypes.json', configKey: 'room_types', category: 'taxonomy', migrateAs: 'platform_config', description: 'Room type definitions and defaults' },
  { sourceFile: 'material-library.json', configKey: 'material_library', category: 'catalog', migrateAs: 'global_material', description: 'Substrate intelligence library' },
  { sourceFile: 'finish-library.json', configKey: 'finish_library', category: 'catalog', migrateAs: 'platform_config', description: 'Finish types and compatibility' },
  { sourceFile: 'greenlam.json', configKey: 'greenlam_catalog', category: 'catalog', migrateAs: 'platform_config', description: 'Greenlam laminate SKU catalog' },
  { sourceFile: 'hardware-catalog.json', configKey: 'hardware_catalog', category: 'catalog', migrateAs: 'hardware_catalog', description: 'Hardware SKU catalog (~65 items)' },
  { sourceFile: 'hardware-rules.json', configKey: 'hardware_rules', category: 'rules', migrateAs: 'platform_config', description: 'Hardware compatibility rules HRD001+' },
  { sourceFile: 'material-rules.json', configKey: 'material_rules', category: 'rules', migrateAs: 'platform_config', description: 'Material span and context rules' },
  { sourceFile: 'finish-rules.json', configKey: 'finish_rules', category: 'rules', migrateAs: 'platform_config', description: 'Finish compatibility rules' },
  { sourceFile: 'structural-rules.json', configKey: 'structural_rules', category: 'rules', migrateAs: 'platform_config', description: 'Structural validation STR001+' },
  { sourceFile: 'configuration-rules.json', configKey: 'configuration_rules', category: 'rules', migrateAs: 'platform_config', description: 'Configuration engine CFG001+' },
  { sourceFile: 'cost-rules.json', configKey: 'cost_rules', category: 'rules', migrateAs: 'billing_matrix', description: 'ERP costing CST001+' },
  { sourceFile: 'ergonomics-rules.json', configKey: 'ergonomics_rules', category: 'rules', migrateAs: 'platform_config', description: 'Ergonomic rules ERG001+' },
  { sourceFile: 'manufacturing-optimization.json', configKey: 'manufacturing_optimization', category: 'optimization', migrateAs: 'platform_config', description: 'Nesting, cut sequence, edge-band OPT001+' },
  { sourceFile: 'design-collections.json', configKey: 'design_collections', category: 'presets', migrateAs: 'platform_config', description: 'Curated design presets' },
  { sourceFile: 'metadata-engine.json', configKey: 'metadata_engine', category: 'presets', migrateAs: 'platform_config', description: 'AI/NLP metadata taxonomy' },
  { sourceFile: 'domain-id-registry.json', configKey: 'domain_id_registry', category: 'dkb', migrateAs: 'platform_config', description: 'DKB domain ID registry' },
  { sourceFile: 'substrate-registry.json', configKey: 'substrate_registry', category: 'dkb', migrateAs: 'platform_config', description: 'DKB substrate physics' },
  { sourceFile: 'carcass-topology-registry.json', configKey: 'carcass_topology_registry', category: 'dkb', migrateAs: 'platform_config', description: 'Carcass topology Case A/B' },
  { sourceFile: 'dkb-feature-flags.json', configKey: 'dkb_feature_flags', category: 'dkb', migrateAs: 'platform_config', description: 'DKB rollout feature flags' },
  { sourceFile: 'tv-unit-rules.json', configKey: 'tv_unit_rules', category: 'rules', migrateAs: 'platform_config', description: 'TV-domain rules (canonical; legacy JS duplicates)' },
  { sourceFile: 'tv-unit-sections.json', configKey: 'tv_unit_sections', category: 'composition', migrateAs: 'platform_config', description: 'TV-specific section catalog' },
  { sourceFile: 'tv-unit-presets.json', configKey: 'tv_unit_presets', category: 'presets', migrateAs: 'platform_config', description: 'TV layout presets' },
  { sourceFile: 'WardrobePresets.json', configKey: 'wardrobe_presets', category: 'presets', migrateAs: 'platform_config', description: 'Wardrobe designer presets' },
  { sourceFile: 'cncProfiles.json', configKey: 'cnc_profiles', category: 'optimization', migrateAs: 'platform_config', description: 'CNC machine profiles' },
  { sourceFile: 'master_furniture.md', configKey: 'rule_constants', category: 'constants', migrateAs: 'documentation_only', description: 'Reference taxonomy — not loaded at runtime in legacy' },
];
