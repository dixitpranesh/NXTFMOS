import type { SpatialNodeTree } from '@fmos/shared-types';
import type { SpatialNodeType } from '@fmos/shared-constants';
import { SPATIAL_CHILD_RULES } from '@fmos/shared-constants';
import { NODE_TYPE_LABELS } from '../../stores/canvas-store';

interface HierarchyTreeProps {
  nodes: SpatialNodeTree[];
  selectedNodeId: string | null;
  selectedRoomId: string | null;
  onSelect: (node: SpatialNodeTree) => void;
  onAddChild: (parent: SpatialNodeTree, childType: SpatialNodeType) => void;
  onDelete: (nodeId: string) => void;
  editLocked: boolean;
}

function TreeNode({
  node,
  selectedNodeId,
  selectedRoomId,
  onSelect,
  onAddChild,
  onDelete,
  editLocked,
  depth,
}: {
  node: SpatialNodeTree;
  selectedNodeId: string | null;
  selectedRoomId: string | null;
  onSelect: (node: SpatialNodeTree) => void;
  onAddChild: (parent: SpatialNodeTree, childType: SpatialNodeType) => void;
  onDelete: (nodeId: string) => void;
  editLocked: boolean;
  depth: number;
}) {
  const isSelected = selectedNodeId === node.id;
  const childTypes = SPATIAL_CHILD_RULES[node.nodeType];

  return (
    <div>
      <div
        className={`flex items-center gap-2 rounded px-2 py-1 text-sm ${
          isSelected ? 'bg-brand-50 text-brand-800' : 'hover:bg-slate-50'
        }`}
        style={{ paddingLeft: `${depth * 12 + 8}px` }}
      >
        <button type="button" className="flex-1 text-left" onClick={() => onSelect(node)}>
          <span className="font-medium">{NODE_TYPE_LABELS[node.nodeType]}</span>
          <span className="ml-2 text-slate-500">{node.id.slice(0, 8)}</span>
        </button>
        {!editLocked && childTypes.length > 0 && (
          <select
            className="rounded border border-slate-200 px-1 py-0.5 text-xs"
            defaultValue=""
            onChange={(e) => {
              const type = e.target.value as SpatialNodeType;
              if (type) onAddChild(node, type);
              e.target.value = '';
            }}
            aria-label={`Add child to ${node.nodeType}`}
          >
            <option value="">+</option>
            {childTypes.map((t) => (
              <option key={t} value={t}>
                {NODE_TYPE_LABELS[t]}
              </option>
            ))}
          </select>
        )}
        {!editLocked && node.nodeType !== 'building' && (
          <button
            type="button"
            className="text-xs text-red-600"
            onClick={() => onDelete(node.id)}
            aria-label="Delete node"
          >
            ×
          </button>
        )}
      </div>
      {node.children.map((child) => (
        <TreeNode
          key={child.id}
          node={child}
          selectedNodeId={selectedNodeId}
          selectedRoomId={selectedRoomId}
          onSelect={onSelect}
          onAddChild={onAddChild}
          onDelete={onDelete}
          editLocked={editLocked}
          depth={depth + 1}
        />
      ))}
    </div>
  );
}

export function HierarchyTree(props: HierarchyTreeProps) {
  if (props.nodes.length === 0) {
    return (
      <p className="px-3 py-4 text-sm text-slate-500">
        No spatial hierarchy yet. Add a building to get started.
      </p>
    );
  }

  return (
    <div className="space-y-1 overflow-y-auto">
      {props.nodes.map((node) => (
        <TreeNode key={node.id} {...props} node={node} depth={0} />
      ))}
    </div>
  );
}
