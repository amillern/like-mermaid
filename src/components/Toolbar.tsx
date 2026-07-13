import React from 'react';
import { 
  Download, 
  Copy, 
  ArrowRight, 
  RotateCcw, 
  RotateCw, 
  Sparkles,
  ArrowUp,
  ArrowDown,
  ArrowLeft,
  Square,
  Circle as CircleIcon,
  Database,
  Hexagon as HexagonIcon
} from 'lucide-react';
interface ToolbarProps {
  direction: string;
  onDirectionChange: (dir: string) => void;
  onAutoLayout: () => void;
  mermaidCode: string;
  onUndo: () => void;
  onRedo: () => void;
  canUndo: boolean;
  canRedo: boolean;
  onExportPng: () => void;
}

export const Toolbar: React.FC<ToolbarProps> = ({
  direction,
  onDirectionChange,
  onAutoLayout,
  mermaidCode,
  onUndo,
  onRedo,
  canUndo,
  canRedo,
  onExportPng
}) => {

  const handleCopyCode = () => {
    navigator.clipboard.writeText(mermaidCode);
    alert('Code copied to clipboard!');
  };

  const handleDownloadMmd = () => {
    const blob = new Blob([mermaidCode], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = 'diagram.mmd';
    link.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="toolbar-container glass-panel">
      {/* Direction Selection */}
      <div style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
        <button 
          onClick={() => onDirectionChange('TD')}
          className={`btn btn-sm btn-icon ${direction === 'TD' ? 'btn-primary' : ''}`}
          title="Top to Bottom (TD)"
        >
          <ArrowDown size={14} />
        </button>
        <button 
          onClick={() => onDirectionChange('LR')}
          className={`btn btn-sm btn-icon ${direction === 'LR' ? 'btn-primary' : ''}`}
          title="Left to Right (LR)"
        >
          <ArrowRight size={14} />
        </button>
        <button 
          onClick={() => onDirectionChange('BT')}
          className={`btn btn-sm btn-icon ${direction === 'BT' ? 'btn-primary' : ''}`}
          title="Bottom to Top (BT)"
        >
          <ArrowUp size={14} />
        </button>
        <button 
          onClick={() => onDirectionChange('RL')}
          className={`btn btn-sm btn-icon ${direction === 'RL' ? 'btn-primary' : ''}`}
          title="Right to Left (RL)"
        >
          <ArrowLeft size={14} />
        </button>
      </div>

      <div className="divider" />

      {/* Auto Layout */}
      <button onClick={onAutoLayout} className="btn btn-sm" title="Re-calculate layout using Dagre">
        <Sparkles size={14} />
        <span>Auto-Layout</span>
      </button>

      <div className="divider" />

      {/* Undo / Redo */}
      <button onClick={onUndo} disabled={!canUndo} className="btn btn-sm btn-icon" style={{ opacity: canUndo ? 1 : 0.5 }} title="Undo (Cmd+Z)">
        <RotateCcw size={14} />
      </button>
      <button onClick={onRedo} disabled={!canRedo} className="btn btn-sm btn-icon" style={{ opacity: canRedo ? 1 : 0.5 }} title="Redo (Cmd+Shift+Z)">
        <RotateCw size={14} />
      </button>

      <div className="divider" />

      {/* Export Options */}
      <div style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
        <button onClick={handleCopyCode} className="btn btn-sm" title="Copy Mermaid Code">
          <Copy size={14} />
          <span>Copy</span>
        </button>
        <button onClick={handleDownloadMmd} className="btn btn-sm" title="Download .mmd File">
          <Download size={14} />
          <span>.mmd</span>
        </button>
        <button onClick={onExportPng} className="btn btn-sm btn-primary" title="Export as PNG Image">
          <span>Export PNG</span>
        </button>
      </div>
    </div>
  );
};

interface ShapesPaletteProps {
  onShapeClick: (shapeType: string) => void;
}

// Vertical sidebar containing shapes palette (supports both drag & click)
export const ShapesPalette: React.FC<ShapesPaletteProps> = ({ onShapeClick }) => {
  const onDragStart = (event: React.DragEvent, shapeType: string) => {
    event.dataTransfer.setData('application/reactflow-shape', shapeType);
    event.dataTransfer.effectAllowed = 'move';
  };

  const shapes = [
    { type: 'rectangle', icon: <Square size={14} />, label: 'Rect' },
    { type: 'round', icon: <div style={{ border: '1.5px solid currentColor', width: 14, height: 10, borderRadius: 2 }} />, label: 'Round' },
    { type: 'stadium', icon: <div style={{ border: '1.5px solid currentColor', width: 16, height: 8, borderRadius: 4 }} />, label: 'Stadium' },
    { type: 'circle', icon: <CircleIcon size={14} />, label: 'Circle' },
    { type: 'diamond', icon: <div style={{ border: '1.5px solid currentColor', width: 12, height: 12, transform: 'rotate(45deg)' }} />, label: 'Decision' },
    { type: 'cylinder', icon: <Database size={14} />, label: 'Database' },
    { type: 'hexagon', icon: <HexagonIcon size={14} />, label: 'Hex' },
    { type: 'parallelogram', icon: <div style={{ border: '1.5px solid currentColor', width: 14, height: 10, transform: 'skewX(-15deg)' }} />, label: 'Data' },
    { type: 'subroutine', icon: <div style={{ border: '1.5px solid currentColor', outline: '1px solid currentColor', outlineOffset: '-2.5px', width: 14, height: 10 }} />, label: 'Sub' }
  ];

  return (
    <div className="shapes-palette glass-panel">
      <div className="palette-title">Shapes</div>
      <div className="palette-subtitle">Drag / Click</div>
      {shapes.map((shape) => (
        <div
          key={shape.type}
          className="palette-item"
          onDragStart={(event) => onDragStart(event, shape.type)}
          onClick={() => onShapeClick(shape.type)}
          draggable
          title={`Drag or click ${shape.label} shape to add node`}
        >
          {shape.icon}
          <span className="palette-item-label">{shape.label}</span>
        </div>
      ))}
    </div>
  );
};
