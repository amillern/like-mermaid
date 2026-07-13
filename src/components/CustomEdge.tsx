import React from 'react';
import { BaseEdge, EdgeProps, getSmoothStepPath, getBezierPath, getStraightPath } from '@xyflow/react';

export const CustomEdge: React.FC<EdgeProps> = ({
  id,
  sourceX,
  sourceY,
  targetX,
  targetY,
  sourcePosition,
  targetPosition,
  style = {},
  markerEnd,
  markerStart,
  selected,
  animated,
  label,
  data
}) => {
  const lineType = (data as any)?.lineType || 'step';
  
  let edgePath = '';
  let labelX = 0;
  let labelY = 0;

  if (lineType === 'straight') {
    const [path, lx, ly] = getStraightPath({
      sourceX,
      sourceY,
      targetX,
      targetY
    });
    edgePath = path;
    labelX = lx;
    labelY = ly;
  } else if (lineType === 'bezier') {
    const [path, lx, ly] = getBezierPath({
      sourceX,
      sourceY,
      sourcePosition,
      targetPosition,
      targetX,
      targetY
    });
    edgePath = path;
    labelX = lx;
    labelY = ly;
  } else {
    const [path, lx, ly] = getSmoothStepPath({
      sourceX,
      sourceY,
      sourcePosition,
      targetPosition,
      targetX,
      targetY,
      borderRadius: 8
    });
    edgePath = path;
    labelX = lx;
    labelY = ly;
  }

  return (
    <>
      {/* Invisible wide hit area for hover interactions */}
      <BaseEdge
        id={`${id}-hitarea`}
        path={edgePath}
        style={{ 
          stroke: 'transparent', 
          strokeWidth: 24, 
          cursor: 'pointer',
          fill: 'none'
        }}
      />
      
      {/* Visible line */}
      <BaseEdge
        id={id}
        path={edgePath}
        style={{
          ...style,
          stroke: selected ? 'var(--accent-primary)' : style.stroke || 'rgba(128, 128, 128, 0.4)',
          strokeWidth: selected ? 2.5 : style.strokeWidth || 1.5,
          filter: selected ? 'drop-shadow(0 0 3px var(--accent-primary))' : undefined,
          transition: 'stroke 0.15s, stroke-width 0.15s',
          fill: 'none'
        }}
        markerEnd={markerEnd}
        markerStart={markerStart}
        className={animated ? 'react-flow__edge-path animated' : ''}
      />
      
      {/* Center Label */}
      {label && (
        <foreignObject
          width={100}
          height={24}
          x={labelX - 50}
          y={labelY - 12}
          className="react-flow__edge-foreignobject"
          requiredExtensions="http://www.w3.org/1999/xhtml"
        >
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              width: '100%',
              height: '100%',
              fontSize: '9px',
              fontWeight: 700,
              color: 'var(--text-primary)',
              background: 'var(--bg-secondary)',
              backdropFilter: 'var(--glass-blur)',
              borderRadius: '4px',
              padding: '2px 6px',
              border: '1px solid var(--border-color)',
              textAlign: 'center',
              pointerEvents: 'none',
              userSelect: 'none',
              boxShadow: '0 2px 8px rgba(0,0,0,0.1)',
              whiteSpace: 'nowrap',
              overflow: 'hidden',
              textOverflow: 'ellipsis'
            }}
          >
            {label}
          </div>
        </foreignObject>
      )}
    </>
  );
};
