import React, { useState, useRef, useCallback, useEffect } from 'react';
import {
  ReactFlow,
  Controls,
  Background,
  useNodesState,
  useEdgesState,
  Connection,
  Edge,
  Node,
  Position,
  Handle,
  NodeProps,
  MarkerType
} from '@xyflow/react';
import '@xyflow/react/dist/style.css';
import { useFlowStore } from '../store/store';
import { CustomEdge } from './CustomEdge';
import { Trash2 } from 'lucide-react';

interface CustomNodeData {
  label: string;
  shape?: string;
  direction?: string;
  style?: {
    fill?: string;
    stroke?: string;
    color?: string;
  };
  onRename?: (val: string) => void;
  onDelete?: () => void;
  onShapeChange?: (shape: string) => void;
}

// Custom Node Component to render all Mermaid shapes
const CustomNode: React.FC<NodeProps> = ({ data, isConnectable }) => {
  const nodeData = data as unknown as CustomNodeData;
  const [isEditing, setIsEditing] = useState(false);
  const [labelValue, setLabelValue] = useState(nodeData.label || '');
  const inputRef = useRef<HTMLInputElement>(null);

  // Sync state label with props label
  useEffect(() => {
    setLabelValue(nodeData.label || '');
  }, [nodeData.label]);

  const handleDoubleClick = (e: React.MouseEvent) => {
    e.stopPropagation();
    setIsEditing(true);
  };

  const handleBlur = () => {
    setIsEditing(false);
    if (labelValue.trim() && labelValue !== nodeData.label) {
      if (nodeData.onRename) nodeData.onRename(labelValue);
    } else {
      setLabelValue(nodeData.label || '');
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter') {
      handleBlur();
    }
  };

  // Focus input when editing starts
  useEffect(() => {
    if (isEditing && inputRef.current) {
      inputRef.current.focus();
      inputRef.current.select();
    }
  }, [isEditing]);

  const shape = nodeData.shape || 'rectangle';
  const direction = nodeData.direction || 'TD';

  // Determine handle positions based on flowchart direction
  let sourcePos = Position.Bottom;
  let targetPos = Position.Top;
  if (direction === 'LR') {
    sourcePos = Position.Right;
    targetPos = Position.Left;
  } else if (direction === 'RL') {
    sourcePos = Position.Left;
    targetPos = Position.Right;
  } else if (direction === 'BT') {
    sourcePos = Position.Top;
    targetPos = Position.Bottom;
  }

  // Inline custom visual styling overrides from Mermaid code
  const customStyle: React.CSSProperties = {
    background: nodeData.style?.fill || undefined,
    borderColor: nodeData.style?.stroke || undefined,
    color: nodeData.style?.color || undefined
  };

  return (
    <div className="custom-flow-node">
      {/* Target Handle */}
      <Handle
        type="target"
        position={targetPos}
        id="target"
        className="custom-handle"
        isConnectable={isConnectable}
      />
      
      {/* The Shape Wrapper */}
      <div 
        className={`node-shape-container shape-${shape}`}
        style={customStyle}
      >
        <div className="node-label-wrapper">
          {isEditing ? (
            <input
              ref={inputRef}
              type="text"
              value={labelValue}
              onChange={(e) => setLabelValue(e.target.value)}
              onBlur={handleBlur}
              onKeyDown={handleKeyDown}
              style={{
                background: 'transparent',
                border: 'none',
                color: 'inherit',
                width: '100%',
                textAlign: 'center',
                outline: 'none',
                fontFamily: 'inherit',
                fontSize: 'inherit',
                fontWeight: 'inherit'
              }}
            />
          ) : (
            <div onDoubleClick={handleDoubleClick} style={{ cursor: 'text', minHeight: '18px' }}>
              {nodeData.label}
            </div>
          )}
        </div>
        
        {nodeData.onDelete && (
          <button
            onClick={(e) => {
              e.stopPropagation();
              if (nodeData.onDelete) nodeData.onDelete();
            }}
            style={{
              position: 'absolute',
              top: '-10px',
              right: '-10px',
              background: 'rgba(239, 68, 68, 0.95)',
              border: 'none',
              borderRadius: '50%',
              width: '18px',
              height: '18px',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              cursor: 'pointer',
              color: '#fff',
              fontSize: '9px',
              opacity: 0,
              transition: 'opacity 0.15s',
              pointerEvents: 'auto',
              boxShadow: '0 2px 6px rgba(0,0,0,0.3)'
            }}
            className="node-delete-btn"
          >
            <Trash2 size={9} />
          </button>
        )}
      </div>

      {/* Source Handle */}
      <Handle
        type="source"
        position={sourcePos}
        id="source"
        className="custom-handle"
        isConnectable={isConnectable}
      />
    </div>
  );
};

interface SubgraphNodeData {
  label: string;
  onRename?: (val: string) => void;
  onDelete?: () => void;
}

// Custom Subgraph Node Component
const SubgraphNode: React.FC<NodeProps> = ({ data }) => {
  const nodeData = data as unknown as SubgraphNodeData;
  const [isEditing, setIsEditing] = useState(false);
  const [labelValue, setLabelValue] = useState(nodeData.label || '');
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    setLabelValue(nodeData.label || '');
  }, [nodeData.label]);

  const handleDoubleClick = (e: React.MouseEvent) => {
    e.stopPropagation();
    setIsEditing(true);
  };

  const handleBlur = () => {
    setIsEditing(false);
    if (labelValue.trim() && labelValue !== nodeData.label) {
      if (nodeData.onRename) nodeData.onRename(labelValue);
    } else {
      setLabelValue(nodeData.label || '');
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter') {
      handleBlur();
    }
  };

  useEffect(() => {
    if (isEditing && inputRef.current) {
      inputRef.current.focus();
    }
  }, [isEditing]);

  return (
    <div className="subgraph-flow-node" style={{ width: '100%', height: '100%', position: 'relative' }}>
      <div className="subgraph-header">
        {isEditing ? (
          <input
            ref={inputRef}
            type="text"
            value={labelValue}
            onChange={(e) => setLabelValue(e.target.value)}
            onBlur={handleBlur}
            onKeyDown={handleKeyDown}
            style={{
              background: 'rgba(0,0,0,0.2)',
              border: '1px solid var(--accent-primary)',
              color: '#fff',
              fontSize: '11px',
              padding: '1px 4px',
              borderRadius: '3px',
              outline: 'none',
              fontFamily: 'inherit',
              fontWeight: 'bold',
              textTransform: 'uppercase'
            }}
          />
        ) : (
          <span onDoubleClick={handleDoubleClick} style={{ cursor: 'text' }}>
            {nodeData.label}
          </span>
        )}
      </div>

      {/* Hover subgraph delete button */}
      {nodeData.onDelete && (
        <button
          onClick={(e) => {
            e.stopPropagation();
            if (nodeData.onDelete) nodeData.onDelete();
          }}
          style={{
            position: 'absolute',
            top: '4px',
            right: '4px',
            background: 'rgba(239, 68, 68, 0.95)',
            border: 'none',
            borderRadius: '50%',
            width: '16px',
            height: '16px',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            cursor: 'pointer',
            color: '#fff',
            fontSize: '8px',
            opacity: 0,
            transition: 'opacity 0.15s',
            pointerEvents: 'auto',
            zIndex: 10
          }}
          className="node-delete-btn"
        >
          <Trash2 size={8} />
        </button>
      )}
    </div>
  );
};

const nodeTypes = {
  customNode: CustomNode,
  subgraphNode: SubgraphNode
};

const edgeTypes = {
  customEdge: CustomEdge
};

interface VisualCanvasProps {
  theme: 'light' | 'dark';
  onInit?: (instance: any) => void;
}

export const VisualCanvas: React.FC<VisualCanvasProps> = ({
  theme,
  onInit
}) => {
  const reactFlowWrapper = useRef<HTMLDivElement>(null);
  const [rfInstance, setRfInstance] = useState<any>(null);

  const [rfNodes, setRfNodes, onNodesChange] = useNodesState<Node>([]);
  const [rfEdges, setRfEdges, onEdgesChange] = useEdgesState<Edge>([]);

  // Bind to Zustand store states & actions
  const nodes = useFlowStore(state => state.nodes);
  const edges = useFlowStore(state => state.edges);
  const subgraphs = useFlowStore(state => state.subgraphs);
  const layout = useFlowStore(state => state.layout);
  const direction = useFlowStore(state => state.direction);
  const selectedNodeId = useFlowStore(state => state.selectedNodeId);
  const selectedEdgeId = useFlowStore(state => state.selectedEdgeId);
  
  const moveNode = useFlowStore(state => state.moveNode);
  const updateNode = useFlowStore(state => state.updateNode);
  const updateSubgraph = useFlowStore(state => state.updateSubgraph);
  const addEdge = useFlowStore(state => state.addEdge);
  const deleteNode = useFlowStore(state => state.deleteNode);
  const deleteEdge = useFlowStore(state => state.deleteEdge);
  const deleteSubgraph = useFlowStore(state => state.deleteSubgraph);
  const addNode = useFlowStore(state => state.addNode);
  const setSelectedElements = useFlowStore(state => state.setSelectedElements);

  // Wrap Init handler to support local ref & parent ref
  const handleInit = useCallback((instance: any) => {
    setRfInstance(instance);
    if (onInit) onInit(instance);
  }, [onInit]);

  // Sync React Flow nodes when data/layout changes
  useEffect(() => {
    const formattedNodes: Node[] = [];

    // 1. Add subgraphs (render behind child nodes)
    subgraphs.forEach((sub) => {
      const coord = layout[sub.id] || { x: 0, y: 0, w: 300, h: 300 };
      formattedNodes.push({
        id: sub.id,
        type: 'subgraphNode',
        position: { x: coord.x, y: coord.y },
        selected: sub.id === selectedNodeId,
        style: { width: coord.w || 300, height: coord.h || 300 },
        data: {
          label: sub.title,
          onRename: (newVal: string) => updateSubgraph(sub.id, newVal),
          onDelete: () => deleteSubgraph(sub.id)
        }
      });
    });

    // 2. Add normal nodes
    nodes.forEach((node) => {
      const coord = layout[node.id] || { x: 0, y: 0 };
      formattedNodes.push({
        id: node.id,
        type: 'customNode',
        position: { x: coord.x, y: coord.y },
        selected: node.id === selectedNodeId,
        style: coord.w && coord.h ? { width: coord.w, height: coord.h } : undefined,
        data: {
          label: node.label,
          shape: node.shape,
          direction: direction,
          style: node.style,
          onRename: (newVal: string) => updateNode(node.id, { label: newVal }),
          onShapeChange: (newShape: string) => updateNode(node.id, { shape: newShape }),
          onDelete: () => deleteNode(node.id)
        },
        parentId: node.parentId
      });
    });

    setRfNodes(formattedNodes);
  }, [nodes, subgraphs, layout, direction, selectedNodeId, updateNode, updateSubgraph, deleteNode, deleteSubgraph, setRfNodes]);

  // Sync React Flow edges and render arrows correctly using customEdge
  useEffect(() => {
    const formattedEdges: Edge[] = edges.map((edge) => {
      const isDotted = edge.style === 'dotted';
      const isThick = edge.style === 'thick';
      const isArrow = edge.arrow !== false;

      // Select hex values depending on theme & edge type for SVG arrows rendering compatibility
      const arrowColor = isDotted
        ? '#8b5cf6'
        : isThick
        ? (theme === 'light' ? '#2563eb' : '#3b82f6')
        : (theme === 'light' ? '#94a3b8' : '#4b5563');

      return {
        id: edge.id,
        source: edge.source,
        target: edge.target,
        label: edge.label,
        selected: edge.id === selectedEdgeId,
        type: 'customEdge', // Render CustomEdge component with Interaction Hit Area
        data: {
          lineType: (edge as any).lineType || 'step'
        },
        animated: isDotted,
        markerEnd: isArrow ? {
          type: MarkerType.ArrowClosed,
          width: 15,
          height: 15,
          color: arrowColor
        } : undefined,
        markerStart: edge.markerStart === 'arrow' ? {
          type: MarkerType.ArrowClosed,
          width: 15,
          height: 15,
          color: arrowColor
        } : undefined,
        style: {
          stroke: arrowColor,
          strokeWidth: isThick ? 2.5 : 1.5
        }
      };
    });

    setRfEdges(formattedEdges);
  }, [edges, theme, selectedEdgeId, setRfEdges]);

  // Keyboard shortcut Ctrl+A/Cmd+A to select all nodes inside canvas
  const handleKeyDown = useCallback(
    (event: React.KeyboardEvent) => {
      const isCmdOrCtrl = event.metaKey || event.ctrlKey;
      if (isCmdOrCtrl && event.key === 'a') {
        event.preventDefault();
        setRfNodes((nodes) =>
          nodes.map((node) => ({
            ...node,
            selected: true
          }))
        );
      }
    },
    [setRfNodes]
  );

  // Handle Selection change (bind to Zustand store)
  const handleSelectionChange = useCallback(
    ({ nodes: selectedNodes, edges: selectedEdges }: { nodes: Node[]; edges: Edge[] }) => {
      const activeNode = selectedNodes.find(n => n.type === 'customNode' || n.type === 'subgraphNode');
      const activeEdge = selectedEdges[0];
      if (activeNode || activeEdge) {
        setSelectedElements(activeNode?.id || null, activeEdge?.id || null);
      }
    },
    [setSelectedElements]
  );

  // Handle Drag stop on canvas nodes to save layouts and evaluate container collisions
  const handleNodeDragStop = useCallback(
    (_event: any, node: Node) => {
      moveNode(node.id, node.position.x, node.position.y);
    },
    [moveNode]
  );

  // Handle Connect between handles
  const handleConnect = useCallback(
    (params: Connection) => {
      if (params.source && params.target) {
        addEdge(params.source, params.target);
      }
    },
    [addEdge]
  );

  // Handle Drag Over (HTML5 Drag and Drop)
  const onDragOver = useCallback((event: React.DragEvent) => {
    event.preventDefault();
    event.dataTransfer.dropEffect = 'move';
  }, []);

  // Handle Drop (HTML5 Drag and Drop)
  const onDrop = useCallback(
    (event: React.DragEvent) => {
      event.preventDefault();

      if (!reactFlowWrapper.current || !rfInstance) return;

      const type = event.dataTransfer.getData('application/reactflow-shape');
      if (typeof type === 'undefined' || !type) return;

      const position = rfInstance.screenToFlowPosition({
        x: event.clientX,
        y: event.clientY
      });

      addNode(type, position.x, position.y);
    },
    [rfInstance, addNode]
  );

  // Quick deletion via delete/backspace key
  // PRESERVES children of deleted subgraph unless the child itself is also selected
  const onNodesDelete = useCallback(
    (deleted: Node[]) => {
      const deletedSubIds = deleted.filter(n => n.type === 'subgraphNode').map(n => n.id);

      deleted.forEach((node) => {
        if (node.type === 'customNode') {
          const isParentBeingDeleted = node.parentId && deletedSubIds.includes(node.parentId);
          if (node.selected || !isParentBeingDeleted) {
            deleteNode(node.id);
          }
        } else if (node.type === 'subgraphNode') {
          deleteSubgraph(node.id);
        }
      });
    },
    [deleteNode, deleteSubgraph]
  );

  const onEdgesDelete = useCallback(
    (deleted: Edge[]) => {
      deleted.forEach((edge) => {
        deleteEdge(edge.id);
      });
    },
    [deleteEdge]
  );

  const handlePaneClick = useCallback(() => {
    setSelectedElements(null, null);
  }, [setSelectedElements]);

  return (
    <div
      ref={reactFlowWrapper}
      className="canvas-panel"
      style={{ width: '100%', height: '100%', outline: 'none' }}
      onKeyDown={handleKeyDown}
      tabIndex={0}
    >
      <ReactFlow
        nodes={rfNodes}
        edges={rfEdges}
        onNodesChange={onNodesChange}
        onEdgesChange={onEdgesChange}
        onConnect={handleConnect}
        onNodeDragStop={handleNodeDragStop}
        nodeTypes={nodeTypes}
        edgeTypes={edgeTypes}
        onInit={handleInit}
        onDrop={onDrop}
        onDragOver={onDragOver}
        onNodesDelete={onNodesDelete}
        onEdgesDelete={onEdgesDelete}
        onSelectionChange={handleSelectionChange}
        onPaneClick={handlePaneClick}
        fitView
        minZoom={0.05}
        deleteKeyCode={['Backspace', 'Delete']}
        fitViewOptions={{ padding: 0.35 }}
        snapToGrid
        snapGrid={[8, 8]}
      >
        <Background color={theme === 'light' ? '#cbd5e1' : '#1e293b'} gap={16} size={1} />
        <Controls />
      </ReactFlow>
      
      {/* Quick guide text */}
      <div
        style={{
          position: 'absolute',
          bottom: '12px',
          right: '12px',
          background: 'rgba(10,11,16,0.5)',
          backdropFilter: 'var(--glass-blur)',
          border: '1px solid var(--border-color)',
          borderRadius: '6px',
          padding: '4px 8px',
          fontSize: '10px',
          color: 'var(--text-secondary)',
          pointerEvents: 'none',
          zIndex: 4
        }}
      >
        💡 Ctrl+A to select all • Double-click items to rename • Backspace to delete
      </div>
    </div>
  );
};
