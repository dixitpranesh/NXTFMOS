/**
 * Q-028: 17 furniture types — seeded from global rule catalog.
 * G-04 product sign-off pending; types align with modular kitchen/wardrobe MVP set.
 */
export const FURNITURE_TYPES = [
  'base_cabinet',
  'wall_cabinet',
  'tall_cabinet',
  'corner_base_cabinet',
  'corner_wall_cabinet',
  'drawer_unit',
  'shutter_door',
  'open_shelf',
  'loft_cabinet',
  'vanity_base',
  'wardrobe_carcass',
  'wardrobe_shutter',
  'study_unit',
  'tv_unit',
  'countertop_support',
  'filler_panel',
  'plinth',
] as const;

export type FurnitureType = (typeof FURNITURE_TYPES)[number];

export const DEFAULT_FURNITURE_TYPE: FurnitureType = 'base_cabinet';

export const RULE_SCHEMA_VERSION = 'structural_rule_v1';

export const PANEL_ROLES = ['left', 'right', 'top', 'bottom', 'back', 'shelf', 'divider'] as const;
export type PanelRole = (typeof PANEL_ROLES)[number];

/** FRD §8 — default sheet size (mm) */
export const DEFAULT_SHEET_LENGTH_MM = 2440;
export const DEFAULT_SHEET_WIDTH_MM = 1220;

/** sq mm per sq ft for BOM area conversion */
export const SQ_MM_PER_SQ_FT = 92903.04;

/** Default intra-state GST (A-IMP-05) */
export const DEFAULT_GST_RATE_PERCENT = 18;

/** Default margin multiplier when billing matrix absent (GAP-05 placeholder) */
export const DEFAULT_MARGIN_MULTIPLIER = 0.15;
