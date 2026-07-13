import dagre from 'dagre';
import { GraphNode, GraphEdge, Subgraph, LayoutMetadata } from './parser';

export function computeAutoLayout(
  nodes: GraphNode[],
  edges: GraphEdge[],
  subgraphs: Subgraph[],
  direction: string
): LayoutMetadata {
  const g = new dagre.graphlib.Graph({ compound: true });
  
  // Set rankdir to direction (TB, LR, etc.)
  g.setGraph({
    rankdir: direction || 'TD',
    nodesep: 140,
    ranksep: 140,
    marginx: 60,
    marginy: 60
  });
  
  g.setDefaultEdgeLabel(() => ({}));

  // 1. Add subgraphs to graph lib with margins/padding to prevent overlapping
  subgraphs.forEach(sub => {
    g.setNode(sub.id, { 
      label: sub.title,
      paddingLeft: 40,
      paddingRight: 40,
      paddingTop: 60,  // Header space
      paddingBottom: 40
    });
  });

  // Calculate dynamic dimensions based on label length to prevent overlap
  const getNodeDimensions = (label: string, shape: string) => {
    const textLen = label.length;
    const estimatedWidth = Math.max(160, textLen * 9.5 + 40);

    switch (shape) {
      case 'circle':
        const circSize = Math.max(90, textLen * 9.5 + 20);
        return { width: circSize, height: circSize };
      case 'diamond':
        const diaSize = Math.max(130, textLen * 9.5 + 40);
        return { width: diaSize, height: diaSize };
      case 'stadium':
      case 'round':
        return { width: estimatedWidth, height: 50 };
      case 'cylinder':
        return { width: Math.max(120, textLen * 9 + 30), height: 75 };
      default:
        return { width: estimatedWidth, height: 50 };
    }
  };

  // 2. Add nodes to graph lib
  nodes.forEach(node => {
    const dims = getNodeDimensions(node.label || '', node.shape);
    g.setNode(node.id, { ...dims });
    
    if (node.parentId) {
      g.setParent(node.id, node.parentId);
    }
  });

  // 3. Add edges to graph lib
  edges.forEach(edge => {
    g.setEdge(edge.source, edge.target);
  });

  // 4. Compute layout
  dagre.layout(g);

  // 5. Build layout coordinates metadata
  const layout: LayoutMetadata = {};
  
  // Get absolute coordinates for all nodes first
  const absolutePositions: { [nodeId: string]: { x: number; y: number; w: number; h: number } } = {};
  nodes.forEach(node => {
    const dNode = g.node(node.id);
    if (dNode) {
      absolutePositions[node.id] = {
        x: dNode.x - dNode.width / 2,
        y: dNode.y - dNode.height / 2,
        w: dNode.width,
        h: dNode.height
      };
    }
  });

  // Recalculate parent subgraph sizes and positions from child nodes to ensure zero overlap/overflow
  subgraphs.forEach(sub => {
    const subChildren = nodes.filter(n => n.parentId === sub.id);
    if (subChildren.length > 0) {
      let minX = Infinity;
      let minY = Infinity;
      let maxX = -Infinity;
      let maxY = -Infinity;
      
      subChildren.forEach(child => {
        const cLoc = absolutePositions[child.id];
        if (cLoc) {
          minX = Math.min(minX, cLoc.x);
          minY = Math.min(minY, cLoc.y);
          maxX = Math.max(maxX, cLoc.x + cLoc.w);
          maxY = Math.max(maxY, cLoc.y + cLoc.h);
        }
      });
      
      if (minX !== Infinity) {
        const paddingLeftRight = 40;
        const paddingTop = 60;
        const paddingBottom = 40;
        
        const subX = minX - paddingLeftRight;
        const subY = minY - paddingTop;
        const subW = (maxX - minX) + paddingLeftRight * 2;
        const subH = (maxY - minY) + paddingTop + paddingBottom;
        
        layout[sub.id] = {
          x: subX,
          y: subY,
          w: subW,
          h: subH
        };
        
        // Relative child positions inside parent subgraph container
        subChildren.forEach(child => {
          const cLoc = absolutePositions[child.id];
          if (cLoc) {
            layout[child.id] = {
              ...cLoc,
              x: cLoc.x - subX,
              y: cLoc.y - subY
            };
          }
        });
      }
    } else {
      // Subgraph has no children, fallback to Dagre's node positions or defaults
      const dNode = g.node(sub.id);
      if (dNode) {
        layout[sub.id] = {
          x: dNode.x - dNode.width / 2,
          y: dNode.y - dNode.height / 2,
          w: dNode.width || 220,
          h: dNode.height || 160
        };
      }
    }
  });

  // Set positions for remaining root level nodes
  nodes.forEach(node => {
    if (!node.parentId) {
      const cLoc = absolutePositions[node.id];
      if (cLoc) {
        layout[node.id] = cLoc;
      }
    }
  });

  return layout;
}
