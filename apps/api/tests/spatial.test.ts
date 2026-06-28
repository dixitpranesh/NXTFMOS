import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import { buildServer } from '../src/server.js';
import type { FastifyInstance } from 'fastify';
import { buildAttachmentRefV3 } from '../src/modules/spatial/spatial.validation.js';

describe('Spatial Core Integration', () => {
  let app: FastifyInstance;
  let token: string;
  let projectId: string;
  let buildingId: string;
  let floorId: string;
  let roomId: string;
  let wallId: string;

  beforeAll(async () => {
    app = await buildServer();
    await app.ready();

    const register = await app.inject({
      method: 'POST',
      url: '/v1/auth/register',
      payload: {
        email: `spatial-${Date.now()}@test.fmos.io`,
        password: 'password123',
        orgName: 'Spatial Test Org',
      },
    });
    token = register.json().accessToken;

    const projectRes = await app.inject({
      method: 'POST',
      url: '/v1/projects',
      headers: { authorization: `Bearer ${token}` },
      payload: { name: 'Spatial Test Project' },
    });
    projectId = projectRes.json().project.id;
  });

  afterAll(async () => {
    await app.close();
  });

  const authHeaders = () => ({ authorization: `Bearer ${token}` });

  it('creates full building → floor → room → wall → module hierarchy', async () => {
    const building = await app.inject({
      method: 'POST',
      url: `/v1/projects/${projectId}/nodes`,
      headers: authHeaders(),
      payload: {
        parentId: null,
        nodeType: 'building',
        geometry: { label: 'Main Building', origin: { x: 0, y: 0 } },
      },
    });
    expect(building.statusCode).toBe(201);
    buildingId = building.json().node.id;

    const floor = await app.inject({
      method: 'POST',
      url: `/v1/projects/${projectId}/nodes`,
      headers: authHeaders(),
      payload: {
        parentId: buildingId,
        nodeType: 'floor',
        geometry: { label: 'Ground Floor', elevationMm: 0 },
      },
    });
    expect(floor.statusCode).toBe(201);
    floorId = floor.json().node.id;

    const room = await app.inject({
      method: 'POST',
      url: `/v1/projects/${projectId}/nodes`,
      headers: authHeaders(),
      payload: {
        parentId: floorId,
        nodeType: 'room',
        geometry: {
          label: 'Kitchen',
          polygon: [
            { x: 0, y: 0 },
            { x: 3000, y: 0 },
            { x: 3000, y: 2500 },
            { x: 0, y: 2500 },
          ],
        },
      },
    });
    expect(room.statusCode).toBe(201);
    roomId = room.json().node.id;

    const wall = await app.inject({
      method: 'POST',
      url: `/v1/projects/${projectId}/nodes`,
      headers: authHeaders(),
      payload: {
        parentId: roomId,
        nodeType: 'wall',
        geometry: {
          start: { x: 0, y: 0 },
          end: { x: 3000, y: 0 },
          thicknessMm: 100,
        },
      },
    });
    expect(wall.statusCode).toBe(201);
    wallId = wall.json().node.id;

    const moduleRes = await app.inject({
      method: 'POST',
      url: `/v1/projects/${projectId}/nodes`,
      headers: authHeaders(),
      payload: {
        parentId: wallId,
        nodeType: 'module',
        geometry: { offsetMm: 500, widthMm: 600, heightMm: 720, depthMm: 560 },
        attachmentRefV3: buildAttachmentRefV3(wallId, 500),
      },
    });
    expect(moduleRes.statusCode).toBe(201);
    expect(moduleRes.json().node.attachmentRefV3).toContain(wallId);
  });

  it('rejects module without attachment_ref_v3', async () => {
    const res = await app.inject({
      method: 'POST',
      url: `/v1/projects/${projectId}/nodes`,
      headers: authHeaders(),
      payload: {
        parentId: wallId,
        nodeType: 'module',
        geometry: { offsetMm: 100, widthMm: 600, heightMm: 720, depthMm: 560 },
      },
    });
    expect(res.statusCode).toBe(422);
  });

  it('returns nested spatial tree', async () => {
    const res = await app.inject({
      method: 'GET',
      url: `/v1/projects/${projectId}/tree`,
      headers: authHeaders(),
    });
    expect(res.statusCode).toBe(200);
    const tree = res.json();
    expect(tree.nodes).toHaveLength(1);
    expect(tree.nodes[0].nodeType).toBe('building');
    expect(tree.nodes[0].children[0].nodeType).toBe('floor');
  });

  it('enforces optimistic locking on node update', async () => {
    const wall = await app.inject({
      method: 'POST',
      url: `/v1/projects/${projectId}/nodes`,
      headers: authHeaders(),
      payload: {
        parentId: roomId,
        nodeType: 'wall',
        geometry: {
          start: { x: 0, y: 2500 },
          end: { x: 3000, y: 2500 },
          thicknessMm: 100,
        },
      },
    });
    const node = wall.json().node;

    const update = await app.inject({
      method: 'PATCH',
      url: `/v1/nodes/${node.id}`,
      headers: authHeaders(),
      payload: {
        version: node.version,
        geometry: {
          start: { x: 0, y: 2500 },
          end: { x: 2800, y: 2500 },
          thicknessMm: 100,
        },
      },
    });
    expect(update.statusCode).toBe(200);
    expect(update.json().node.version).toBe(node.version + 1);

    const conflict = await app.inject({
      method: 'PATCH',
      url: `/v1/nodes/${node.id}`,
      headers: authHeaders(),
      payload: { version: node.version, geometry: node.geometry },
    });
    expect(conflict.statusCode).toBe(409);
  });

  it('blocks edits when project is edit locked', async () => {
    await app.prisma.project.update({
      where: { id: projectId },
      data: { editLocked: true },
    });

    const res = await app.inject({
      method: 'POST',
      url: `/v1/projects/${projectId}/nodes`,
      headers: authHeaders(),
      payload: {
        parentId: roomId,
        nodeType: 'wall',
        geometry: {
          start: { x: 0, y: 0 },
          end: { x: 1000, y: 0 },
          thicknessMm: 100,
        },
      },
    });
    expect(res.statusCode).toBe(423);

    await app.prisma.project.update({
      where: { id: projectId },
      data: { editLocked: false },
    });
  });
});
