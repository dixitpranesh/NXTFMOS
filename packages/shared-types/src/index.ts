import type { PermissionCode } from '@fmos/shared-constants';

export interface JwtPayload {
  sub: string;
  orgId: string;
  permissions: PermissionCode[];
  isSuperUser: boolean;
  iat?: number;
  exp?: number;
}

export interface ApiUser {
  id: string;
  email: string;
  isSuperUser: boolean;
}

export interface ApiOrganization {
  id: string;
  name: string;
  slug: string;
  branding: Record<string, unknown>;
  planTier: string;
  memberCount?: number;
}

export interface ApiOrganizationSummary {
  id: string;
  name: string;
  slug: string;
  roleName: string;
}

export interface ApiMember {
  id: string;
  userId: string;
  email: string;
  roleId: string;
  roleName: string;
  createdAt: string;
}

export interface ApiRole {
  id: string;
  name: string;
}

export interface PaginatedResponse<T> {
  items: T[];
  nextCursor: string | null;
}

export interface ProblemDetail {
  type: string;
  title: string;
  status: number;
  detail?: string;
  instance?: string;
  errors?: Array<{ field: string; message: string }>;
}

export interface AuthTokensResponse {
  accessToken: string;
  user: ApiUser;
  organization?: ApiOrganization;
  organizations?: ApiOrganizationSummary[];
}

export interface InviteResponse {
  inviteId: string;
  expiresAt: string;
}

export * from './spatial.js';
export * from './engineering.js';
export * from './commercial.js';
export * from './manufacturing.js';
export * from './integrations.js';
export * from './templates.js';
export * from './laminates.js';
