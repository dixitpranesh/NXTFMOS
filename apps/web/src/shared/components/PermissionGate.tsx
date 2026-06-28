import type { ReactNode } from 'react';
import { useAuthStore } from '@/features/auth/stores/auth-store';
import type { PermissionCode } from '@fmos/shared-constants';

interface PermissionGateProps {
  permission: PermissionCode;
  children: ReactNode;
  fallback?: ReactNode;
}

export function PermissionGate({ permission, children, fallback = null }: PermissionGateProps) {
  const hasPermission = useAuthStore((s) => s.hasPermission(permission));
  return hasPermission ? <>{children}</> : <>{fallback}</>;
}
