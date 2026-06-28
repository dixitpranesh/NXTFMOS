import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import { buildServer } from '../src/server.js';
import type { FastifyInstance } from 'fastify';
import { buildAttachmentRefV3 } from '../src/modules/spatial/spatial.validation.js';
import { hashToken } from '../src/lib/crypto.js';
import * as argon2 from 'argon2';

async function setupProjectWithModule(app: FastifyInstance, token: string) {
  const projectRes = await app.inject({
    method: 'POST',
    url: '/v1/projects',
    headers: { authorization: `Bearer ${token}` },
    payload: { name: 'Commercial Project' },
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

  return { projectId, moduleId };
}

describe('Commercial Workflow Integration', () => {
  let app: FastifyInstance;
  let ownerToken: string;
  let designerToken: string;
  let orgId: string;
  let projectId: string;
  let moduleId: string;
  let quoteId: string;

  beforeAll(async () => {
    app = await buildServer();
    await app.ready();

    const { seedEngineering } = await import('../../../prisma/seed/engineering.js');
    await seedEngineering(app.prisma);

    const ownerReg = await app.inject({
      method: 'POST',
      url: '/v1/auth/register',
      payload: {
        email: `commercial-owner-${Date.now()}@test.fmos.io`,
        password: 'password123',
        orgName: 'Commercial Test Org',
      },
    });
    ownerToken = ownerReg.json().accessToken;
    orgId = ownerReg.json().organization.id;

    const designerRole = await app.prisma.role.findFirst({
      where: { name: 'Designer', orgId: null },
    });
    const designerUser = await app.prisma.user.create({
      data: {
        email: `commercial-designer-${Date.now()}@test.fmos.io`,
        passwordHash: await argon2.hash('password123', { type: argon2.argon2id }),
      },
    });
    await app.prisma.organizationMember.create({
      data: { orgId, userId: designerUser.id, roleId: designerRole!.id },
    });
    const designerLogin = await app.inject({
      method: 'POST',
      url: '/v1/auth/login',
      payload: { email: designerUser.email, password: 'password123' },
    });
    designerToken = designerLogin.json().accessToken;

    const setup = await setupProjectWithModule(app, ownerToken);
    projectId = setup.projectId;
    moduleId = setup.moduleId;

    const quoteRes = await app.inject({
      method: 'POST',
      url: `/v1/projects/${projectId}/quotes`,
      headers: { authorization: `Bearer ${ownerToken}` },
      payload: {},
    });
    quoteId = quoteRes.json().quote.id;
  });

  afterAll(async () => {
    await app.close();
  });

  const ownerHeaders = () => ({ authorization: `Bearer ${ownerToken}` });
  const designerHeaders = () => ({ authorization: `Bearer ${designerToken}` });

  it('creates quote from validated project BOM', async () => {
    const res = await app.inject({
      method: 'GET',
      url: `/v1/projects/${projectId}/quotes/active`,
      headers: ownerHeaders(),
    });
    expect(res.statusCode).toBe(200);
    expect(res.json().quote.status).toBe('draft');
    expect(res.json().quote.taxableValue).toBeGreaterThan(0);
  });

  it('blocks designer from skipping workflow steps (REQ-QTE-002)', async () => {
    await app.inject({
      method: 'POST',
      url: `/v1/quotes/${quoteId}/transition`,
      headers: ownerHeaders(),
      payload: { targetStatus: 'pending_review' },
    });

    const res = await app.inject({
      method: 'POST',
      url: `/v1/quotes/${quoteId}/transition`,
      headers: designerHeaders(),
      payload: { targetStatus: 'approved' },
    });
    expect(res.statusCode).toBe(403);
  });

  it('allows owner to approve quote and locks project (AC-F006-01)', async () => {
    const approve = await app.inject({
      method: 'POST',
      url: `/v1/quotes/${quoteId}/transition`,
      headers: ownerHeaders(),
      payload: { targetStatus: 'approved' },
    });
    expect(approve.statusCode).toBe(200);

    const project = await app.inject({
      method: 'GET',
      url: `/v1/projects/${projectId}`,
      headers: ownerHeaders(),
    });
    expect(project.json().editLocked).toBe(true);

    const node = await app.prisma.spatialNode.findUnique({ where: { id: moduleId } });
    const patch = await app.inject({
      method: 'PATCH',
      url: `/v1/nodes/${moduleId}`,
      headers: ownerHeaders(),
      payload: {
        geometry: { offsetMm: 600, widthMm: 600, heightMm: 720, depthMm: 560 },
        version: node!.version,
      },
    });
    expect(patch.statusCode).toBe(423);

    const snapshot = await app.prisma.structuralSnapshot.findFirst({ where: { quoteId } });
    expect(snapshot).not.toBeNull();
  });

  it('portal approve with OTP transitions quote to approved', async () => {
    const portalQuote = await app.prisma.quote.create({
      data: {
        orgId,
        projectId,
        status: 'pending_review',
        taxableValue: 1000,
        cgst: 90,
        sgst: 90,
      },
    });

    const rawToken = `portal-${Date.now()}`;
    const portal = await app.prisma.portalToken.create({
      data: {
        orgId,
        quoteId: portalQuote.id,
        tokenHash: hashToken(rawToken),
        clientEmail: 'client@test.fmos.io',
        expiresAt: new Date(Date.now() + 86400000),
      },
    });

    await app.prisma.portalOtpAttempt.create({
      data: {
        portalTokenId: portal.id,
        otpHash: hashToken('123456'),
        expiresAt: new Date(Date.now() + 600000),
      },
    });

    const approve = await app.inject({
      method: 'POST',
      url: `/v1/portal/${rawToken}/approve`,
      payload: { otp: '123456' },
    });
    expect(approve.statusCode).toBe(200);
    expect(approve.json().quote.status).toBe('approved');
  });

  it('returns billing subscription with usage', async () => {
    const billing = await app.inject({
      method: 'GET',
      url: '/v1/billing/subscription',
      headers: ownerHeaders(),
    });
    expect(billing.statusCode).toBe(200);
    expect(billing.json().limits).toBeDefined();
    expect(billing.json().usage.projects).toBeGreaterThanOrEqual(1);
  });

  it('enforces capacity limits on project creation (AC-F009-01)', async () => {
    const freePlan = await app.prisma.subscriptionPlan.findUnique({ where: { code: 'free' } });
    const sub = await app.prisma.subscription.findUnique({ where: { orgId } });
    await app.prisma.subscription.update({
      where: { id: sub!.id },
      data: { planId: freePlan!.id },
    });

    const currentCount = await app.prisma.project.count({ where: { orgId, deletedAt: null } });
    const maxFree = 3;
    const toCreate = Math.max(0, maxFree - currentCount);

    for (let i = 0; i < toCreate; i++) {
      const ok = await app.inject({
        method: 'POST',
        url: '/v1/projects',
        headers: ownerHeaders(),
        payload: { name: `Fill ${i}` },
      });
      expect(ok.statusCode).toBe(201);
    }

    const blocked = await app.inject({
      method: 'POST',
      url: '/v1/projects',
      headers: ownerHeaders(),
      payload: { name: 'Over limit' },
    });
    expect(blocked.statusCode).toBe(422);
  });

  it('records quote revision history (REQ-QTE-006)', async () => {
    const history = await app.inject({
      method: 'GET',
      url: `/v1/quotes/${quoteId}/history`,
      headers: ownerHeaders(),
    });
    expect(history.statusCode).toBe(200);
    expect(history.json().revisions.length).toBeGreaterThan(0);
  });

  it('completes stub billing checkout', async () => {
    const checkout = await app.inject({
      method: 'POST',
      url: '/v1/billing/checkout',
      headers: ownerHeaders(),
      payload: { planCode: 'starter' },
    });
    expect(checkout.statusCode).toBe(200);
    expect(checkout.json().checkoutUrl).toContain('settings/billing');

    const complete = await app.inject({
      method: 'POST',
      url: '/v1/billing/checkout/complete',
      headers: ownerHeaders(),
      payload: { planCode: 'starter' },
    });
    expect(complete.statusCode).toBe(200);
    expect(complete.json().planCode).toBe('starter');
  });
});
