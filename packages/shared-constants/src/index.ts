export const SYSTEM_ROLE_NAMES = ['Owner', 'Admin', 'Designer', 'Viewer'] as const;
export type SystemRoleName = (typeof SYSTEM_ROLE_NAMES)[number];

/** All 19 permission codes from FRD §3.3 */
export const PERMISSION_CODES = [
  'projects.create',
  'projects.read',
  'projects.update',
  'projects.delete',
  'modules.create',
  'modules.read',
  'modules.update',
  'modules.delete',
  'manufacturing.run',
  'manufacturing.export',
  'materials.manage',
  'rules.manage',
  'org.manage',
  'org.invite',
  'org.remove_members',
  'billing.manage',
  'templates.create',
  'templates.read',
  'optimization.run',
] as const;

export type PermissionCode = (typeof PERMISSION_CODES)[number];

export const ROLE_PERMISSIONS: Record<SystemRoleName, readonly PermissionCode[]> = {
  Owner: PERMISSION_CODES,
  Admin: PERMISSION_CODES.filter((p) => p !== 'billing.manage'),
  Designer: [
    'projects.create',
    'projects.read',
    'projects.update',
    'modules.create',
    'modules.read',
    'modules.update',
    'manufacturing.run',
    'manufacturing.export',
    'templates.create',
    'templates.read',
    'optimization.run',
  ],
  Viewer: ['projects.read', 'modules.read', 'templates.read'],
};

export const SUBSCRIPTION_PLAN_CODES = [
  'free',
  'starter',
  'professional',
  'enterprise',
] as const;

export type SubscriptionPlanCode = (typeof SUBSCRIPTION_PLAN_CODES)[number];

/** Placeholder limits — GAP-02: pending product sign-off */
export interface PlanLimits {
  maxProjects: number;
  maxMembers: number;
  maxModules: number;
  maxOptimizationsPerMonth: number;
}

export const DEFAULT_PLAN_LIMITS: Record<SubscriptionPlanCode, PlanLimits> = {
  free: {
    maxProjects: 3,
    maxMembers: 2,
    maxModules: 50,
    maxOptimizationsPerMonth: 5,
  },
  starter: {
    maxProjects: 10,
    maxMembers: 5,
    maxModules: 200,
    maxOptimizationsPerMonth: 20,
  },
  professional: {
    maxProjects: 50,
    maxMembers: 25,
    maxModules: 2000,
    maxOptimizationsPerMonth: 100,
  },
  enterprise: {
    maxProjects: -1,
    maxMembers: -1,
    maxModules: -1,
    maxOptimizationsPerMonth: -1,
  },
};

export const REFRESH_TOKEN_COOKIE = 'fmos_refresh_token';

export const CAPACITY_RESOURCES = [
  'projects',
  'members',
  'modules',
  'optimizations',
] as const;

export type CapacityResource = (typeof CAPACITY_RESOURCES)[number];

export * from './spatial.js';
export * from './engineering.js';
export * from './commercial.js';
export * from './manufacturing.js';
export * from './integrations.js';
export * from './legacy-config.js';
export * from './laminate-catalog.js';
