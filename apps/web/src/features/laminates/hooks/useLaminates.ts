import { useQuery } from '@tanstack/react-query';
import { useAuthStore } from '@/features/auth/stores/auth-store';
import type { LaminateListParams } from '../services/laminate-api';
import { getLaminate, getLaminateBrands, listLaminates } from '../services/laminate-api';

export function useLaminates(params: LaminateListParams = {}) {
  const token = useAuthStore((s) => s.accessToken);
  return useQuery({
    queryKey: ['laminates', params],
    queryFn: () => listLaminates(token!, params),
    enabled: Boolean(token),
    staleTime: 5 * 60 * 1000,
  });
}

export function useLaminate(id: string | null | undefined) {
  const token = useAuthStore((s) => s.accessToken);
  return useQuery({
    queryKey: ['laminate', id],
    queryFn: () => getLaminate(token!, id!),
    enabled: Boolean(token && id),
    staleTime: 5 * 60 * 1000,
  });
}

export function useLaminateBrands() {
  const token = useAuthStore((s) => s.accessToken);
  return useQuery({
    queryKey: ['laminate-brands'],
    queryFn: () => getLaminateBrands(token!),
    enabled: Boolean(token),
    staleTime: 10 * 60 * 1000,
  });
}
