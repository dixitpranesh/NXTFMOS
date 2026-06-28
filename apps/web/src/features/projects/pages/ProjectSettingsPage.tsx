import { useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { updateProjectSchema, type UpdateProjectInput } from '@fmos/shared-validation';
import { useAuthStore } from '@/features/auth/stores/auth-store';
import { deleteProject, exportFloorPlan, getProject, updateProject } from '../services/project-api';
import { PermissionGate } from '@/shared/components/PermissionGate';

export function ProjectSettingsPage() {
  const { projectId = '' } = useParams();
  const navigate = useNavigate();
  const token = useAuthStore((s) => s.accessToken);
  const queryClient = useQueryClient();
  const [message, setMessage] = useState<string | null>(null);

  const { data, isLoading } = useQuery({
    queryKey: ['project', projectId],
    queryFn: () => getProject(token!, projectId),
    enabled: !!token && !!projectId,
  });

  const { register, handleSubmit, formState: { errors, isSubmitting } } = useForm<UpdateProjectInput>({
    resolver: zodResolver(updateProjectSchema),
    values: data ? { name: data.project.name } : undefined,
  });

  const updateMutation = useMutation({
    mutationFn: (input: UpdateProjectInput) => updateProject(token!, projectId, input),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['project', projectId] });
      setMessage('Project updated.');
    },
  });

  const deleteMutation = useMutation({
    mutationFn: () => deleteProject(token!, projectId),
    onSuccess: () => navigate('/projects'),
  });

  const handleExport = async (format: 'dxf' | 'svg' | 'png') => {
    try {
      const { blob, fileName } = await exportFloorPlan(token!, projectId, format);
      const url = URL.createObjectURL(blob);
      const anchor = document.createElement('a');
      anchor.href = url;
      anchor.download = fileName;
      anchor.click();
      URL.revokeObjectURL(url);
    } catch {
      setMessage('Floor plan export failed.');
    }
  };

  if (isLoading) {
    return <div className="animate-pulse h-32 rounded-xl bg-slate-200" />;
  }

  return (
    <div className="mx-auto max-w-lg p-6">
      <Link to={`/workspace/${projectId}`} className="text-sm text-brand-600">
        ← Back to workspace
      </Link>
      <h1 className="mt-4 text-2xl font-bold">Project settings</h1>

      {message && <p className="mt-2 text-sm text-green-600">{message}</p>}

      <form
        onSubmit={handleSubmit((values) => updateMutation.mutate(values))}
        className="mt-6 space-y-4 rounded-xl border bg-white p-6"
      >
        <div>
          <label htmlFor="name" className="block text-sm font-medium text-slate-700">
            Name
          </label>
          <input id="name" className="mt-1 w-full rounded-lg border px-3 py-2 text-sm" {...register('name')} />
          {errors.name && <p className="mt-1 text-sm text-red-600">{errors.name.message}</p>}
        </div>
        <div className="text-sm text-slate-600">
          Status: {data?.quoteStatus} · {data?.editLocked ? 'Locked' : 'Editable'}
        </div>
        <PermissionGate permission="projects.update">
          <button
            type="submit"
            disabled={isSubmitting || data?.editLocked}
            className="rounded-lg bg-brand-600 px-4 py-2 text-sm font-semibold text-white disabled:opacity-50"
          >
            Save
          </button>
        </PermissionGate>
      </form>

      <PermissionGate permission="projects.read">
        <div className="mt-8 rounded-xl border bg-white p-6">
          <h2 className="font-semibold text-slate-900">Floor plan export</h2>
          <p className="mt-1 text-sm text-slate-600">Download project layout (REQ-CAD-006)</p>
          <div className="mt-4 flex flex-wrap gap-2">
            {(['svg', 'dxf', 'png'] as const).map((format) => (
              <button
                key={format}
                type="button"
                onClick={() => handleExport(format)}
                className="rounded-lg border border-slate-300 px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
              >
                Export {format.toUpperCase()}
              </button>
            ))}
          </div>
        </div>
      </PermissionGate>

      <PermissionGate permission="projects.delete">
        <div className="mt-8 rounded-xl border border-red-200 bg-red-50 p-6">
          <h2 className="font-semibold text-red-900">Danger zone</h2>
          <button
            type="button"
            onClick={() => deleteMutation.mutate()}
            className="mt-3 rounded-lg bg-red-600 px-4 py-2 text-sm font-semibold text-white"
          >
            Delete project
          </button>
        </div>
      </PermissionGate>
    </div>
  );
}
