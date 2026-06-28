/** Spatial hierarchy node types — REQ-CAD-001 */
export const SPATIAL_NODE_TYPES = [
  'building',
  'floor',
  'room',
  'wall',
  'module',
] as const;

export type SpatialNodeType = (typeof SPATIAL_NODE_TYPES)[number];

/** Valid parent type for each node type; null = root (parentId must be null) */
export const SPATIAL_PARENT_RULES: Record<SpatialNodeType, SpatialNodeType | null> = {
  building: null,
  floor: 'building',
  room: 'floor',
  wall: 'room',
  module: 'wall',
};

/** Child types allowed under each node type */
export const SPATIAL_CHILD_RULES: Record<SpatialNodeType, readonly SpatialNodeType[]> = {
  building: ['floor'],
  floor: ['room'],
  room: ['wall'],
  wall: ['module'],
  module: [],
};

/** GAP-15 / A-IMP-06 documented snap tolerances */
export const SNAP_GRID_MM = 10;
export const SNAP_WALL_ENDPOINT_MM = 5;

export const QUOTE_STATUSES = ['draft', 'pending_review', 'approved', 'sent_to_factory'] as const;

export type QuoteStatus = (typeof QUOTE_STATUSES)[number];
