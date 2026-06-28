import { useQuery } from '@tanstack/react-query';
import type { PlatformConfigKey } from '@fmos/shared-constants';
import { useAuthStore } from '@/features/auth/stores/auth-store';
import { getPlatformConfig } from '../services/config-api';

export function usePlatformConfig<T = unknown>(key: PlatformConfigKey) {
  const token = useAuthStore((s) => s.accessToken);

  return useQuery({
    queryKey: ['platform-config', key],
    queryFn: async () => {
      const result = await getPlatformConfig(token!, key);
      return result.payload as T;
    },
    enabled: !!token,
    staleTime: 60 * 60 * 1000,
  });
}
