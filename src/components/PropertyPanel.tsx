import React from 'react';
import { X, Check } from 'lucide-react';
import { useFlowStore } from '../store/store';

const PRESET_COLORS = [
  { name: 'Violet', value: '#a78bfa' },
  { name: 'Blue', value: '#60a5fa' },
  { name: 'Green', value: '#34d399' },
  { name: 'Yellow', value: '#fbbf24' },
  { name: 'Red', value: '#f87171' },
  { name: 'Slate', value: '#475569' },
  { name: 'None', value: '' }
];

const TEXT_COLORS = [
  { name: 'White', value: '#ffffff' },
  { name: 'Black', value: '#0f172a' },
  { name: 'Gray', value: '#94a3b8' },
  { name: 'None', value: '' }
];

const SHAPES = [
  { value: 'rectangle', label: 'Rectangle' },
  { value: 'round', label: 'Round Rect' },
  { value: 'stadium', label: 'Stadium (Pill)' },
  { value: 'circle', label: 'Circle' },
  { value: 'diamond', label: 'Decision (Diamond)' },
  { value: 'cylinder', label: 'Database (Cylinder)' },
  { value: 'hexagon', label: 'Hexagon' },
  { value: 'parallelogram', label: 'Parallelogram' },
  { value: 'subroutine', label: 'Subroutine' }
];

export const PropertyPanel: React.FC = () => {
  // Bind directly to Zustand diagram store
  const selectedNodeId = useFlowStore(state => state.selectedNodeId);
  const selectedEdgeId = useFlowStore(state => state.selectedEdgeId);
  const nodes = useFlowStore(state => state.nodes);
  const edges = useFlowStore(state => state.edges);
  const updateNode = useFlowStore(state => state.updateNode);
  const updateEdge = useFlowStore(state => state.updateEdge);
  const setSelectedElements = useFlowStore(state => state.setSelectedElements);

  const selectedNode = nodes.find(n => n.id === selectedNodeId) || null;
  const selectedEdge = edges.find(e => e.id === selectedEdgeId) || null;

  if (!selectedNode && !selectedEdge) return null;

  const handleLabelChange = (val: string) => {
    if (selectedNode) {
      updateNode(selectedNode.id, { label: val });
    } else if (selectedEdge) {
      updateEdge(selectedEdge.id, { label: val });
    }
  };

  const handleShapeChange = (shape: string) => {
    if (selectedNode) {
      updateNode(selectedNode.id, { shape });
    }
  };

  const handleColorChange = (key: 'fill' | 'stroke' | 'color', value: string) => {
    if (!selectedNode) return;
    const currentStyle = selectedNode.style || {};
    updateNode(selectedNode.id, {
      style: {
        ...currentStyle,
        [key]: value || undefined
      }
    });
  };

  const handleEdgeStyleChange = (type: string) => {
    if (!selectedEdge) return;
    
    const updates: any = {
      style: 'default',
      arrow: true,
      markerStart: 'none',
      markerEnd: 'none'
    };

    switch (type) {
      case 'dotted-arrow':
        updates.style = 'dotted';
        updates.markerEnd = 'arrow';
        break;
      case 'dotted-line':
        updates.style = 'dotted';
        updates.arrow = false;
        break;
      case 'thick-arrow':
        updates.style = 'thick';
        updates.markerEnd = 'arrow';
        break;
      case 'thick-line':
        updates.style = 'thick';
        updates.arrow = false;
        break;
      case 'solid-arrow':
        updates.style = 'default';
        updates.markerEnd = 'arrow';
        break;
      case 'solid-line':
        updates.style = 'default';
        updates.arrow = false;
        break;
      case 'double-arrow':
        updates.style = 'default';
        updates.markerStart = 'arrow';
        updates.markerEnd = 'arrow';
        break;
      case 'circle-marker':
        updates.style = 'default';
        updates.markerEnd = 'circle';
        break;
      case 'cross-marker':
        updates.style = 'default';
        updates.markerEnd = 'cross';
        break;
      default:
        break;
    }
    updateEdge(selectedEdge.id, updates);
  };

  const getEdgeStyleValue = (): string => {
    if (!selectedEdge) return '';
    const style = selectedEdge.style || 'default';
    const isArrow = selectedEdge.arrow !== false;
    const mStart = selectedEdge.markerStart || 'none';
    const mEnd = selectedEdge.markerEnd || 'none';

    if (mStart === 'arrow' && mEnd === 'arrow') return 'double-arrow';
    if (mEnd === 'circle') return 'circle-marker';
    if (mEnd === 'cross') return 'cross-marker';

    if (style === 'dotted') {
      return isArrow ? 'dotted-arrow' : 'dotted-line';
    } else if (style === 'thick') {
      return isArrow ? 'thick-arrow' : 'thick-line';
    } else {
      return isArrow ? 'solid-arrow' : 'solid-line';
    }
  };

  const handleClose = () => {
    setSelectedElements(null, null);
  };

  return (
    <div className="properties-panel glass-panel">
      <div className="prop-title">
        <span>⚙️ Properties</span>
        <button onClick={handleClose} className="modal-close-btn">
          <X size={14} />
        </button>
      </div>

      {selectedNode && (
        <>
          {/* Label Input */}
          <div className="prop-group">
            <label className="prop-label">Label</label>
            <input
              type="text"
              value={selectedNode.label}
              onChange={(e) => handleLabelChange(e.target.value)}
              className="prop-input"
            />
          </div>

          {/* Shape Selector */}
          <div className="prop-group">
            <label className="prop-label">Shape</label>
            <select
              value={selectedNode.shape}
              onChange={(e) => handleShapeChange(e.target.value)}
              className="prop-select"
            >
              {SHAPES.map((sh) => (
                <option key={sh.value} value={sh.value}>
                  {sh.label}
                </option>
              ))}
            </select>
          </div>

          {/* Fill Color swatch */}
          <div className="prop-group">
            <label className="prop-label">Background Color</label>
            <div className="color-swatches">
              {PRESET_COLORS.map((c) => {
                const isActive = (selectedNode.style?.fill || '') === c.value;
                return (
                  <div
                    key={c.name}
                    onClick={() => handleColorChange('fill', c.value)}
                    className={`color-swatch ${isActive ? 'active' : ''}`}
                    style={{
                      background: c.value || 'transparent',
                      border: c.value ? '1px solid rgba(255,255,255,0.1)' : '2px dashed rgba(128,128,128,0.4)',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center'
                    }}
                    title={c.name}
                  >
                    {isActive && <Check size={10} style={{ color: c.value === '#ffffff' ? '#000' : '#fff' }} />}
                  </div>
                );
              })}
            </div>
          </div>

          {/* Border / Stroke color swatch */}
          <div className="prop-group">
            <label className="prop-label">Border Color</label>
            <div className="color-swatches">
              {PRESET_COLORS.map((c) => {
                const isActive = (selectedNode.style?.stroke || '') === c.value;
                return (
                  <div
                    key={c.name}
                    onClick={() => handleColorChange('stroke', c.value)}
                    className={`color-swatch ${isActive ? 'active' : ''}`}
                    style={{
                      background: c.value || 'transparent',
                      border: c.value ? `2.5px solid ${c.value}` : '2px dashed rgba(128,128,128,0.4)',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center'
                    }}
                    title={c.name}
                  >
                    {isActive && <Check size={10} style={{ color: c.value === '#ffffff' ? '#000' : '#fff' }} />}
                  </div>
                );
              })}
            </div>
          </div>

          {/* Text Color swatch */}
          <div className="prop-group">
            <label className="prop-label">Text Color</label>
            <div className="color-swatches">
              {TEXT_COLORS.map((c) => {
                const isActive = (selectedNode.style?.color || '') === c.value;
                return (
                  <div
                    key={c.name}
                    onClick={() => handleColorChange('color', c.value)}
                    className={`color-swatch ${isActive ? 'active' : ''}`}
                    style={{
                      background: c.value || 'transparent',
                      border: c.value ? '1px solid rgba(255,255,255,0.1)' : '2px dashed rgba(128,128,128,0.4)',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center'
                    }}
                    title={c.name}
                  >
                    {isActive && <Check size={10} style={{ color: c.value === '#ffffff' ? '#000' : '#fff' }} />}
                  </div>
                );
              })}
            </div>
          </div>
        </>
      )}

      {selectedEdge && (
        <>
          {/* Edge Label Input */}
          <div className="prop-group">
            <label className="prop-label">Link Text</label>
            <input
              type="text"
              value={selectedEdge.label || ''}
              onChange={(e) => handleLabelChange(e.target.value)}
              placeholder="e.g. yes, error, 200 OK..."
              className="prop-input"
            />
          </div>

          {/* Edge Style Selector */}
          <div className="prop-group">
            <label className="prop-label">Link Style</label>
            <select
              value={getEdgeStyleValue()}
              onChange={(e) => handleEdgeStyleChange(e.target.value)}
              className="prop-select"
            >
              <option value="solid-arrow">Solid Arrow (---&gt;)</option>
              <option value="solid-line">Solid Line (---)</option>
              <option value="double-arrow">Double Arrow (&lt;---&gt;)</option>
              <option value="circle-marker">Circle Marker (---o)</option>
              <option value="cross-marker">Cross Marker (---x)</option>
              <option value="dotted-arrow">Dotted Arrow (-.-&gt;)</option>
              <option value="dotted-line">Dotted Line (-.-)</option>
              <option value="thick-arrow">Thick Arrow (===&gt;)</option>
              <option value="thick-line">Thick Line (===)</option>
            </select>
          </div>

          {/* Edge Layout routing type Selector */}
          <div className="prop-group">
            <label className="prop-label">Link Layout</label>
            <select
              value={(selectedEdge as any).lineType || 'step'}
              onChange={(e) => updateEdge(selectedEdge.id, { lineType: e.target.value as any })}
              className="prop-select"
            >
              <option value="step">Orthogonal Step (Step)</option>
              <option value="bezier">Curved (Bezier)</option>
              <option value="straight">Straight Line</option>
            </select>
          </div>
        </>
      )}
    </div>
  );
};
