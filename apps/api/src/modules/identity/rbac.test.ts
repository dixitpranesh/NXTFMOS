import { PERMISSION_CODES, ROLE_PERMISSIONS, SYSTEM_ROLE_NAMES } from '@fmos/shared-constants';
import { describe, it, expect } from 'vitest';

describe('RBAC Constants', () => {
  it('defines exactly 19 permissions per FRD §3.3', () => {
    expect(PERMISSION_CODES).toHaveLength(19);
  });

  it('assigns all 19 permissions to Owner', () => {
    expect(ROLE_PERMISSIONS.Owner).toHaveLength(19);
  });

  it('excludes billing.manage from Admin', () => {
    expect(ROLE_PERMISSIONS.Admin).not.toContain('billing.manage');
    expect(ROLE_PERMISSIONS.Admin).toHaveLength(18);
  });

  it('defines 4 system roles', () => {
    expect(SYSTEM_ROLE_NAMES).toHaveLength(4);
  });

  it('limits Viewer to read-only permissions', () => {
    expect(ROLE_PERMISSIONS.Viewer).toEqual([
      'projects.read',
      'modules.read',
      'templates.read',
    ]);
  });
});
