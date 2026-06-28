import { Canvas } from '@react-three/fiber';
import { OrbitControls } from '@react-three/drei';
import type { ApiSpatialNode } from '@fmos/shared-types';

interface ModuleBoxProps {
  node: ApiSpatialNode;
}

function ModuleBox({ node }: ModuleBoxProps) {
  const geo = node.geometry as {
    offsetMm?: number;
    widthMm?: number;
    heightMm?: number;
    depthMm?: number;
  };
  const w = (geo.widthMm ?? 600) / 1000;
  const h = (geo.heightMm ?? 720) / 1000;
  const d = (geo.depthMm ?? 560) / 1000;
  const x = ((geo.offsetMm ?? 0) + (geo.widthMm ?? 600) / 2) / 1000;

  return (
    <mesh position={[x, h / 2, d / 2]}>
      <boxGeometry args={[w, h, d]} />
      <meshStandardMaterial color="#94a3b8" transparent opacity={0.85} />
    </mesh>
  );
}

interface Viewport3DProps {
  nodes: ApiSpatialNode[];
  selectedNodeId: string | null;
}

export function Viewport3D({ nodes, selectedNodeId }: Viewport3DProps) {
  const modules = nodes.filter((n) => n.nodeType === 'module');

  return (
    <div className="h-full min-h-[240px] rounded-lg border border-slate-200 bg-slate-900">
      <Canvas camera={{ position: [4, 3, 5], fov: 50 }}>
        <ambientLight intensity={0.6} />
        <directionalLight position={[5, 8, 5]} intensity={0.8} />
        <gridHelper args={[20, 20, '#334155', '#1e293b']} />
        {modules.map((mod) => (
          <ModuleBox key={mod.id} node={mod} />
        ))}
        {selectedNodeId && modules.some((m) => m.id === selectedNodeId) && (
          <mesh position={[0, 0, 0]} visible={false} />
        )}
        <OrbitControls makeDefault />
      </Canvas>
    </div>
  );
}
