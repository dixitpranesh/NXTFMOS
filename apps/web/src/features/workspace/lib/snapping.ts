import { SNAP_GRID_MM, SNAP_WALL_ENDPOINT_MM } from '@fmos/shared-constants';

export interface Point {
  x: number;
  y: number;
}

export interface WallSegment {
  id: string;
  start: Point;
  end: Point;
}

function distance(a: Point, b: Point) {
  return Math.hypot(a.x - b.x, a.y - b.y);
}

function snapToGrid(value: number, grid = SNAP_GRID_MM) {
  return Math.round(value / grid) * grid;
}

export function snapPoint(
  point: Point,
  walls: WallSegment[],
  excludeWallId?: string,
): Point {
  let snapped = {
    x: snapToGrid(point.x),
    y: snapToGrid(point.y),
  };

  for (const wall of walls) {
    if (wall.id === excludeWallId) continue;
    for (const endpoint of [wall.start, wall.end]) {
      if (distance(snapped, endpoint) <= SNAP_WALL_ENDPOINT_MM) {
        return { ...endpoint };
      }
    }
  }

  return snapped;
}

export function projectPointOnWall(point: Point, wall: WallSegment) {
  const dx = wall.end.x - wall.start.x;
  const dy = wall.end.y - wall.start.y;
  const lenSq = dx * dx + dy * dy;
  if (lenSq === 0) return { offsetMm: 0, t: 0, point: wall.start };

  const t = Math.max(
    0,
    Math.min(1, ((point.x - wall.start.x) * dx + (point.y - wall.start.y) * dy) / lenSq),
  );

  const projected = {
    x: wall.start.x + t * dx,
    y: wall.start.y + t * dy,
  };

  const wallLen = Math.sqrt(lenSq);
  return { offsetMm: t * wallLen, t, point: projected };
}

export function buildAttachmentRef(wallId: string, offsetMm: number) {
  return `wall:${wallId};offset=${offsetMm.toFixed(2)}`;
}
