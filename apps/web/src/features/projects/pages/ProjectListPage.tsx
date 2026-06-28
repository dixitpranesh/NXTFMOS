import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { useAuthStore } from '@/features/auth/stores/auth-store';
import { listProjects } from '../services/project-api';
import { EmptyState } from '@/shared/components/EmptyState';
import { PermissionGate } from '@/shared/components/PermissionGate';

export function ProjectListPage() {
  const token = useAuthStore((s) => s.accessToken);
  const [search, setSearch] = useState('');

  const { data, isLoading, error } = useQuery({
    queryKey: ['projects', search],
    queryFn: () => listProjects(token!, { search: search || undefined }),
    enabled: !!token,
  });

  if (isLoading) {
    return (
      <div className="animate-pulse space-y-4">
        <div className="h-8 w-48 rounded bg-slate-200" />
        <div className="h-48 rounded-xl bg-slate-200" />
      </div>
    );
  }

  if (error) {
    return (
      <div className="rounded-lg bg-red-50 px-4 py-3 text-red-700">
        Failed to load projects.
      </div>
    );
  }

  return (
    <div>
      <div className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Projects</h1>
          <p className="mt-1 text-slate-600">Design and manufacturing projects</p>
        </div>
        <PermissionGate permission="projects.create">
          <Link
            to="/projects/new"
            className="inline-flex rounded-lg bg-brand-600 px-4 py-2 text-sm font-semibold text-white hover:bg-brand-700"
          >
            New project
          </Link>
        </PermissionGate>
      </div>

      <input
        type="search"
        placeholder="Search projects…"
        value={search}
        onChange={(e) => setSearch(e.target.value)}
        className="mb-4 w-full max-w-md rounded-lg border border-slate-300 px-3 py-2 text-sm"
        aria-label="Search projects"
      />

      {!data?.items.length ? (
        <EmptyState
          title="No projects yet"
          description="Create your first project to start designing spatial layouts."
          action={
            <PermissionGate permission="projects.create">
              <Link
                to="/projects/new"
                className="rounded-lg bg-brand-600 px-4 py-2 text-sm font-semibold text-white"
              >
                Create project
              </Link>
            </PermissionGate>
          }
        />
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {data.items.map((project) => (
            <Link
              key={project.id}
              to={`/workspace/${project.id}`}
              className="rounded-xl border border-slate-200 bg-white p-5 transition hover:border-brand-300 hover:shadow-sm"
            >
              <h2 className="font-semibold text-slate-900">{project.name}</h2>
              <p className="mt-2 text-sm text-slate-500">
                {project.editLocked ? 'Locked' : 'Draft'} · {project.quoteStatus}
              </p>
              <p className="mt-1 text-xs text-slate-400">
                Updated {new Date(project.updatedAt).toLocaleDateString()}
              </p>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
