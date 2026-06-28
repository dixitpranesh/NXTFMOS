import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { WEBHOOK_EVENTS } from '@fmos/shared-constants';
import type { PermissionCode } from '@fmos/shared-constants';
import { useAuthStore } from '@/features/auth/stores/auth-store';
import { EmptyState } from '@/shared/components/EmptyState';
import {
  createApiKey,
  createWebhook,
  deleteWebhook,
  listApiKeys,
  listWebhookDeliveries,
  listWebhooks,
  revokeApiKey,
  testWebhook,
} from '../services/integrations-api';

const COMMON_SCOPES: PermissionCode[] = ['projects.read', 'projects.create', 'templates.read'];

export function IntegrationsPage() {
  const token = useAuthStore((s) => s.accessToken);
  const queryClient = useQueryClient();
  const [newKeyName, setNewKeyName] = useState('');
  const [newKeyScopes, setNewKeyScopes] = useState<PermissionCode[]>(['projects.read']);
  const [createdSecret, setCreatedSecret] = useState<string | null>(null);
  const [webhookUrl, setWebhookUrl] = useState('');
  const [webhookEvents, setWebhookEvents] = useState<string[]>(['quote.approved']);
  const [createdWebhookSecret, setCreatedWebhookSecret] = useState<string | null>(null);
  const [selectedWebhookId, setSelectedWebhookId] = useState<string | null>(null);

  const keysQuery = useQuery({
    queryKey: ['api-keys'],
    queryFn: () => listApiKeys(token!),
    enabled: !!token,
  });

  const webhooksQuery = useQuery({
    queryKey: ['webhooks'],
    queryFn: () => listWebhooks(token!),
    enabled: !!token,
  });

  const deliveriesQuery = useQuery({
    queryKey: ['webhook-deliveries', selectedWebhookId],
    queryFn: () => listWebhookDeliveries(token!, selectedWebhookId!),
    enabled: !!token && !!selectedWebhookId,
  });

  const createKeyMutation = useMutation({
    mutationFn: () => createApiKey(token!, { name: newKeyName, scopes: newKeyScopes }),
    onSuccess: (result) => {
      setCreatedSecret(result.secret);
      setNewKeyName('');
      queryClient.invalidateQueries({ queryKey: ['api-keys'] });
    },
  });

  const revokeKeyMutation = useMutation({
    mutationFn: (id: string) => revokeApiKey(token!, id),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['api-keys'] }),
  });

  const createWebhookMutation = useMutation({
    mutationFn: () =>
      createWebhook(token!, {
        url: webhookUrl,
        events: webhookEvents as (typeof WEBHOOK_EVENTS)[number][],
      }),
    onSuccess: (result) => {
      setCreatedWebhookSecret(result.secret);
      setWebhookUrl('');
      queryClient.invalidateQueries({ queryKey: ['webhooks'] });
    },
  });

  const deleteWebhookMutation = useMutation({
    mutationFn: (id: string) => deleteWebhook(token!, id),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['webhooks'] }),
  });

  const testWebhookMutation = useMutation({
    mutationFn: (id: string) => testWebhook(token!, id),
  });

  if (keysQuery.isLoading || webhooksQuery.isLoading) {
    return (
      <div className="flex justify-center py-12">
        <div className="h-8 w-8 animate-spin rounded-full border-4 border-brand-500 border-t-transparent" />
      </div>
    );
  }

  if (keysQuery.error || webhooksQuery.error) {
    return <p className="text-red-600">Failed to load integration settings.</p>;
  }

  const keys = keysQuery.data?.items ?? [];
  const webhooks = webhooksQuery.data?.items ?? [];

  return (
    <div className="space-y-8">
      <div>
        <h2 className="text-lg font-semibold text-slate-900">API Keys</h2>
        <p className="text-sm text-slate-600">Provision scoped keys for external integrations (F-010)</p>
      </div>

      {createdSecret && (
        <div className="rounded-lg border border-amber-200 bg-amber-50 p-4 text-sm">
          <p className="font-medium text-amber-900">Copy your API key now — it will not be shown again:</p>
          <code className="mt-2 block break-all rounded bg-white p-2 text-xs">{createdSecret}</code>
          <button
            type="button"
            onClick={() => setCreatedSecret(null)}
            className="mt-2 text-brand-600 hover:underline"
          >
            Dismiss
          </button>
        </div>
      )}

      <form
        className="space-y-3 rounded-lg border border-slate-200 p-4"
        onSubmit={(e) => {
          e.preventDefault();
          createKeyMutation.mutate();
        }}
      >
        <div>
          <label htmlFor="keyName" className="block text-sm font-medium text-slate-700">
            Key name
          </label>
          <input
            id="keyName"
            value={newKeyName}
            onChange={(e) => setNewKeyName(e.target.value)}
            className="mt-1 w-full rounded-lg border px-3 py-2 text-sm"
            required
          />
        </div>
        <fieldset>
          <legend className="text-sm font-medium text-slate-700">Scopes</legend>
          <div className="mt-2 flex flex-wrap gap-3">
            {COMMON_SCOPES.map((scope) => (
              <label key={scope} className="flex items-center gap-2 text-sm">
                <input
                  type="checkbox"
                  checked={newKeyScopes.includes(scope)}
                  onChange={(e) => {
                    setNewKeyScopes((prev) =>
                      e.target.checked ? [...prev, scope] : prev.filter((s) => s !== scope),
                    );
                  }}
                />
                {scope}
              </label>
            ))}
          </div>
        </fieldset>
        <button
          type="submit"
          disabled={createKeyMutation.isPending || !newKeyName.trim()}
          className="rounded-lg bg-brand-600 px-4 py-2 text-sm font-semibold text-white disabled:opacity-50"
        >
          Create API key
        </button>
      </form>

      {keys.length === 0 ? (
        <EmptyState title="No API keys" description="Create a key to authenticate external clients." />
      ) : (
        <table className="w-full text-left text-sm">
          <thead className="border-b bg-slate-50 text-slate-600">
            <tr>
              <th className="px-3 py-2">Name</th>
              <th className="px-3 py-2">Prefix</th>
              <th className="px-3 py-2">Scopes</th>
              <th className="px-3 py-2" />
            </tr>
          </thead>
          <tbody>
            {keys.map((key) => (
              <tr key={key.id} className="border-b border-slate-100">
                <td className="px-3 py-2">{key.name}</td>
                <td className="px-3 py-2 font-mono text-xs">{key.keyPrefix}…</td>
                <td className="px-3 py-2 text-slate-600">{key.scopes.join(', ')}</td>
                <td className="px-3 py-2 text-right">
                  <button
                    type="button"
                    onClick={() => revokeKeyMutation.mutate(key.id)}
                    className="text-sm text-red-600 hover:underline"
                  >
                    Revoke
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      )}

      <div className="border-t border-slate-200 pt-8">
        <h2 className="text-lg font-semibold text-slate-900">Webhooks</h2>
        <p className="text-sm text-slate-600">Outbound events signed with HMAC-SHA256 (REQ-API-003)</p>
      </div>

      {createdWebhookSecret && (
        <div className="rounded-lg border border-amber-200 bg-amber-50 p-4 text-sm">
          <p className="font-medium text-amber-900">Webhook signing secret:</p>
          <code className="mt-2 block break-all rounded bg-white p-2 text-xs">{createdWebhookSecret}</code>
          <button
            type="button"
            onClick={() => setCreatedWebhookSecret(null)}
            className="mt-2 text-brand-600 hover:underline"
          >
            Dismiss
          </button>
        </div>
      )}

      <form
        className="space-y-3 rounded-lg border border-slate-200 p-4"
        onSubmit={(e) => {
          e.preventDefault();
          createWebhookMutation.mutate();
        }}
      >
        <div>
          <label htmlFor="webhookUrl" className="block text-sm font-medium text-slate-700">
            Endpoint URL
          </label>
          <input
            id="webhookUrl"
            type="url"
            value={webhookUrl}
            onChange={(e) => setWebhookUrl(e.target.value)}
            className="mt-1 w-full rounded-lg border px-3 py-2 text-sm"
            placeholder="https://example.com/webhooks/fmos"
            required
          />
        </div>
        <fieldset>
          <legend className="text-sm font-medium text-slate-700">Events</legend>
          <div className="mt-2 flex flex-wrap gap-3">
            {WEBHOOK_EVENTS.map((event) => (
              <label key={event} className="flex items-center gap-2 text-sm">
                <input
                  type="checkbox"
                  checked={webhookEvents.includes(event)}
                  onChange={(e) => {
                    setWebhookEvents((prev) =>
                      e.target.checked ? [...prev, event] : prev.filter((ev) => ev !== event),
                    );
                  }}
                />
                {event}
              </label>
            ))}
          </div>
        </fieldset>
        <button
          type="submit"
          disabled={createWebhookMutation.isPending || webhookEvents.length === 0}
          className="rounded-lg bg-brand-600 px-4 py-2 text-sm font-semibold text-white disabled:opacity-50"
        >
          Add webhook
        </button>
      </form>

      {webhooks.length === 0 ? (
        <EmptyState title="No webhooks" description="Register an endpoint to receive FMOS events." />
      ) : (
        <div className="space-y-4">
          {webhooks.map((hook) => (
            <div key={hook.id} className="rounded-lg border border-slate-200 p-4">
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div>
                  <p className="font-medium text-slate-900">{hook.url}</p>
                  <p className="text-xs text-slate-500">{hook.events.join(', ')}</p>
                  <p className="text-xs text-slate-500">
                    {hook.enabled ? 'Enabled' : 'Disabled'} · Created{' '}
                    {new Date(hook.createdAt).toLocaleDateString()}
                  </p>
                </div>
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      setSelectedWebhookId(hook.id);
                      testWebhookMutation.mutate(hook.id);
                    }}
                    className="text-sm text-brand-600 hover:underline"
                  >
                    Test
                  </button>
                  <button
                    type="button"
                    onClick={() => setSelectedWebhookId(hook.id)}
                    className="text-sm text-slate-600 hover:underline"
                  >
                    Deliveries
                  </button>
                  <button
                    type="button"
                    onClick={() => deleteWebhookMutation.mutate(hook.id)}
                    className="text-sm text-red-600 hover:underline"
                  >
                    Delete
                  </button>
                </div>
              </div>
              {testWebhookMutation.isSuccess && selectedWebhookId === hook.id && (
                <p className="mt-2 text-xs text-slate-600">
                  Last test: {testWebhookMutation.data?.delivered ? 'delivered' : 'failed'}
                  {testWebhookMutation.data?.statusCode != null &&
                    ` (${testWebhookMutation.data.statusCode})`}
                </p>
              )}
            </div>
          ))}
        </div>
      )}

      {selectedWebhookId && deliveriesQuery.data && (
        <div className="rounded-lg border border-slate-200 p-4">
          <h3 className="font-medium text-slate-900">Recent deliveries</h3>
          {deliveriesQuery.data.items.length === 0 ? (
            <p className="mt-2 text-sm text-slate-500">No deliveries yet.</p>
          ) : (
            <ul className="mt-2 space-y-1 text-sm">
              {deliveriesQuery.data.items.map((d) => (
                <li key={d.id} className="text-slate-600">
                  {d.eventType} — {d.status}
                  {d.responseCode != null && ` (${d.responseCode})`} ·{' '}
                  {new Date(d.createdAt).toLocaleString()}
                </li>
              ))}
            </ul>
          )}
        </div>
      )}
    </div>
  );
}
