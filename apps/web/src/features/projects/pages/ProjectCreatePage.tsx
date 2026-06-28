import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { createProjectSchema, type CreateProjectInput } from '@fmos/shared-validation';
import { useAuthStore } from '@/features/auth/stores/auth-store';
import { createProject } from '../services/project-api';

export function ProjectCreatePage() {
  const navigate = useNavigate();
  const token = useAuthStore((s) => s.accessToken);
  const [error, setError] = useState<string | null>(null);

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<CreateProjectInput>({
    resolver: zodResolver(createProjectSchema),
  });

  const onSubmit = async (data: CreateProjectInput) => {
    setError(null);
    try {
      const result = await createProject(token!, data);
      navigate(`/workspace/${result.project.id}`);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to create project');
    }
  };

  return (
    <div className="mx-auto max-w-lg">
      <Link to="/projects" className="text-sm text-brand-600 hover:text-brand-700">
        ← Back to projects
      </Link>
      <h1 className="mt-4 text-2xl font-bold text-slate-900">New project</h1>
      <form onSubmit={handleSubmit(onSubmit)} className="mt-6 space-y-4 rounded-xl border bg-white p-6">
        {error && (
          <div className="rounded-lg bg-red-50 px-4 py-3 text-sm text-red-700">{error}</div>
        )}
        <div>
          <label htmlFor="name" className="block text-sm font-medium text-slate-700">
            Project name
          </label>
          <input
            id="name"
            className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
            {...register('name')}
          />
          {errors.name && <p className="mt-1 text-sm text-red-600">{errors.name.message}</p>}
        </div>
        <button
          type="submit"
          disabled={isSubmitting}
          className="rounded-lg bg-brand-600 px-4 py-2 text-sm font-semibold text-white hover:bg-brand-700 disabled:opacity-50"
        >
          {isSubmitting ? 'Creating…' : 'Create project'}
        </button>
      </form>
    </div>
  );
}
