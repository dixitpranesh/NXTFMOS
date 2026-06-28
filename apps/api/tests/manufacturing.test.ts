import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import { buildServer } from '../src/server.js';
import type { FastifyInstance } from 'fastify';
import { buildAttachmentRefV3 } from '../src/modules/spatial/spatial.validation.js';

async function setupApprovedProject(app: FastifyInstance, token: string) {
  const projectRes = await app.inject({
    method: 'POST',
    url: '/v1/projects',
    headers: { authorization: `Bearer ${token}` },
    payload: { name: 'Manufacturing Project' },
  });
  const projectId = projectRes.json().project.id;

  let parentId: string | null = null;
  const steps = [
    { nodeType: 'building', geometry: { label: 'B1' } },
    { nodeType: 'floor', geometry: { label: 'F1' } },
    {
      nodeType: 'room',
      geometry: {
        label: 'R1',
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

  for (const step of steps) {
    const res = await app.inject({
      method: 'POST',
      url: `/v1/projects/${projectId}/nodes`,
      headers: { authorization: `Bearer ${token}` },
      payload: { parentId, ...step },
    });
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
  const moduleId = moduleRes.json().node.id;

  await app.inject({
    method: 'POST',
    url: `/v1/modules/${moduleId}/generate-panels`,
    headers: { authorization: `Bearer ${token}` },
  });

  await app.inject({
    method: 'POST',
    url: `/v1/projects/${projectId}/quotes`,
    headers: { authorization: `Bearer ${token}` },
    payload: {},
  });

  const quoteRes = await app.inject({
    method: 'GET',
    url: `/v1/projects/${projectId}/quotes/active`,
    headers: { authorization: `Bearer ${token}` },
  });
  const quoteId = quoteRes.json().quote.id;

  await app.inject({
    method: 'POST',
    url: `/v1/quotes/${quoteId}/transition`,
    headers: { authorization: `Bearer ${token}` },
    payload: { targetStatus: 'pending_review' },
  });

  await app.inject({
    method: 'POST',
    url: `/v1/quotes/${quoteId}/transition`,
    headers: { authorization: `Bearer ${token}` },
    payload: { targetStatus: 'approved' },
  });

  return { projectId, moduleId, quoteId };
}

async function waitForOptimization(app: FastifyInstance, token: string, runId: string) {
  for (let i = 0; i < 50; i++) {
    await new Promise((r) => setImmediate(r));
    const status = await app.inject({
      method: 'GET',
      url: `/v1/optimization/${runId}/status`,
      headers: { authorization: `Bearer ${token}` },
    });
    const body = status.json();
    if (body.status === 'completed' || body.status === 'failed') {
      return body;
    }
  }
  throw new Error('Optimization timed out');
}

describe('Manufacturing Pipeline Integration', () => {
  let app: FastifyInstance;
  let ownerToken: string;
  let orgId: string;
  let projectId: string;

  beforeAll(async () => {
    app = await buildServer();
    const register = await app.inject({
      method: 'POST',
      url: '/v1/auth/register',
      payload: {
        email: `mfg-${Date.now()}@test.fmos.io`,
        password: 'Password123',
        orgName: 'Manufacturing Org',
      },
    });
    ownerToken = register.json().accessToken;
    orgId = register.json().organization.id;

    const setup = await setupApprovedProject(app, ownerToken);
    projectId = setup.projectId;
  });

  afterAll(async () => {
    await app.close();
  });

  const headers = () => ({ authorization: `Bearer ${ownerToken}` });

  it('rejects optimization when quote is not approved (REQ-NST-007)', async () => {
    const draftProject = await app.inject({
      method: 'POST',
      url: '/v1/projects',
      headers: headers(),
      payload: { name: 'Draft Only' },
    });

    const res = await app.inject({
      method: 'POST',
      url: `/v1/projects/${draftProject.json().project.id}/optimize`,
      headers: headers(),
      payload: {},
    });
    expect(res.statusCode).toBe(422);
  });

  it('enqueues async nesting and completes without blocking (AC-F003-01)', async () => {
    const start = Date.now();
    const res = await app.inject({
      method: 'POST',
      url: `/v1/projects/${projectId}/optimize`,
      headers: headers(),
      payload: { kerfMm: 3 },
    });
    expect(res.statusCode).toBe(202);
    expect(res.json().status).toBe('pending');
    expect(Date.now() - start).toBeLessThan(500);

    const runId = res.json().optimizationRunId;
    const final = await waitForOptimization(app, ownerToken, runId);
    expect(final.status).toBe('completed');
    expect(final.wastePct).toBeGreaterThanOrEqual(0);
  });

  it('returns sheet layout for completed run', async () => {
    const latest = await app.inject({
      method: 'GET',
      url: `/v1/projects/${projectId}/optimization/latest`,
      headers: headers(),
    });
    const runId = latest.json().run.id;

    const layout = await app.inject({
      method: 'GET',
      url: `/v1/optimization/${runId}/layout`,
      headers: headers(),
    });
    expect(layout.statusCode).toBe(200);
    expect(layout.json().sheets.length).toBeGreaterThan(0);
    expect(layout.json().sheets[0].items.length).toBeGreaterThan(0);
  });

  it('generates cutlist, edgeband, and gcode exports (REQ-MFG-001–003)', async () => {
    const latest = await app.inject({
      method: 'GET',
      url: `/v1/projects/${projectId}/optimization/latest`,
      headers: headers(),
    });
    const runId = latest.json().run.id;

    const res = await app.inject({
      method: 'GET',
      url: `/v1/optimization/${runId}/export?type=all`,
      headers: headers(),
    });
    expect(res.statusCode).toBe(200);
    expect(res.json().downloads).toHaveLength(3);

    const cutlist = await app.prisma.cutlistItem.count({ where: { optimizationRunId: runId } });
    expect(cutlist).toBeGreaterThan(0);

    const meta = await app.prisma.cncMetadata.findUnique({ where: { optimizationRunId: runId } });
    expect(meta?.validationPassed).toBe(true);
  });

  it('blocks CNC export when boring points are missing (AC-F007-01)', async () => {
    const latest = await app.inject({
      method: 'GET',
      url: `/v1/projects/${projectId}/optimization/latest`,
      headers: headers(),
    });
    const runId = latest.json().run.id;

    await app.prisma.panel.updateMany({
      where: { orgId, module: { projectId } },
      data: { boringPoints: [] },
    });

    const res = await app.inject({
      method: 'GET',
      url: `/v1/optimization/${runId}/export?type=cutlist`,
      headers: headers(),
    });
    expect(res.statusCode).toBe(422);
  });
});
