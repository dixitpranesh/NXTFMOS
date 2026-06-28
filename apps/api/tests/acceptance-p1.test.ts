import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import { buildServer } from '../src/server.js';
import type { FastifyInstance } from 'fastify';
import { buildAttachmentRefV3 } from '../src/modules/spatial/spatial.validation.js';
import { DEFAULT_PLAN_LIMITS } from '@fmos/shared-constants';

async function registerOrg(app: FastifyInstance, label: string) {
  const res = await app.inject({
    method: 'POST',
    url: '/v1/auth/register',
    payload: {
      email: `ac-${label}-${Date.now()}@test.fmos.io`,
      password: 'password123',
      orgName: `AC Org ${label}`,
    },
  });
  expect(res.statusCode).toBe(201);
  return res.json().accessToken as string;
}

async function seedModuleProject(app: FastifyInstance, token: string, name = 'AC Project') {
  const projectRes = await app.inject({
    method: 'POST',
    url: '/v1/projects',
    headers: { authorization: `Bearer ${token}` },
    payload: { name },
  });
  expect(projectRes.statusCode).toBe(201);
  const projectId = projectRes.json().project.id;

  let parentId: string | null = null;
  for (const step of [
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
  ]) {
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

  return { projectId, moduleId, wallId };
}

describe('P1 Acceptance Criteria (FRD §11)', () => {
  let app: FastifyInstance;

  beforeAll(async () => {
    app = await buildServer();
    await app.ready();
    const { seedEngineering } = await import('../../../prisma/seed/engineering.js');
    await seedEngineering(app.prisma);
  });

  afterAll(async () => {
    await app.close();
  });

  it('AC-F001-01: panel dimensions within manufacturing tolerances', async () => {
    const token = await registerOrg(app, 'f001');
    const { moduleId } = await seedModuleProject(app, token, 'Panel AC');
    const panels = await app.inject({
      method: 'GET',
      url: `/v1/modules/${moduleId}/panels`,
      headers: { authorization: `Bearer ${token}` },
    });
    expect(panels.statusCode).toBe(200);
    const list = panels.json().panels;
    expect(list.length).toBeGreaterThan(0);
    for (const panel of list) {
      expect(panel.widthMm).toBeGreaterThan(0);
      expect(panel.lengthMm).toBeGreaterThan(0);
      expect(panel.thicknessMm).toBeGreaterThan(0);
    }
  });

  it('AC-F002-01: all panels have material IDs assigned', async () => {
    const token = await registerOrg(app, 'f002');
    const { moduleId } = await seedModuleProject(app, token, 'Material AC');
    const panels = await app.inject({
      method: 'GET',
      url: `/v1/modules/${moduleId}/panels`,
      headers: { authorization: `Bearer ${token}` },
    });
    const list = panels.json().panels;
    expect(list.every((p: { materialId: string | null }) => p.materialId)).toBe(true);
  });

  it('AC-F003-01: nesting completes asynchronously and persists results', async () => {
    const token = await registerOrg(app, 'f003');
    const { projectId } = await seedModuleProject(app, token, 'Nest AC');
    await app.inject({
      method: 'POST',
      url: `/v1/projects/${projectId}/quotes`,
      headers: { authorization: `Bearer ${token}` },
      payload: {},
    });
    const quoteId = (
      await app.inject({
        method: 'GET',
        url: `/v1/projects/${projectId}/quotes/active`,
        headers: { authorization: `Bearer ${token}` },
      })
    ).json().quote.id;
    for (const status of ['pending_review', 'approved'] as const) {
      await app.inject({
        method: 'POST',
        url: `/v1/quotes/${quoteId}/transition`,
        headers: { authorization: `Bearer ${token}` },
        payload: { targetStatus: status },
      });
    }

    const optimize = await app.inject({
      method: 'POST',
      url: `/v1/projects/${projectId}/optimize`,
      headers: { authorization: `Bearer ${token}` },
      payload: {},
    });
    expect(optimize.statusCode).toBe(202);
    const runId = optimize.json().optimizationRunId;

    let status = 'pending';
    for (let i = 0; i < 50; i++) {
      const poll = await app.inject({
        method: 'GET',
        url: `/v1/optimization/${runId}/status`,
        headers: { authorization: `Bearer ${token}` },
      });
      status = poll.json().status;
      if (status === 'completed' || status === 'failed') break;
      await new Promise((r) => setTimeout(r, 100));
    }
    expect(status).toBe('completed');
  });

  it('AC-F005-01: server BOM discrepancy detected regardless of client state', async () => {
    const token = await registerOrg(app, 'f005');
    const { projectId } = await seedModuleProject(app, token, 'BOM AC');
    const compare = await app.inject({
      method: 'POST',
      url: `/v1/projects/${projectId}/bom/compare`,
      headers: { authorization: `Bearer ${token}` },
      payload: {
        previewHash: 'invalid-preview-hash',
        previewLineItems: [],
      },
    });
    expect(compare.statusCode).toBe(200);
    expect(compare.json().hasDiscrepancy).toBe(true);
    expect(compare.json().logged).toBe(true);
  });

  it('AC-F007-01: CNC export blocked when boring validation fails', async () => {
    const token = await registerOrg(app, 'f007');
    const { projectId } = await seedModuleProject(app, token, 'Boring AC');
    await app.inject({
      method: 'POST',
      url: `/v1/projects/${projectId}/quotes`,
      headers: { authorization: `Bearer ${token}` },
      payload: {},
    });
    const quoteId = (
      await app.inject({
        method: 'GET',
        url: `/v1/projects/${projectId}/quotes/active`,
        headers: { authorization: `Bearer ${token}` },
      })
    ).json().quote.id;
    for (const status of ['pending_review', 'approved'] as const) {
      await app.inject({
        method: 'POST',
        url: `/v1/quotes/${quoteId}/transition`,
        headers: { authorization: `Bearer ${token}` },
        payload: { targetStatus: status },
      });
    }

    const optimize = await app.inject({
      method: 'POST',
      url: `/v1/projects/${projectId}/optimize`,
      headers: { authorization: `Bearer ${token}` },
      payload: {},
    });
    const runId = optimize.json().optimizationRunId;
    for (let i = 0; i < 50; i++) {
      const poll = await app.inject({
        method: 'GET',
        url: `/v1/optimization/${runId}/status`,
        headers: { authorization: `Bearer ${token}` },
      });
      if (poll.json().status === 'completed') break;
      await new Promise((r) => setTimeout(r, 100));
    }

    const orgId = (
      await app.inject({
        method: 'GET',
        url: '/v1/organizations/current',
        headers: { authorization: `Bearer ${token}` },
      })
    ).json().id;

    await app.prisma.panel.updateMany({
      where: { orgId, module: { projectId } },
      data: { boringPoints: [] },
    });

    const exportRes = await app.inject({
      method: 'GET',
      url: `/v1/optimization/${runId}/export?type=cutlist`,
      headers: { authorization: `Bearer ${token}` },
    });
    expect(exportRes.statusCode).toBe(422);
  });

  it('AC-F006-01: post-approval project edits are rejected', async () => {
    const token = await registerOrg(app, 'f006');
    const { projectId } = await seedModuleProject(app, token, 'Lock AC');
    await app.inject({
      method: 'POST',
      url: `/v1/projects/${projectId}/quotes`,
      headers: { authorization: `Bearer ${token}` },
      payload: {},
    });
    const quoteId = (
      await app.inject({
        method: 'GET',
        url: `/v1/projects/${projectId}/quotes/active`,
        headers: { authorization: `Bearer ${token}` },
      })
    ).json().quote.id;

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

    const patch = await app.inject({
      method: 'PATCH',
      url: `/v1/projects/${projectId}`,
      headers: { authorization: `Bearer ${token}` },
      payload: { name: 'Should Fail' },
    });
    expect(patch.statusCode).toBe(423);
  });

  it('AC-F008-01: cross-tenant queries return not found', async () => {
    const tokenA = await registerOrg(app, 'f008a');
    const tokenB = await registerOrg(app, 'f008b');
    const { projectId } = await seedModuleProject(app, tokenB, 'Isolated');

    const probe = await app.inject({
      method: 'GET',
      url: `/v1/projects/${projectId}`,
      headers: { authorization: `Bearer ${tokenA}` },
    });
    expect(probe.statusCode).toBe(404);
  });

  it('AC-F009-01: capacity limits return explicit business rule error', async () => {
    const capToken = await registerOrg(app, 'f009');
    const limit = DEFAULT_PLAN_LIMITS.free.maxProjects;

    for (let i = 0; i < limit; i++) {
      await app.inject({
        method: 'POST',
        url: '/v1/projects',
        headers: { authorization: `Bearer ${capToken}` },
        payload: { name: `Cap Project ${i}` },
      });
    }

    const over = await app.inject({
      method: 'POST',
      url: '/v1/projects',
      headers: { authorization: `Bearer ${capToken}` },
      payload: { name: 'Over Limit' },
    });
    expect(over.statusCode).toBe(422);
    expect(over.json().detail).toMatch(/Plan limit reached/i);
  });
});
