import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import { buildServer } from '../src/server.js';
import type { FastifyInstance } from 'fastify';
import { buildAttachmentRefV3 } from '../src/modules/spatial/spatial.validation.js';

describe('Security Hardening', () => {
  let app: FastifyInstance;
  let tokenA: string;

  beforeAll(async () => {
    app = await buildServer();
    await app.ready();

    const regA = await app.inject({
      method: 'POST',
      url: '/v1/auth/register',
      payload: {
        email: `sec-a-${Date.now()}@test.fmos.io`,
        password: 'password123',
        orgName: 'Security Org A',
      },
    });
    tokenA = regA.json().accessToken;
  });

  afterAll(async () => {
    await app.close();
  });

  it('rejects tampered JWT tokens', async () => {
    const res = await app.inject({
      method: 'GET',
      url: '/v1/projects',
      headers: { authorization: 'Bearer ey.invalid.token' },
    });
    expect(res.statusCode).toBe(401);
  });

  it('blocks cross-tenant project access (AC-F008-01)', async () => {
    const projectB = await app.inject({
      method: 'POST',
      url: '/v1/projects',
      headers: { authorization: `Bearer ${(await app.inject({
        method: 'POST',
        url: '/v1/auth/register',
        payload: {
          email: `sec-b2-${Date.now()}@test.fmos.io`,
          password: 'password123',
          orgName: 'Security Org B2',
        },
      })).json().accessToken}` },
      payload: { name: 'Secret Project' },
    });
    const projectId = projectB.json().project.id;

    const probe = await app.inject({
      method: 'GET',
      url: `/v1/projects/${projectId}`,
      headers: { authorization: `Bearer ${tokenA}` },
    });
    expect(probe.statusCode).toBe(404);
  });

  it('rejects webhook URLs targeting private IPs in production mode', async () => {
    const res = await app.inject({
      method: 'POST',
      url: '/v1/webhooks',
      headers: { authorization: `Bearer ${tokenA}` },
      payload: {
        url: 'http://10.0.0.5/internal',
        events: ['quote.approved'],
        secret: 'test-webhook-secret-123456',
      },
    });
    expect(res.statusCode).toBe(422);
  });

  it('returns security headers from Helmet', async () => {
    const res = await app.inject({ method: 'GET', url: '/health' });
    expect(res.headers['x-content-type-options']).toBe('nosniff');
    expect(res.headers['x-frame-options']).toBeDefined();
  });
});

describe('Spatial tree cache', () => {
  let app: FastifyInstance;
  let token: string;
  let projectId: string;

  beforeAll(async () => {
    app = await buildServer();
    await app.ready();

    const reg = await app.inject({
      method: 'POST',
      url: '/v1/auth/register',
      payload: {
        email: `cache-${Date.now()}@test.fmos.io`,
        password: 'password123',
        orgName: 'Cache Org',
      },
    });
    token = reg.json().accessToken;

    const project = await app.inject({
      method: 'POST',
      url: '/v1/projects',
      headers: { authorization: `Bearer ${token}` },
      payload: { name: 'Cache Project' },
    });
    projectId = project.json().project.id;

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
            { x: 2000, y: 0 },
            { x: 2000, y: 2000 },
            { x: 0, y: 2000 },
          ],
        },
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
  });

  afterAll(async () => {
    await app.close();
  });

  it('serves consistent spatial tree across repeated reads (cache layer)', async () => {
    const first = await app.inject({
      method: 'GET',
      url: `/v1/projects/${projectId}/tree`,
      headers: { authorization: `Bearer ${token}` },
    });
    const second = await app.inject({
      method: 'GET',
      url: `/v1/projects/${projectId}/tree`,
      headers: { authorization: `Bearer ${token}` },
    });
    expect(first.statusCode).toBe(200);
    expect(second.statusCode).toBe(200);
    expect(first.body).toBe(second.body);
  });
});
