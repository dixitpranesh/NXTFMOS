import { Outlet, Link, useParams } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { useAuthStore } from '@/features/auth/stores/auth-store';
import { getProject } from '@/features/projects/services/project-api';

export function WorkspaceLayout() {
  const { projectId = '' } = useParams();
  const token = useAuthStore((s) => s.accessToken);

  const { data, isLoading } = useQuery({
    queryKey: ['project', projectId],
    queryFn: () => getProject(token!, projectId),
    enabled: !!token && !!projectId,
  });

  return (
    <div className="flex h-screen flex-col bg-slate-100">
      <header className="flex items-center justify-between border-b border-slate-200 bg-white px-4 py-3">
        <div className="flex items-center gap-4">
          <Link to="/projects" className="text-sm font-medium text-brand-600 hover:text-brand-700">
            ← Projects
          </Link>
          <div>
            <h1 className="text-lg font-semibold text-slate-900">
              {isLoading ? 'Loading…' : data?.project.name}
            </h1>
            <p className="text-xs text-slate-500">
              {data?.editLocked ? 'Locked' : 'Draft'} · Quote: {data?.quoteStatus}
            </p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <Link
            to={`/workspace/${projectId}/manufacturing`}
            className="rounded-lg border border-slate-300 px-3 py-1.5 text-sm text-slate-700 hover:bg-slate-50"
          >
            Manufacturing
          </Link>
          <Link
            to={`/workspace/${projectId}/settings`}
            className="rounded-lg border border-slate-300 px-3 py-1.5 text-sm text-slate-700 hover:bg-slate-50"
          >
            Project settings
          </Link>
        </div>
      </header>
      <Outlet />
    </div>
  );
}
