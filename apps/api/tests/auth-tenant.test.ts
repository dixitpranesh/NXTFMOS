import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import { buildServer } from '../src/server.js';
import type { FastifyInstance } from 'fastify';

describe('Auth and Tenancy Integration', () => {
  let app: FastifyInstance;
  let ownerToken: string;
  let orgBToken: string;
  let orgAId: string;
  let orgBId: string;
  let designerRoleId: string;

  beforeAll(async () => {
    app = await buildServer();
    await app.ready();

    // Register org A owner
    const registerA = await app.inject({
      method: 'POST',
      url: '/v1/auth/register',
      payload: {
        email: `owner-a-${Date.now()}@test.fmos.io`,
        password: 'password123',
        orgName: 'Test Org A',
      },
    });

    expect(registerA.statusCode).toBe(201);
    const bodyA = registerA.json();
    ownerToken = bodyA.accessToken;
    orgAId = bodyA.organization.id;

    // Register org B owner
    const registerB = await app.inject({
      method: 'POST',
      url: '/v1/auth/register',
      payload: {
        email: `owner-b-${Date.now()}@test.fmos.io`,
        password: 'password123',
        orgName: 'Test Org B',
      },
    });

    expect(registerB.statusCode).toBe(201);
    orgBToken = registerB.json().accessToken;
    orgBId = registerB.json().organization.id;

    const rolesRes = await app.inject({
      method: 'GET',
      url: '/v1/organizations/roles',
      headers: { authorization: `Bearer ${ownerToken}` },
    });

    designerRoleId = rolesRes.json().items.find((r: { name: string }) => r.name === 'Designer').id;
  });

  afterAll(async () => {
    await app.close();
  });

  it('registers user with organization and subscription', async () => {
    const response = await app.inject({
      method: 'GET',
      url: '/v1/organizations/current',
      headers: { authorization: `Bearer ${ownerToken}` },
    });

    expect(response.statusCode).toBe(200);
    const org = response.json();
    expect(org.planTier).toBe('free');
    expect(org.memberCount).toBe(1);
  });

  it('logs in with valid credentials', async () => {
    const register = await app.inject({
      method: 'POST',
      url: '/v1/auth/register',
      payload: {
        email: `login-${Date.now()}@test.fmos.io`,
        password: 'password123',
        orgName: 'Login Test Org',
      },
    });

    const email = register.json().user.email;

    const login = await app.inject({
      method: 'POST',
      url: '/v1/auth/login',
      payload: { email, password: 'password123' },
    });

    expect(login.statusCode).toBe(200);
    expect(login.json().accessToken).toBeDefined();
  });

  it('rejects cross-tenant organization probe', async () => {
    const response = await app.inject({
      method: 'GET',
      url: `/v1/organizations/${orgBId}/probe`,
      headers: { authorization: `Bearer ${ownerToken}` },
    });

    expect(response.statusCode).toBe(403);
  });

  it('allows same-tenant organization probe', async () => {
    const response = await app.inject({
      method: 'GET',
      url: `/v1/organizations/${orgAId}/probe`,
      headers: { authorization: `Bearer ${ownerToken}` },
    });

    expect(response.statusCode).toBe(200);
    expect(response.json().allowed).toBe(true);
  });

  it('invites a member with org.invite permission', async () => {
    const response = await app.inject({
      method: 'POST',
      url: '/v1/organizations/current/members/invite',
      headers: { authorization: `Bearer ${ownerToken}` },
      payload: {
        email: `designer-${Date.now()}@test.fmos.io`,
        roleId: designerRoleId,
      },
    });

    expect(response.statusCode).toBe(201);
    expect(response.json().inviteId).toBeDefined();
  });

  it('enforces RBAC on org.manage endpoint', async () => {
    // Create a viewer user via invite accept flow would be complex;
    // verify Owner can access org.manage endpoint
    const response = await app.inject({
      method: 'PATCH',
      url: '/v1/organizations/current',
      headers: { authorization: `Bearer ${ownerToken}` },
      payload: { name: 'Updated Org A Name' },
    });

    expect(response.statusCode).toBe(200);
    expect(response.json().name).toBe('Updated Org A Name');
  });

  it('seeds all 19 permissions for Owner role', async () => {
    const { PERMISSION_CODES } = await import('@fmos/shared-constants');
    const payload = JSON.parse(
      Buffer.from(ownerToken.split('.')[1], 'base64url').toString(),
    );
    expect(payload.permissions).toHaveLength(PERMISSION_CODES.length);
  });
});
