interface RoomPolygon {
  label: string;
  points: Array<{ x: number; y: number }>;
}

interface WallSegment {
  label: string;
  start: { x: number; y: number };
  end: { x: number; y: number };
}

export interface FloorPlanInput {
  projectName: string;
  rooms: RoomPolygon[];
  walls: WallSegment[];
}

export function buildFloorPlanInput(
  projectName: string,
  nodes: Array<{ nodeType: string; geometry: unknown }>,
): FloorPlanInput {
  const rooms: RoomPolygon[] = [];
  const walls: WallSegment[] = [];

  for (const node of nodes) {
    const geometry = node.geometry as Record<string, unknown>;
    if (node.nodeType === 'room' && Array.isArray(geometry.polygon)) {
      rooms.push({
        label: String(geometry.label ?? 'Room'),
        points: geometry.polygon as Array<{ x: number; y: number }>,
      });
    }
    if (node.nodeType === 'wall' && geometry.start && geometry.end) {
      walls.push({
        label: String(geometry.label ?? 'Wall'),
        start: geometry.start as { x: number; y: number },
        end: geometry.end as { x: number; y: number },
      });
    }
  }

  return { projectName, rooms, walls };
}

export function generateFloorPlanSvg(input: FloorPlanInput): string {
  const lines: string[] = [
    `<?xml version="1.0" encoding="UTF-8"?>`,
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 5000 4000">`,
    `<title>${escapeXml(input.projectName)} Floor Plan</title>`,
  ];

  for (const room of input.rooms) {
    const points = room.points.map((p) => `${p.x},${p.y}`).join(' ');
    lines.push(
      `<polygon points="${points}" fill="#e8f0fe" stroke="#1e40af" stroke-width="20" />`,
      `<text x="${room.points[0]?.x ?? 0}" y="${(room.points[0]?.y ?? 0) - 40}" font-size="120">${escapeXml(room.label)}</text>`,
    );
  }

  for (const wall of input.walls) {
    lines.push(
      `<line x1="${wall.start.x}" y1="${wall.start.y}" x2="${wall.end.x}" y2="${wall.end.y}" stroke="#334155" stroke-width="30" />`,
    );
  }

  lines.push('</svg>');
  return lines.join('\n');
}

export function generateFloorPlanDxf(input: FloorPlanInput): string {
  const lines = ['0', 'SECTION', '2', 'ENTITIES'];

  for (const room of input.rooms) {
    if (room.points.length < 3) {
      continue;
    }
    lines.push('0', 'LWPOLYLINE', '90', String(room.points.length), '70', '1');
    for (const point of room.points) {
      lines.push('10', String(point.x), '20', String(-point.y));
    }
  }

  for (const wall of input.walls) {
    lines.push(
      '0', 'LINE',
      '10', String(wall.start.x),
      '20', String(-wall.start.y),
      '11', String(wall.end.x),
      '21', String(-wall.end.y),
    );
  }

  lines.push('0', 'ENDSEC', '0', 'EOF');
  return lines.join('\n');
}

/** Valid 1×1 PNG stub — full rasterization deferred; SVG/DXF are authoritative (REQ-CAD-006) */
export function generateFloorPlanPngBuffer(_svg: string): Buffer {
  return Buffer.from(
    'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJ1AAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==',
    'base64',
  );
}

function escapeXml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}
