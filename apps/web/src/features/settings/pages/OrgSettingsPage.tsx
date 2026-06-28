import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { updateOrganizationSchema } from '@fmos/shared-validation';
import type { ApiOrganization } from '@fmos/shared-types';
import { z } from 'zod';
import { apiRequest } from '@/shared/lib/api-client';
import { useAuthStore } from '@/features/auth/stores/auth-store';

type OrgForm = z.infer<typeof updateOrganizationSchema>;

export function OrgSettingsPage() {
  const accessToken = useAuthStore((s) => s.accessToken);
  const queryClient = useQueryClient();

  const { data: org, isLoading } = useQuery({
    queryKey: ['organization', 'current'],
    queryFn: () =>
      apiRequest<ApiOrganization>('/v1/organizations/current', { token: accessToken }),
    enabled: !!accessToken,
  });

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting, isDirty },
  } = useForm<OrgForm>({
    resolver: zodResolver(updateOrganizationSchema),
    values: org ? { name: org.name } : undefined,
  });

  const mutation = useMutation({
    mutationFn: (data: OrgForm) =>
      apiRequest<ApiOrganization>('/v1/organizations/current', {
        method: 'PATCH',
        token: accessToken,
        body: JSON.stringify(data),
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['organization'] });
    },
  });

  if (isLoading) {
    return <div className="animate-pulse h-32 rounded-xl bg-slate-200" />;
  }

  return (
    <div>
      <h2 className="text-lg font-semibold text-slate-900">Organization settings</h2>
      <p className="mt-1 text-sm text-slate-600">Update your organization profile</p>

      <form
        onSubmit={handleSubmit((data) => mutation.mutate(data))}
        className="mt-6 max-w-md space-y-4"
      >
        <div>
          <label htmlFor="name" className="block text-sm font-medium text-slate-700">
            Organization name
          </label>
          <input
            id="name"
            type="text"
            className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
            {...register('name')}
          />
          {errors.name && (
            <p className="mt-1 text-sm text-red-600">{errors.name.message}</p>
          )}
        </div>

        <div>
          <label className="block text-sm font-medium text-slate-700">Plan tier</label>
          <p className="mt-1 text-sm text-slate-600 capitalize">{org?.planTier}</p>
        </div>

        <button
          type="submit"
          disabled={isSubmitting || !isDirty}
          className="rounded-lg bg-brand-600 px-4 py-2 text-sm font-semibold text-white hover:bg-brand-700 disabled:opacity-50"
        >
          {isSubmitting ? 'Saving...' : 'Save changes'}
        </button>

        {mutation.isSuccess && (
          <p className="text-sm text-green-600">Organization updated successfully.</p>
        )}
        {mutation.isError && (
          <p className="text-sm text-red-600">Failed to update organization.</p>
        )}
      </form>
    </div>
  );
}
