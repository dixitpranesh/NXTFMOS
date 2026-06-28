import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import { buildServer } from '../src/server.js';
import type { FastifyInstance } from 'fastify';
import { buildAttachmentRefV3 } from '../src/modules/spatial/spatial.validation.js';
import { computeLineCost, hashBomLineItems } from '../src/modules/bom/bom.service.js';

describe('Engineering Core Integration', () => {
  let app: FastifyInstance;
  let token: string;
  let projectId: string;
  let moduleId: string;

  beforeAll(async () => {
    app = await buildServer();
    await app.ready();

    const { seedEngineering } = await import('../../../prisma/seed/engineering.js');
    await seedEngineering(app.prisma);

    const register = await app.inject({
      method: 'POST',
      url: '/v1/auth/register',
      payload: {
        email: `eng-${Date.now()}@test.fmos.io`,
        password: 'password123',
        orgName: 'Engineering Test Org',
      },
    });
    token = register.json().accessToken;

    const projectRes = await app.inject({
      method: 'POST',
      url: '/v1/projects',
      headers: { authorization: `Bearer ${token}` },
      payload: { name: 'Engineering Test Project' },
    });
    projectId = projectRes.json().project.id;

    let parentId: string | null = null;
    const hierarchy: Array<{ nodeType: string; geometry: object }> = [
      { nodeType: 'building', geometry: { label: 'B1' } },
      { nodeType: 'floor', geometry: { label: 'F1' } },
      {
        nodeType: 'room',
        geometry: {
          label: 'Kitchen',
          polygon: [
            { x: 0, y: 0 },
            { x: 4000, y: 0 },
            { x: 4000, y: 3000 },
            { x: 0, y: 3000 },
          ],
        },
      },
      {
        nodeType: 'wall',
        geometry: { start: { x: 0, y: 0 }, end: { x: 3000, y: 0 }, thicknessMm: 100 },
      },
    ];

    for (const step of hierarchy) {
      const res = await app.inject({
        method: 'POST',
        url: `/v1/projects/${projectId}/nodes`,
        headers: { authorization: `Bearer ${token}` },
        payload: { parentId, ...step },
      });
      expect(res.statusCode).toBe(201);
      parentId = res.json().node.id;
    }

    const wallId = parentId!;
    const moduleRes = await app.inject({
      method: 'POST',
      url: `/v1/projects/${projectId}/nodes`,
      headers: { authorization: `Bearer ${token}` },
      payload: {
        parentId: wallId,
        nodeType: 'module',
        geometry: { offsetMm: 500, widthMm: 600, heightMm: 720, depthMm: 560 },
        attachmentRefV3: buildAttachmentRefV3(wallId, 500),
        metadata: { furnitureType: 'base_cabinet' },
      },
    });
    expect(moduleRes.statusCode).toBe(201);
    moduleId = moduleRes.json().node.id;
  });

  afterAll(async () => {
    await app.close();
  });

  const authHeaders = () => ({ authorization: `Bearer ${token}` });

  it('lists materials for tenant', async () => {
    const res = await app.inject({
      method: 'GET',
      url: '/v1/materials',
      headers: authHeaders(),
    });
    expect(res.statusCode).toBe(200);
    expect(res.json().materials.length).toBeGreaterThan(0);
  });

  it('lists global rules via admin API', async () => {
    const res = await app.inject({
      method: 'GET',
      url: '/v1/admin/rules',
      headers: authHeaders(),
    });
    expect(res.statusCode).toBe(200);
  });

  it('generates panels for module on save', async () => {
    const res = await app.inject({
      method: 'POST',
      url: `/v1/modules/${moduleId}/generate-panels`,
      headers: authHeaders(),
    });
    expect(res.statusCode).toBe(200);
    const panels = res.json().panels;
    expect(panels.length).toBe(5);
    expect(panels.every((p: { materialId: string | null }) => p.materialId)).toBe(true);
  });

  it('validates project with authoritative rule engine', async () => {
    const res = await app.inject({
      method: 'POST',
      url: `/v1/projects/${projectId}/validate`,
      headers: authHeaders(),
    });
    expect(res.statusCode).toBe(200);
    const body = res.json();
    expect(body.passed).toBe(true);
    expect(body.panelCount).toBeGreaterThan(0);
  });

  it('returns authoritative server BOM with GST split', async () => {
    const res = await app.inject({
      method: 'GET',
      url: `/v1/projects/${projectId}/bom`,
      headers: authHeaders(),
    });
    expect(res.statusCode).toBe(200);
    const bom = res.json();
    expect(bom.lineItems.length).toBeGreaterThan(0);
    expect(bom.taxableValue).toBeGreaterThan(0);
    expect(bom.cgst).toBe(bom.sgst);
  });

  it('logs BOM discrepancy when preview hash differs (BR-054)', async () => {
    const bomRes = await app.inject({
      method: 'GET',
      url: `/v1/projects/${projectId}/bom`,
      headers: authHeaders(),
    });
    const serverBom = bomRes.json();
    const serverHash = hashBomLineItems(
      serverBom.lineItems.map((i: { referenceId: string; lineCost: number }) => ({
        referenceId: i.referenceId,
        lineCost: i.lineCost,
      })),
    );

    const compareRes = await app.inject({
      method: 'POST',
      url: `/v1/projects/${projectId}/bom/compare`,
      headers: authHeaders(),
      payload: {
        previewHash: 'invalid-preview-hash',
        previewLineItems: [],
      },
    });
    expect(compareRes.statusCode).toBe(200);
    expect(compareRes.json().hasDiscrepancy).toBe(true);

    const matchRes = await app.inject({
      method: 'POST',
      url: `/v1/projects/${projectId}/bom/compare`,
      headers: authHeaders(),
      payload: {
        previewHash: serverHash,
        previewLineItems: serverBom.lineItems,
      },
    });
    expect(matchRes.json().hasDiscrepancy).toBe(false);
  });
});

describe('BOMService unit formulas', () => {
  it('computes line cost per REQ-BOM-004', () => {
    expect(computeLineCost(10, 100, 0.15)).toBe(1150);
  });
});
