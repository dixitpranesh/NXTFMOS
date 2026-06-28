import { Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import type { ApiOrganization } from '@fmos/shared-types';
import { apiRequest } from '@/shared/lib/api-client';
import { useAuthStore } from '@/features/auth/stores/auth-store';
import { PermissionGate } from '@/shared/components/PermissionGate';

export function DashboardPage() {
  const accessToken = useAuthStore((s) => s.accessToken);
  const user = useAuthStore((s) => s.user);

  const { data: org, isLoading, error } = useQuery({
    queryKey: ['organization', 'current'],
    queryFn: () =>
      apiRequest<ApiOrganization>('/v1/organizations/current', { token: accessToken }),
    enabled: !!accessToken,
  });

  if (isLoading) {
    return (
      <div className="animate-pulse space-y-4">
        <div className="h-8 w-48 rounded bg-slate-200" />
        <div className="h-32 rounded-xl bg-slate-200" />
      </div>
    );
  }

  if (error) {
    return (
      <div className="rounded-lg bg-red-50 px-4 py-3 text-red-700">
        Failed to load dashboard. Please try again.
      </div>
    );
  }

  return (
    <div>
      <h1 className="text-2xl font-bold text-slate-900">Dashboard</h1>
      <p className="mt-1 text-slate-600">Welcome back, {user?.email}</p>

      <div className="mt-8 grid gap-6 md:grid-cols-2 lg:grid-cols-3">
        <div className="rounded-xl border border-slate-200 bg-white p-6">
          <h2 className="text-sm font-medium text-slate-500">Organization</h2>
          <p className="mt-2 text-xl font-semibold text-slate-900">{org?.name}</p>
          <p className="mt-1 text-sm text-slate-600">Plan: {org?.planTier}</p>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-6">
          <h2 className="text-sm font-medium text-slate-500">Members</h2>
          <p className="mt-2 text-xl font-semibold text-slate-900">{org?.memberCount ?? 0}</p>
          <PermissionGate permission="org.manage">
            <Link
              to="/settings/members"
              className="mt-2 inline-block text-sm text-brand-600 hover:text-brand-700"
            >
              Manage members
            </Link>
          </PermissionGate>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-6">
          <h2 className="text-sm font-medium text-slate-500">Projects</h2>
          <p className="mt-2 text-xl font-semibold text-slate-900">—</p>
          <Link
            to="/projects"
            className="mt-2 inline-block text-sm text-brand-600 hover:text-brand-700"
          >
            View all projects
          </Link>
        </div>
      </div>
    </div>
  );
}
