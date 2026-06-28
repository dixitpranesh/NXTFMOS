import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import { createServer, type Server } from 'node:http';
import type { AddressInfo } from 'node:net';
import { buildServer } from '../src/server.js';
import type { FastifyInstance } from 'fastify';
import { verifyWebhookSignature } from '../src/modules/integrations/webhook.signature.js';
import { buildAttachmentRefV3 } from '../src/modules/spatial/spatial.validation.js';

async function registerOwner(app: FastifyInstance, suffix: string) {
  const res = await app.inject({
    method: 'POST',
    url: '/v1/auth/register',
    payload: {
      email: `enterprise-${suffix}-${Date.now()}@test.fmos.io`,
      password: 'password123',
      orgName: `Enterprise Org ${suffix}`,
    },
  });
  expect(res.statusCode).toBe(201);
  return res.json() as { accessToken: string; organization: { id: string } };
}

async function setupProjectWithSpatial(app: FastifyInstance, token: string) {
  const projectRes = await app.inject({
    method: 'POST',
    url: '/v1/projects',
    headers: { authorization: `Bearer ${token}` },
    payload: { name: 'Export Project' },
  });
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
  await app.inject({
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

  return projectId;
}

describe('Enterprise Features Integration', () => {
  let app: FastifyInstance;
  let ownerToken: string;
  let webhookServer: Server;
  let webhookPort: number;
  let receivedWebhook: { body: string; signature?: string } | null = null;
  let webhookSecret: string;

  beforeAll(async () => {
    webhookServer = createServer((req, res) => {
      let body = '';
      req.on('data', (chunk) => {
        body += chunk;
      });
      req.on('end', () => {
        receivedWebhook = {
          body,
          signature: req.headers['x-fmos-signature'] as string | undefined,
        };
        res.writeHead(200);
        res.end('ok');
      });
    });

    await new Promise<void>((resolve) => webhookServer.listen(0, '127.0.0.1', resolve));
    webhookPort = (webhookServer.address() as AddressInfo).port;

    app = await buildServer();
    await app.ready();

    const auth = await registerOwner(app, 'main');
    ownerToken = auth.accessToken;
  });

  afterAll(async () => {
    await new Promise<void>((resolve) => webhookServer.close(() => resolve()));
    await app.close();
  });

  it('creates and authenticates with an API key', async () => {
    const createRes = await app.inject({
      method: 'POST',
      url: '/v1/api-keys',
      headers: { authorization: `Bearer ${ownerToken}` },
      payload: { name: 'CI Key', scopes: ['projects.read'] },
    });
    expect(createRes.statusCode).toBe(201);
    const { secret, id } = createRes.json();

    const listRes = await app.inject({
      method: 'GET',
      url: '/v1/projects',
      headers: { authorization: `Bearer ${secret}` },
    });
    expect(listRes.statusCode).toBe(200);

    const revokeRes = await app.inject({
      method: 'DELETE',
      url: `/v1/api-keys/${id}`,
      headers: { authorization: `Bearer ${ownerToken}` },
    });
    expect(revokeRes.statusCode).toBe(204);
  });

  it('delivers webhook with valid HMAC signature', async () => {
    receivedWebhook = null;
    const createRes = await app.inject({
      method: 'POST',
      url: '/v1/webhooks',
      headers: { authorization: `Bearer ${ownerToken}` },
      payload: {
        url: `http://127.0.0.1:${webhookPort}/hook`,
        events: ['quote.approved'],
        secret: 'test-webhook-secret-123456',
      },
    });
    expect(createRes.statusCode).toBe(201);
    const { webhook, secret } = createRes.json();
    webhookSecret = secret;

    const testRes = await app.inject({
      method: 'POST',
      url: `/v1/webhooks/${webhook.id}/test`,
      headers: { authorization: `Bearer ${ownerToken}` },
    });
    expect(testRes.statusCode).toBe(200);
    expect(testRes.json().delivered).toBe(true);

    await new Promise((r) => setTimeout(r, 100));
    expect(receivedWebhook).not.toBeNull();
    expect(
      verifyWebhookSignature(webhookSecret, receivedWebhook!.body, receivedWebhook!.signature),
    ).toBe(true);
  });

  it('creates template and lists library', async () => {
    const createRes = await app.inject({
      method: 'POST',
      url: '/v1/templates',
      headers: { authorization: `Bearer ${ownerToken}` },
      payload: {
        name: 'Base Cabinet Starter',
        furnitureType: 'base_cabinet',
        items: [
          {
            nodeType: 'module',
            geometry: { offsetMm: 0, widthMm: 600, heightMm: 720, depthMm: 560 },
            metadata: { furnitureType: 'base_cabinet' },
          },
        ],
      },
    });
    expect(createRes.statusCode).toBe(201);

    const listRes = await app.inject({
      method: 'GET',
      url: '/v1/templates',
      headers: { authorization: `Bearer ${ownerToken}` },
    });
    expect(listRes.statusCode).toBe(200);
    expect(listRes.json().items.length).toBeGreaterThan(0);
  });

  it('exports GDPR org data package', async () => {
    const exportRes = await app.inject({
      method: 'POST',
      url: '/v1/organizations/current/export',
      headers: { authorization: `Bearer ${ownerToken}` },
    });
    expect(exportRes.statusCode).toBe(202);
    const jobId = exportRes.json().job.id;

    const jobRes = await app.inject({
      method: 'GET',
      url: `/v1/organizations/current/export/${jobId}`,
      headers: { authorization: `Bearer ${ownerToken}` },
    });
    expect(jobRes.statusCode).toBe(200);
    expect(jobRes.json().job.status).toBe('completed');

    const downloadRes = await app.inject({
      method: 'GET',
      url: `/v1/organizations/current/export/${jobId}/download`,
      headers: { authorization: `Bearer ${ownerToken}` },
    });
    expect(downloadRes.statusCode).toBe(200);
    const payload = JSON.parse(downloadRes.body);
    expect(payload.organization).toBeDefined();
    expect(payload.members).toBeDefined();
  });

  it('exports floor plan in SVG, DXF, and PNG formats', async () => {
    const projectId = await setupProjectWithSpatial(app, ownerToken);

    for (const format of ['svg', 'dxf', 'png'] as const) {
      const res = await app.inject({
        method: 'GET',
        url: `/v1/projects/${projectId}/export?format=${format}`,
        headers: { authorization: `Bearer ${ownerToken}` },
      });
      expect(res.statusCode).toBe(200);
      if (format === 'svg') {
        expect(res.headers['content-type']).toContain('image/svg+xml');
        expect(res.body).toContain('<svg');
      }
      if (format === 'dxf') {
        expect(res.headers['content-type']).toContain('application/dxf');
        expect(res.body).toContain('SECTION');
      }
      if (format === 'png') {
        expect(res.headers['content-type']).toContain('image/png');
        expect(res.rawPayload.length).toBeGreaterThan(8);
      }
    }
  });

  it('rejects platform routes for non-super users', async () => {
    const res = await app.inject({
      method: 'GET',
      url: '/v1/platform/audit-log',
      headers: { authorization: `Bearer ${ownerToken}` },
    });
    expect(res.statusCode).toBe(403);
  });
});
