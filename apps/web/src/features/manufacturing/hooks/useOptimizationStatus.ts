import { useEffect, useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { getOptimizationStatus } from '../services/manufacturing-api';

export function useOptimizationStatus(token: string | null, runId: string | null) {
  const queryClient = useQueryClient();
  const [sseConnected, setSseConnected] = useState(false);

  const query = useQuery({
    queryKey: ['optimization-status', runId],
    queryFn: () => getOptimizationStatus(token!, runId!),
    enabled: !!token && !!runId,
    refetchInterval: (q) => {
      const status = q.state.data?.status;
      if (status === 'completed' || status === 'failed') {
        return false;
      }
      return sseConnected ? 5000 : 2000;
    },
  });

  useEffect(() => {
    if (!token || !runId) {
      return;
    }

    const base = import.meta.env.VITE_API_URL ?? 'http://localhost:3001';
    const source = new EventSource(
      `${base}/v1/optimization/${runId}/events?access_token=${encodeURIComponent(token)}`,
    );

    source.onopen = () => setSseConnected(true);
    source.onmessage = () => {
      void queryClient.invalidateQueries({ queryKey: ['optimization-status', runId] });
    };
    source.onerror = () => setSseConnected(false);

    return () => {
      source.close();
      setSseConnected(false);
    };
  }, [token, runId, queryClient]);

  return { ...query, sseConnected };
}
