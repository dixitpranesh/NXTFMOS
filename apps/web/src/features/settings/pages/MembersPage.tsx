import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { inviteMemberSchema, type InviteMemberInput } from '@fmos/shared-validation';
import type { ApiMember, ApiRole, InviteResponse, PaginatedResponse } from '@fmos/shared-types';
import { apiRequest } from '@/shared/lib/api-client';
import { useAuthStore } from '@/features/auth/stores/auth-store';
import { EmptyState } from '@/shared/components/EmptyState';
import { PermissionGate } from '@/shared/components/PermissionGate';

export function MembersPage() {
  const accessToken = useAuthStore((s) => s.accessToken);
  const queryClient = useQueryClient();
  const [showInvite, setShowInvite] = useState(false);
  const [message, setMessage] = useState<string | null>(null);

  const { data: members, isLoading, error } = useQuery({
    queryKey: ['members'],
    queryFn: () =>
      apiRequest<PaginatedResponse<ApiMember>>('/v1/organizations/current/members', {
        token: accessToken,
      }),
    enabled: !!accessToken,
  });

  const { data: roles } = useQuery({
    queryKey: ['roles'],
    queryFn: () =>
      apiRequest<{ items: ApiRole[] }>('/v1/organizations/roles', { token: accessToken }),
    enabled: !!accessToken && showInvite,
  });

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<InviteMemberInput>({
    resolver: zodResolver(inviteMemberSchema),
  });

  const inviteMutation = useMutation({
    mutationFn: (data: InviteMemberInput) =>
      apiRequest<InviteResponse>('/v1/organizations/current/members/invite', {
        method: 'POST',
        token: accessToken,
        body: JSON.stringify(data),
      }),
    onSuccess: () => {
      setMessage('Invitation created successfully.');
      setShowInvite(false);
      reset();
      queryClient.invalidateQueries({ queryKey: ['members'] });
    },
    onError: (err: Error) => {
      setMessage(err.message);
    },
  });

  const removeMutation = useMutation({
    mutationFn: (userId: string) =>
      apiRequest(`/v1/organizations/current/members/${userId}`, {
        method: 'DELETE',
        token: accessToken,
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['members'] });
    },
  });

  const inviteableRoles = roles?.items.filter((r) => r.name !== 'Owner') ?? [];

  if (isLoading) {
    return <div className="animate-pulse h-48 rounded-xl bg-slate-200" />;
  }

  if (error) {
    return (
      <div className="rounded-lg bg-red-50 px-4 py-3 text-red-700">
        Failed to load members.
      </div>
    );
  }

  return (
    <div>
      <div className="mb-6 flex items-center justify-between">
        <div>
          <h2 className="text-lg font-semibold text-slate-900">Team members</h2>
          <p className="text-sm text-slate-600">Manage who has access to your organization</p>
        </div>
        <PermissionGate permission="org.invite">
          <button
            type="button"
            onClick={() => setShowInvite(!showInvite)}
            className="rounded-lg bg-brand-600 px-4 py-2 text-sm font-semibold text-white hover:bg-brand-700"
          >
            Invite member
          </button>
        </PermissionGate>
      </div>

      {message && (
        <div className="mb-4 rounded-lg bg-brand-50 px-4 py-3 text-sm text-brand-800">
          {message}
        </div>
      )}

      {showInvite && (
        <form
          onSubmit={handleSubmit((data) => inviteMutation.mutate(data))}
          className="mb-6 rounded-lg border border-slate-200 bg-slate-50 p-4 space-y-4"
        >
          <div>
            <label htmlFor="inviteEmail" className="block text-sm font-medium text-slate-700">
              Email
            </label>
            <input
              id="inviteEmail"
              type="email"
              className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              {...register('email')}
            />
            {errors.email && (
              <p className="mt-1 text-sm text-red-600">{errors.email.message}</p>
            )}
          </div>
          <div>
            <label htmlFor="roleId" className="block text-sm font-medium text-slate-700">
              Role
            </label>
            <select
              id="roleId"
              className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              {...register('roleId')}
            >
              <option value="">Select role</option>
              {inviteableRoles.map((role) => (
                <option key={role.id} value={role.id}>
                  {role.name}
                </option>
              ))}
            </select>
            {errors.roleId && (
              <p className="mt-1 text-sm text-red-600">{errors.roleId.message}</p>
            )}
          </div>
          <button
            type="submit"
            disabled={isSubmitting}
            className="rounded-lg bg-brand-600 px-4 py-2 text-sm font-semibold text-white hover:bg-brand-700 disabled:opacity-50"
          >
            Send invite
          </button>
        </form>
      )}

      {!members?.items.length ? (
        <EmptyState
          title="No members found"
          description="Invite team members to collaborate on projects."
        />
      ) : (
        <div className="overflow-hidden rounded-lg border border-slate-200">
          <table className="min-w-full divide-y divide-slate-200">
            <thead className="bg-slate-50">
              <tr>
                <th className="px-4 py-3 text-left text-xs font-medium uppercase text-slate-500">
                  Email
                </th>
                <th className="px-4 py-3 text-left text-xs font-medium uppercase text-slate-500">
                  Role
                </th>
                <th className="px-4 py-3 text-left text-xs font-medium uppercase text-slate-500">
                  Joined
                </th>
                <th className="px-4 py-3 text-right text-xs font-medium uppercase text-slate-500">
                  Actions
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200 bg-white">
              {members.items.map((member) => (
                <tr key={member.id}>
                  <td className="px-4 py-3 text-sm text-slate-900">{member.email}</td>
                  <td className="px-4 py-3 text-sm text-slate-600">{member.roleName}</td>
                  <td className="px-4 py-3 text-sm text-slate-600">
                    {new Date(member.createdAt).toLocaleDateString()}
                  </td>
                  <td className="px-4 py-3 text-right">
                    <PermissionGate permission="org.remove_members">
                      {member.roleName !== 'Owner' && (
                        <button
                          type="button"
                          onClick={() => removeMutation.mutate(member.userId)}
                          className="text-sm text-red-600 hover:text-red-700"
                        >
                          Remove
                        </button>
                      )}
                    </PermissionGate>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
