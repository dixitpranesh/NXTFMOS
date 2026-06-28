import { useCanvasStore } from '../../stores/canvas-store';

const TOOLS = [
  { id: 'select' as const, label: 'Select', shortcut: 'V' },
  { id: 'wall' as const, label: 'Wall', shortcut: 'W' },
  { id: 'module' as const, label: 'Module', shortcut: 'M' },
];

interface ToolbarPanelProps {
  editLocked: boolean;
}

export function ToolbarPanel({ editLocked }: ToolbarPanelProps) {
  const { activeTool, setActiveTool, isSaving } = useCanvasStore();

  return (
    <div className="flex items-center gap-2 border-b border-slate-200 bg-white px-4 py-2">
      {TOOLS.map((tool) => (
        <button
          key={tool.id}
          type="button"
          disabled={editLocked && tool.id !== 'select'}
          onClick={() => setActiveTool(tool.id)}
          className={`rounded-lg px-3 py-1.5 text-sm font-medium ${
            activeTool === tool.id
              ? 'bg-brand-600 text-white'
              : 'bg-slate-100 text-slate-700 hover:bg-slate-200 disabled:opacity-50'
          }`}
          aria-pressed={activeTool === tool.id}
          aria-label={`${tool.label} tool`}
        >
          {tool.label}
          <span className="ml-1 text-xs opacity-70">{tool.shortcut}</span>
        </button>
      ))}
      <div className="ml-auto text-xs text-slate-500">
        {isSaving ? 'Saving changes…' : 'Grid snap 10mm · Wall endpoint snap 5mm'}
      </div>
    </div>
  );
}
