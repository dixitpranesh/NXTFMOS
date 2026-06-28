import type { ReactNode } from 'react';
import { Navigate, useLocation } from 'react-router-dom';
import { useAuthStore } from '@/features/auth/stores/auth-store';

interface ProtectedRouteProps {
  children: ReactNode;
  permission?: string;
  superUserOnly?: boolean;
}

export function ProtectedRoute({ children, permission, superUserOnly }: ProtectedRouteProps) {
  const location = useLocation();
  const { accessToken, isInitialized, isLoading, hasPermission, user } = useAuthStore();

  if (!isInitialized || isLoading) {
    return (
      <div className="flex min-h-screen items-center justify-center">
        <div className="h-8 w-8 animate-spin rounded-full border-4 border-brand-500 border-t-transparent" />
      </div>
    );
  }

  if (!accessToken) {
    return <Navigate to="/login" state={{ from: location }} replace />;
  }

  if (permission && !hasPermission(permission as never)) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center gap-4 p-8">
        <h1 className="text-2xl font-semibold text-slate-900">Access Denied</h1>
        <p className="text-slate-600">You do not have permission to view this page.</p>
      </div>
    );
  }

  if (superUserOnly && !user?.isSuperUser) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center gap-4 p-8">
        <h1 className="text-2xl font-semibold text-slate-900">Access Denied</h1>
        <p className="text-slate-600">Platform administrator access is required.</p>
      </div>
    );
  }

  return <>{children}</>;
}
