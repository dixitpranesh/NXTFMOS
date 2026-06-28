import { create } from 'zustand';
import type { ApiOrganizationSummary, ApiUser, AuthTokensResponse } from '@fmos/shared-types';
import type { PermissionCode } from '@fmos/shared-constants';
import { apiRequest } from '@/shared/lib/api-client';

interface AuthState {
  user: ApiUser | null;
  accessToken: string | null;
  organizations: ApiOrganizationSummary[];
  currentOrg: ApiOrganizationSummary | null;
  isLoading: boolean;
  isInitialized: boolean;
  setSession: (response: AuthTokensResponse) => void;
  clearSession: () => void;
  initialize: () => Promise<void>;
  logout: () => Promise<void>;
  hasPermission: (code: PermissionCode) => boolean;
}

function decodePermissions(token: string): PermissionCode[] {
  try {
    const payload = JSON.parse(atob(token.split('.')[1] ?? ''));
    return payload.permissions ?? [];
  } catch {
    return [];
  }
}

export const useAuthStore = create<AuthState>((set, get) => ({
  user: null,
  accessToken: null,
  organizations: [],
  currentOrg: null,
  isLoading: false,
  isInitialized: false,

  setSession: (response) => {
    const orgs = response.organizations ?? [];
    const currentOrg = response.organization
      ? {
          id: response.organization.id,
          name: response.organization.name,
          slug: response.organization.slug,
          roleName: 'Owner',
        }
      : orgs[0] ?? null;

    sessionStorage.setItem('fmos_user', JSON.stringify(response.user));

    set({
      user: response.user,
      accessToken: response.accessToken,
      organizations: orgs.length > 0 ? orgs : currentOrg ? [currentOrg] : [],
      currentOrg,
    });
  },

  clearSession: () => {
    sessionStorage.removeItem('fmos_user');
    set({
      user: null,
      accessToken: null,
      organizations: [],
      currentOrg: null,
    });
  },

  initialize: async () => {
    if (get().isInitialized) return;

    set({ isLoading: true });
    try {
      const storedUser = sessionStorage.getItem('fmos_user');
      const result = await apiRequest<{ accessToken: string }>('/v1/auth/refresh', {
        method: 'POST',
      });

      set({
        accessToken: result.accessToken,
        user: storedUser ? JSON.parse(storedUser) : get().user,
        isInitialized: true,
        isLoading: false,
      });
    } catch {
      sessionStorage.removeItem('fmos_user');
      set({ isInitialized: true, isLoading: false });
    }
  },

  logout: async () => {
    const token = get().accessToken;
    try {
      await apiRequest('/v1/auth/logout', {
        method: 'POST',
        token,
      });
    } finally {
      get().clearSession();
    }
  },

  hasPermission: (code) => {
    const token = get().accessToken;
    if (!token) return false;
    const permissions = decodePermissions(token);
    const user = get().user;
    if (user?.isSuperUser) return true;
    return permissions.includes(code);
  },
}));
