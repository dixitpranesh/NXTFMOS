import { useMemo, useState } from 'react';
import { useParams } from 'react-router-dom';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import type { SpatialNodeTree } from '@fmos/shared-types';
import type { SpatialNodeType } from '@fmos/shared-constants';
import { useAuthStore } from '@/features/auth/stores/auth-store';
import { getProject } from '@/features/projects/services/project-api';
import {
  createSpatialNode,
  deleteSpatialNode,
  flattenTree,
  getSpatialTree,
} from '../services/spatial-api';
import { buildAttachmentRef } from '../lib/snapping';
import { useCanvasStore } from '../stores/canvas-store';
import { useSpatialSync } from '../hooks/useSpatialSync';
import { ToolbarPanel } from '../components/Toolbar/ToolbarPanel';
import { Canvas2D } from '../components/Canvas2D/Canvas2D';
import { Viewport3D } from '../components/Viewport3D/Viewport3D';
import { HierarchyTree } from '../components/HierarchyTree/HierarchyTree';
import { NodePropertiesPanel } from '../components/NodePropertiesPanel/NodePropertiesPanel';
import { PanelInspector } from '../components/PanelInspector/PanelInspector';
import { BOMPreviewPanel } from '../components/BOMPreviewPanel/BOMPreviewPanel';
import { RuleWarningsPanel } from '../components/RuleWarningsPanel/RuleWarningsPanel';
import { QuotePanel } from '../components/QuotePanel/QuotePanel';

function defaultGeometry(type: SpatialNodeType, _parent?: SpatialNodeTree) {
  switch (type) {
    case 'building':
      return { label: 'Building', origin: { x: 0, y: 0 } };
    case 'floor':
      return { label: 'Floor', elevationMm: 0 };
    case 'room':
      return {
        label: 'Room',
        polygon: [
          { x: 0, y: 0 },
          { x: 4000, y: 0 },
          { x: 4000, y: 3000 },
          { x: 0, y: 3000 },
        ],
      };
    case 'wall':
      return { start: { x: 0, y: 0 }, end: { x: 3000, y: 0 }, thicknessMm: 100 };
    case 'module':
      return { offsetMm: 500, widthMm: 600, heightMm: 720, depthMm: 560 };
    default:
      return {};
  }
}

export function WorkspacePage() {
  const { projectId = '' } = useParams();
  const token = useAuthStore((s) => s.accessToken);
  const queryClient = useQueryClient();
  const { selectedNodeId, setSelectedNodeId } = useCanvasStore();
  const [selectedRoomId, setSelectedRoomId] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<'2d' | '3d'>('2d');
  const [sidePanel, setSidePanel] = useState<'properties' | 'panels' | 'bom' | 'rules' | 'quote'>('properties');

  const { data: projectData } = useQuery({
    queryKey: ['project', projectId],
    queryFn: () => getProject(token!, projectId),
    enabled: !!token && !!projectId,
  });

  const { data: treeData, isLoading, error } = useQuery({
    queryKey: ['spatial-tree', projectId],
    queryFn: () => getSpatialTree(token!, projectId),
    enabled: !!token && !!projectId,
  });

  const flatNodes = useMemo(
    () => (treeData ? flattenTree(treeData.nodes) : []),
    [treeData],
  );

  const selectedNode = flatNodes.find((n) => n.id === selectedNodeId) ?? null;
  const editLocked = projectData?.editLocked ?? false;

  useSpatialSync(flatNodes);

  const invalidate = () => queryClient.invalidateQueries({ queryKey: ['spatial-tree', projectId] });

  const createMutation = useMutation({
    mutationFn: (payload: Parameters<typeof createSpatialNode>[2]) =>
      createSpatialNode(token!, projectId, payload),
    onSuccess: invalidate,
  });

  const deleteMutation = useMutation({
    mutationFn: (nodeId: string) => deleteSpatialNode(token!, nodeId),
    onSuccess: () => {
      setSelectedNodeId(null);
      invalidate();
    },
  });

  const handleSelectNode = (node: SpatialNodeTree) => {
    setSelectedNodeId(node.id);
    if (node.nodeType === 'room') setSelectedRoomId(node.id);
  };

  const handleAddChild = (parent: SpatialNodeTree, childType: SpatialNodeType) => {
    const geometry = defaultGeometry(childType, parent);
    const payload: Parameters<typeof createSpatialNode>[2] = {
      parentId: parent.id,
      nodeType: childType,
      geometry,
    };
    if (childType === 'module' && parent.nodeType === 'wall') {
      payload.attachmentRefV3 = buildAttachmentRef(parent.id, 500);
    }
    createMutation.mutate(payload);
  };

  const handleCreateWall = (geometry: {
    start: { x: number; y: number };
    end: { x: number; y: number };
    thicknessMm: number;
  }) => {
    if (!selectedRoomId) return;
    createMutation.mutate({
      parentId: selectedRoomId,
      nodeType: 'wall',
      geometry,
    });
  };

  const handleCreateModule = (
    wallId: string,
    geometry: { offsetMm: number; widthMm: number; heightMm: number; depthMm: number },
    attachmentRefV3: string,
  ) => {
    createMutation.mutate({
      parentId: wallId,
      nodeType: 'module',
      geometry,
      attachmentRefV3,
      metadata: { furnitureType: 'base_cabinet' },
    });
  };

  const handleAddBuilding = () => {
    createMutation.mutate({
      parentId: null,
      nodeType: 'building',
      geometry: defaultGeometry('building'),
    });
  };

  if (isLoading) {
    return (
      <div className="flex flex-1 items-center justify-center">
        <div className="h-8 w-8 animate-spin rounded-full border-4 border-brand-500 border-t-transparent" />
      </div>
    );
  }

  if (error) {
    return (
      <div className="flex flex-1 items-center justify-center text-red-600">
        Failed to load workspace.
      </div>
    );
  }

  return (
    <div className="flex flex-1 flex-col overflow-hidden">
      <ToolbarPanel editLocked={editLocked} />
      <div className="flex flex-1 overflow-hidden">
        <aside className="w-64 flex-shrink-0 overflow-y-auto border-r border-slate-200 bg-white">
          <div className="flex items-center justify-between border-b border-slate-200 px-3 py-2">
            <h2 className="text-sm font-semibold text-slate-900">Hierarchy</h2>
            {!editLocked && treeData?.nodes.length === 0 && (
              <button
                type="button"
                onClick={handleAddBuilding}
                className="text-xs font-medium text-brand-600"
              >
                + Building
              </button>
            )}
          </div>
          <HierarchyTree
            nodes={treeData?.nodes ?? []}
            selectedNodeId={selectedNodeId}
            selectedRoomId={selectedRoomId}
            onSelect={handleSelectNode}
            onAddChild={handleAddChild}
            onDelete={(id) => deleteMutation.mutate(id)}
            editLocked={editLocked}
          />
        </aside>

        <main className="flex flex-1 flex-col gap-2 p-4">
          <div className="flex gap-2">
            <button
              type="button"
              onClick={() => setActiveTab('2d')}
              className={`rounded px-3 py-1 text-xs font-medium ${
                activeTab === '2d' ? 'bg-brand-600 text-white' : 'bg-white text-slate-700'
              }`}
            >
              2D Canvas
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('3d')}
              className={`rounded px-3 py-1 text-xs font-medium ${
                activeTab === '3d' ? 'bg-brand-600 text-white' : 'bg-white text-slate-700'
              }`}
            >
              3D View
            </button>
          </div>
          <div className="flex flex-1 flex-col overflow-hidden">
            {activeTab === '2d' ? (
              <Canvas2D
                nodes={flatNodes}
                selectedRoomId={selectedRoomId}
                onCreateWall={handleCreateWall}
                onCreateModule={handleCreateModule}
              />
            ) : (
              <Viewport3D nodes={flatNodes} selectedNodeId={selectedNodeId} />
            )}
          </div>
        </main>

        <aside className="flex w-72 flex-shrink-0 flex-col border-l border-slate-200 bg-white">
          <div className="flex border-b border-slate-200 text-xs">
            {(['properties', 'panels', 'bom', 'rules', 'quote'] as const).map((tab) => (
              <button
                key={tab}
                type="button"
                onClick={() => setSidePanel(tab)}
                className={`flex-1 px-2 py-2 capitalize ${
                  sidePanel === tab ? 'border-b-2 border-brand-600 text-brand-700' : 'text-slate-600'
                }`}
              >
                {tab}
              </button>
            ))}
          </div>
          <div className="flex-1 overflow-y-auto">
            {sidePanel === 'properties' && (
              <NodePropertiesPanel
                projectId={projectId}
                node={selectedNode}
                editLocked={editLocked}
              />
            )}
            {sidePanel === 'panels' && <PanelInspector module={selectedNode} />}
            {sidePanel === 'bom' && <BOMPreviewPanel projectId={projectId} />}
            {sidePanel === 'rules' && <RuleWarningsPanel projectId={projectId} />}
            {sidePanel === 'quote' && <QuotePanel projectId={projectId} editLocked={editLocked} />}
          </div>
        </aside>
      </div>
    </div>
  );
}
