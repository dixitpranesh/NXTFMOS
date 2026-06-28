import { useEffect, useRef } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import type { UpdateSpatialNodeInput } from '@fmos/shared-validation';
import { updateSpatialNode } from '../services/spatial-api';
import { useAuthStore } from '@/features/auth/stores/auth-store';
import { useCanvasStore } from '../stores/canvas-store';

export function useDebounceSave(projectId: string, delayMs = 500) {
  const token = useAuthStore((s) => s.accessToken);
  const queryClient = useQueryClient();
  const setIsSaving = useCanvasStore((s) => s.setIsSaving);
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const pendingRef = useRef<{ nodeId: string; data: UpdateSpatialNodeInput } | null>(null);

  const mutation = useMutation({
    mutationFn: ({ nodeId, data }: { nodeId: string; data: UpdateSpatialNodeInput }) =>
      updateSpatialNode(token!, nodeId, data),
    onMutate: () => setIsSaving(true),
    onSettled: () => setIsSaving(false),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['spatial-tree', projectId] });
    },
  });

  const scheduleSave = (nodeId: string, data: UpdateSpatialNodeInput) => {
    pendingRef.current = { nodeId, data };
    if (timerRef.current) clearTimeout(timerRef.current);
    timerRef.current = setTimeout(() => {
      if (pendingRef.current) {
        mutation.mutate(pendingRef.current);
        pendingRef.current = null;
      }
    }, delayMs);
  };

  useEffect(
    () => () => {
      if (timerRef.current) clearTimeout(timerRef.current);
    },
    [],
  );

  return { scheduleSave, isSaving: mutation.isPending };
}
