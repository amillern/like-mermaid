import { create } from 'zustand';
import { GraphNode, GraphEdge, Subgraph, LayoutMetadata } from '../lib/parser';
import { serializeMermaidCode } from '../lib/serializer';
import { computeAutoLayout } from '../lib/layout';

export interface HistoryItem {
  code: string;
  layout: LayoutMetadata;
}

interface FlowState {
  nodes: GraphNode[];
  edges: GraphEdge[];
  subgraphs: Subgraph[];
  layout: LayoutMetadata;
  mermaidCode: string;
  direction: string;
  lastEditSource: 'canvas' | 'code';
  selectedNodeId: string | null;
  selectedEdgeId: string | null;
  undoStack: HistoryItem[];
  redoStack: HistoryItem[];

  // Actions
  setInitialState: (code: string, layout: LayoutMetadata, data: { nodes: GraphNode[]; edges: GraphEdge[]; subgraphs: Subgraph[]; direction: string }) => void;
  setMermaidCode: (code: string, parsedData?: { nodes: GraphNode[]; edges: GraphEdge[]; subgraphs: Subgraph[]; direction: string; layout?: LayoutMetadata }) => void;
  updateFromCanvas: (nodes: GraphNode[], edges: GraphEdge[], subgraphs: Subgraph[], layout: LayoutMetadata) => void;
  setSelectedElements: (nodeId: string | null, edgeId: string | null) => void;
  updateNode: (nodeId: string, updates: Partial<GraphNode>) => void;
  moveNode: (nodeId: string, x: number, y: number) => void;
  updateEdge: (edgeId: string, updates: Partial<GraphEdge>) => void;
  updateSubgraph: (subId: string, newTitle: string) => void;
  addNode: (shape: string, x: number, y: number) => void;
  addEdge: (sourceId: string, targetId: string) => void;
  deleteNode: (nodeId: string) => void;
  deleteEdge: (edgeId: string) => void;
  deleteSubgraph: (subId: string) => void;
  setDirection: (dir: string) => void;
  setLayout: (layout: LayoutMetadata) => void;
  undo: () => void;
  redo: () => void;
  commitState: (newCode: string, newLayout: LayoutMetadata) => void;
  clearHistory: () => void;
}

export const useFlowStore = create<FlowState>((set, get) => ({
  nodes: [],
  edges: [],
  subgraphs: [],
  layout: {},
  mermaidCode: '',
  direction: 'TD',
  lastEditSource: 'code',
  selectedNodeId: null,
  selectedEdgeId: null,
  undoStack: [],
  redoStack: [],

  setInitialState: (code, layout, data) => set({
    mermaidCode: code,
    layout,
    nodes: data.nodes,
    edges: data.edges,
    subgraphs: data.subgraphs,
    direction: data.direction,
    lastEditSource: 'code',
    selectedNodeId: null,
    selectedEdgeId: null,
    undoStack: [],
    redoStack: []
  }),

  // Sets code and optionally parsed data (e.g. from editor inputs)
  setMermaidCode: (code, parsedData) => {
    const nextState: Partial<FlowState> = { mermaidCode: code, lastEditSource: 'code' };
    
    if (parsedData) {
      nextState.nodes = parsedData.nodes;
      nextState.edges = parsedData.edges;
      nextState.subgraphs = parsedData.subgraphs;
      nextState.direction = parsedData.direction;

      // Clean up layout metadata of deleted nodes
      const currentLayout = get().layout;
      const cleanLayout: LayoutMetadata = {};
      
      parsedData.nodes.forEach(n => {
        if (currentLayout[n.id]) cleanLayout[n.id] = currentLayout[n.id];
      });
      parsedData.subgraphs.forEach(s => {
        if (currentLayout[s.id]) cleanLayout[s.id] = currentLayout[s.id];
      });
      
      // If code-parsed layout comments are loaded, prioritize them
      if (parsedData.layout && Object.keys(parsedData.layout).length > 0) {
        nextState.layout = parsedData.layout;
      } else {
        nextState.layout = cleanLayout;
      }
    }
    set(nextState);
  },

  updateFromCanvas: (nodes, edges, subgraphs, layout) => {
    const updatedGraph = {
      direction: get().direction,
      nodes,
      edges,
      subgraphs,
      layout,
      passthroughs: []
    };
    const code = serializeMermaidCode(updatedGraph);
    set({
      nodes,
      edges,
      subgraphs,
      layout,
      mermaidCode: code,
      lastEditSource: 'canvas'
    });
  },

  setSelectedElements: (nodeId, edgeId) => set({
    selectedNodeId: nodeId,
    selectedEdgeId: edgeId
  }),

  commitState: (newCode, newLayout) => {
    const { mermaidCode, layout, undoStack } = get();
    set({
      undoStack: [...undoStack, { code: mermaidCode, layout }],
      redoStack: [],
      mermaidCode: newCode,
      layout: newLayout
    });
  },

  moveNode: (nodeId, x, y) => {
    const { nodes, subgraphs, layout, direction, edges } = get();
    
    // Find dragged node details
    const node = nodes.find(n => n.id === nodeId);
    if (!node) return;
    
    // 1. Calculate absolute coordinates of dragged node
    let absX = x;
    let absY = y;
    if (node.parentId && layout[node.parentId]) {
      const parent = layout[node.parentId];
      absX = parent.x + x;
      absY = parent.y + y;
    }
    
    // 2. Check if absolute coordinates fall inside any subgraph container bounds
    let targetSubId: string | undefined = undefined;
    for (const sub of subgraphs) {
      const subLayout = layout[sub.id];
      if (subLayout) {
        const subX = subLayout.x;
        const subY = subLayout.y;
        const subW = subLayout.w || 300;
        const subH = subLayout.h || 300;
        
        if (absX >= subX && absX <= subX + subW && absY >= subY && absY <= subY + subH) {
          targetSubId = sub.id;
          break;
        }
      }
    }
    
    // 3. Update parent membership and relative coordinates
    const updatedNodes = nodes.map(n => {
      if (n.id === nodeId) {
        return { ...n, parentId: targetSubId };
      }
      return n;
    });
    
    const newLayout = { ...layout };
    if (targetSubId) {
      const parentLayout = layout[targetSubId]!;
      newLayout[nodeId] = {
        ...newLayout[nodeId],
        x: absX - parentLayout.x,
        y: absY - parentLayout.y
      };
    } else {
      newLayout[nodeId] = {
        ...newLayout[nodeId],
        x: absX,
        y: absY
      };
    }
    
    // 4. Update subgraphs membership lists
    const updatedSubgraphs = subgraphs.map(sub => {
      const isTarget = sub.id === targetSubId;
      const wasChild = sub.nodes.includes(nodeId);
      
      if (isTarget && !wasChild) {
        return { ...sub, nodes: [...sub.nodes, nodeId] };
      } else if (!isTarget && wasChild) {
        return { ...sub, nodes: sub.nodes.filter(id => id !== nodeId) };
      }
      return sub;
    });

    const updatedGraph = {
      direction,
      nodes: updatedNodes,
      edges,
      subgraphs: updatedSubgraphs,
      layout: newLayout,
      passthroughs: []
    };
    
    const newCode = serializeMermaidCode(updatedGraph);
    set({
      nodes: updatedNodes,
      subgraphs: updatedSubgraphs,
      layout: newLayout,
      mermaidCode: newCode,
      lastEditSource: 'canvas'
    });
  },

  updateNode: (nodeId, updates) => {
    const { nodes, edges, subgraphs, layout, commitState } = get();
    const updatedNodes = nodes.map(n => {
      if (n.id === nodeId) {
        return {
          ...n,
          ...updates,
          style: updates.style ? { ...n.style, ...updates.style } : n.style
        };
      }
      return n;
    });

    const updatedGraph = {
      direction: get().direction,
      nodes: updatedNodes,
      edges,
      subgraphs,
      layout,
      passthroughs: []
    };
    const newCode = serializeMermaidCode(updatedGraph);
    commitState(newCode, layout);
    set({ nodes: updatedNodes, mermaidCode: newCode, lastEditSource: 'canvas' });
  },

  updateEdge: (edgeId, updates) => {
    const { nodes, edges, subgraphs, layout, commitState } = get();
    const updatedEdges = edges.map(e => (e.id === edgeId ? { ...e, ...updates } : e));

    const updatedGraph = {
      direction: get().direction,
      nodes,
      edges: updatedEdges,
      subgraphs,
      layout,
      passthroughs: []
    };
    const newCode = serializeMermaidCode(updatedGraph);
    commitState(newCode, layout);
    set({ edges: updatedEdges, mermaidCode: newCode, lastEditSource: 'canvas' });
  },

  updateSubgraph: (subId, newTitle) => {
    const { nodes, edges, subgraphs, layout, commitState } = get();
    const updatedSubgraphs = subgraphs.map(s => (s.id === subId ? { ...s, title: newTitle } : s));

    const updatedGraph = {
      direction: get().direction,
      nodes,
      edges,
      subgraphs: updatedSubgraphs,
      layout,
      passthroughs: []
    };
    const newCode = serializeMermaidCode(updatedGraph);
    commitState(newCode, layout);
    set({ subgraphs: updatedSubgraphs, mermaidCode: newCode, lastEditSource: 'canvas' });
  },

  addNode: (shape, x, y) => {
    const { nodes, edges, subgraphs, layout, commitState } = get();
    
    // Generate unique ID
    let index = 1;
    let newId = `node_${index}`;
    while (nodes.some(n => n.id === newId)) {
      index++;
      newId = `node_${index}`;
    }

    const newNode: GraphNode = {
      id: newId,
      label: `New Node`,
      shape: shape
    };

    const newLayout = {
      ...layout,
      [newId]: { x, y }
    };

    const updatedGraph = {
      direction: get().direction,
      nodes: [...nodes, newNode],
      edges,
      subgraphs,
      layout: newLayout,
      passthroughs: []
    };
    const newCode = serializeMermaidCode(updatedGraph);
    commitState(newCode, newLayout);
    set({
      nodes: [...nodes, newNode],
      layout: newLayout,
      mermaidCode: newCode,
      lastEditSource: 'canvas'
    });
  },

  addEdge: (sourceId, targetId) => {
    const { nodes, edges, subgraphs, layout, commitState } = get();
    const edgeExists = edges.some(e => e.source === sourceId && e.target === targetId);
    if (edgeExists) return;

    const newEdge: GraphEdge = {
      id: `${sourceId}-${targetId}-${Date.now()}`,
      source: sourceId,
      target: targetId,
      arrow: true
    };

    const updatedGraph = {
      direction: get().direction,
      nodes,
      edges: [...edges, newEdge],
      subgraphs,
      layout,
      passthroughs: []
    };
    const newCode = serializeMermaidCode(updatedGraph);
    commitState(newCode, layout);
    set({
      edges: [...edges, newEdge],
      mermaidCode: newCode,
      lastEditSource: 'canvas'
    });
  },

  deleteNode: (nodeId) => {
    const { nodes, edges, subgraphs, layout, selectedNodeId, commitState } = get();
    const updatedNodes = nodes.filter(n => n.id !== nodeId);
    const updatedEdges = edges.filter(e => e.source !== nodeId && e.target !== nodeId);
    const updatedSubgraphs = subgraphs.map(s => ({
      ...s,
      nodes: s.nodes.filter(id => id !== nodeId)
    }));

    const newLayout = { ...layout };
    delete newLayout[nodeId];

    const updatedGraph = {
      direction: get().direction,
      nodes: updatedNodes,
      edges: updatedEdges,
      subgraphs: updatedSubgraphs,
      layout: newLayout,
      passthroughs: []
    };
    const newCode = serializeMermaidCode(updatedGraph);
    commitState(newCode, newLayout);
    
    set({
      nodes: updatedNodes,
      edges: updatedEdges,
      subgraphs: updatedSubgraphs,
      layout: newLayout,
      mermaidCode: newCode,
      lastEditSource: 'canvas',
      selectedNodeId: selectedNodeId === nodeId ? null : selectedNodeId
    });
  },

  deleteEdge: (edgeId) => {
    const { nodes, edges, subgraphs, layout, selectedEdgeId, commitState } = get();
    const updatedEdges = edges.filter(e => e.id !== edgeId);

    const updatedGraph = {
      direction: get().direction,
      nodes,
      edges: updatedEdges,
      subgraphs,
      layout,
      passthroughs: []
    };
    const newCode = serializeMermaidCode(updatedGraph);
    commitState(newCode, layout);

    set({
      edges: updatedEdges,
      mermaidCode: newCode,
      lastEditSource: 'canvas',
      selectedEdgeId: selectedEdgeId === edgeId ? null : selectedEdgeId
    });
  },

  deleteSubgraph: (subId) => {
    const { nodes, edges, subgraphs, layout, selectedNodeId, commitState } = get();
    
    const parentLayout = layout[subId];
    const parentX = parentLayout?.x || 0;
    const parentY = parentLayout?.y || 0;

    // Filter out the subgraph
    const updatedSubgraphs = subgraphs.filter(s => s.id !== subId);

    const newLayout = { ...layout };
    delete newLayout[subId];

    // Remove parentId pointers from children and convert relative coordinates back to absolute coordinates
    const updatedNodes = nodes.map(n => {
      if (n.parentId === subId) {
        const relativePos = layout[n.id] || { x: 0, y: 0 };
        newLayout[n.id] = {
          ...relativePos,
          x: parentX + relativePos.x,
          y: parentY + relativePos.y
        };
        return { ...n, parentId: undefined };
      }
      return n;
    });

    const updatedGraph = {
      direction: get().direction,
      nodes: updatedNodes,
      edges,
      subgraphs: updatedSubgraphs,
      layout: newLayout,
      passthroughs: []
    };
    const newCode = serializeMermaidCode(updatedGraph);
    commitState(newCode, newLayout);

    set({
      nodes: updatedNodes,
      subgraphs: updatedSubgraphs,
      layout: newLayout,
      mermaidCode: newCode,
      lastEditSource: 'canvas',
      selectedNodeId: selectedNodeId === subId ? null : selectedNodeId
    });
  },

  setDirection: (dir) => {
    const { nodes, edges, subgraphs, commitState } = get();
    const computedLayout = computeAutoLayout(nodes, edges, subgraphs, dir);
    
    const updatedGraph = {
      direction: dir,
      nodes,
      edges,
      subgraphs,
      layout: computedLayout,
      passthroughs: []
    };
    const newCode = serializeMermaidCode(updatedGraph);
    commitState(newCode, computedLayout);

    set({
      direction: dir,
      layout: computedLayout,
      mermaidCode: newCode,
      lastEditSource: 'canvas'
    });
  },

  setLayout: (layout) => {
    const { nodes, edges, subgraphs, direction } = get();
    const updatedGraph = {
      direction,
      nodes,
      edges,
      subgraphs,
      layout,
      passthroughs: []
    };
    const newCode = serializeMermaidCode(updatedGraph);
    // Explicit coordinates override do not wipe undo/redo stacks
    set({
      layout,
      mermaidCode: newCode,
      lastEditSource: 'canvas'
    });
  },

  undo: () => {
    const { undoStack, redoStack, mermaidCode, layout } = get();
    if (undoStack.length === 0) return;

    const previous = undoStack[undoStack.length - 1];
    const newUndoStack = undoStack.slice(0, -1);
    const newRedoStack = [...redoStack, { code: mermaidCode, layout }];

    set({
      mermaidCode: previous.code,
      layout: previous.layout,
      undoStack: newUndoStack,
      redoStack: newRedoStack,
      lastEditSource: 'code' // Triggers canvas reload from previous code
    });
  },

  redo: () => {
    const { undoStack, redoStack, mermaidCode, layout } = get();
    if (redoStack.length === 0) return;

    const next = redoStack[redoStack.length - 1];
    const newRedoStack = redoStack.slice(0, -1);
    const newUndoStack = [...undoStack, { code: mermaidCode, layout }];

    set({
      mermaidCode: next.code,
      layout: next.layout,
      undoStack: newUndoStack,
      redoStack: newRedoStack,
      lastEditSource: 'code' // Triggers canvas reload from next code
    });
  },

  clearHistory: () => set({ undoStack: [], redoStack: [] })
}));
