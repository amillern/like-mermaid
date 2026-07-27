import mermaid from 'mermaid';
import { computeAutoLayout } from './layout';

export interface NodeStyle {
  fill?: string;
  stroke?: string;
  color?: string;
}

export interface GraphNode {
  id: string;
  label: string;
  shape: string; // 'rectangle' | 'round' | 'stadium' | 'subroutine' | 'cylinder' | 'circle' | 'asymmetric' | 'diamond' | 'hexagon' | 'parallelogram' | 'trapezoid' | 'trapezoid-alt';
  parentId?: string;
  style?: NodeStyle;
}

export interface GraphEdge {
  id: string;
  source: string;
  target: string;
  label?: string;
  style?: 'default' | 'dotted' | 'thick' | 'line';
  arrow?: boolean;
  markerStart?: 'arrow' | 'circle' | 'cross' | 'none';
  markerEnd?: 'arrow' | 'circle' | 'cross' | 'none';
  lineType?: 'bezier' | 'straight' | 'step';
}

export interface Subgraph {
  id: string;
  title: string;
  nodes: string[];
}

export interface LayoutMetadata {
  [nodeId: string]: { x: number; y: number; w?: number; h?: number };
}

export interface GraphData {
  direction: string; // 'TD' | 'LR' | 'BT' | 'RL'
  nodes: GraphNode[];
  edges: GraphEdge[];
  subgraphs: Subgraph[];
  passthroughs: string[];
  layout?: LayoutMetadata;
}

// Map shapes from Mermaid's internal representation
function mapMermaidShape(type: string): string {
  switch (type) {
    case 'round':
      return 'round';
    case 'stadium':
      return 'stadium';
    case 'subroutine':
      return 'subroutine';
    case 'cyl':
      return 'cylinder';
    case 'circle':
      return 'circle';
    case 'hexagon':
      return 'hexagon';
    case 'parallelogram':
    case 'parallelogram_alt':
      return 'parallelogram';
    case 'trapezoid':
      return 'trapezoid';
    case 'trapezoid_alt':
      return 'trapezoid-alt';
    case 'question':
    case 'diamond':
      return 'diamond';
    case 'rect':
    default:
      return 'rectangle';
  }
}



export async function parseMermaidCode(code: string): Promise<GraphData> {
  const lines = code.split('\n');
  let direction = 'TD';
  
  // Detect layout overrides comment if present
  let layout: LayoutMetadata | undefined = undefined;
  for (const line of lines) {
    const trimmed = line.trim();
    const layoutMatch = trimmed.match(/^%%\s*@layout:\s*(\{.*\})/);
    if (layoutMatch) {
      try {
        layout = JSON.parse(layoutMatch[1]);
      } catch (e) {
        console.error("Layout JSON parse fail", e);
      }
    }
  }

  // 1. Structural parse using Mermaid internal API
  mermaid.initialize({ startOnLoad: false });
  const diagram = await mermaid.mermaidAPI.getDiagramFromText(code);
  const db = (diagram as any).db;
  
  if (typeof db.getDirection === 'function') {
    direction = db.getDirection() || 'TD';
  }

  // Extract nodes (vertices)
  const vertices = db.getVertices();
  const nodes: GraphNode[] = [];
  
  Object.keys(vertices).forEach((id) => {
    const v = vertices[id];
    let fill: string | undefined = undefined;
    let stroke: string | undefined = undefined;
    let textColor: string | undefined = undefined;
    
    // Parse style rules if present
    if (v.styles && v.styles.length > 0) {
      v.styles.forEach((styleRule: string) => {
        const matchFill = styleRule.match(/fill\s*:\s*([^,;]+)/);
        const matchStroke = styleRule.match(/stroke\s*:\s*([^,;]+)/);
        const matchColor = styleRule.match(/color\s*:\s*([^,;]+)/);
        if (matchFill) fill = matchFill[1].trim();
        if (matchStroke) stroke = matchStroke[1].trim();
        if (matchColor) textColor = matchColor[1].trim();
      });
    }
    
    // Standardize vertex label
    let cleanText = v.text || v.id;
    if (cleanText.startsWith('"') && cleanText.endsWith('"')) {
      cleanText = cleanText.substring(1, cleanText.length - 1);
    }
    // Replace html entity quotes with original quotes if present
    cleanText = cleanText.replace(/#quot;/g, '"');

    nodes.push({
      id: v.id,
      label: cleanText,
      shape: mapMermaidShape(v.type),
      style: fill || stroke || textColor ? { fill, stroke, color: textColor } : undefined
    });
  });

  // Extract edges
  const rawEdges = db.getEdges();
  const edges: GraphEdge[] = [];
  
  rawEdges.forEach((e: any, index: number) => {
    let style: 'default' | 'dotted' | 'thick' | 'line' = 'default';
    let arrow = true;
    let markerStart: 'arrow' | 'circle' | 'cross' | 'none' = 'none';
    let markerEnd: 'arrow' | 'circle' | 'cross' | 'none' = 'none';

    if (e.stroke === 'dotted') style = 'dotted';
    else if (e.stroke === 'thick') style = 'thick';

    if (e.type === 'arrow_point') {
      markerEnd = 'arrow';
    } else if (e.type === 'arrow_circle') {
      markerEnd = 'circle';
    } else if (e.type === 'arrow_cross') {
      markerEnd = 'cross';
    } else if (e.type === 'double_arrow_point') {
      markerStart = 'arrow';
      markerEnd = 'arrow';
    } else if (e.type === 'double_arrow_circle') {
      markerStart = 'circle';
      markerEnd = 'circle';
    } else if (e.type === 'double_arrow_cross') {
      markerStart = 'cross';
      markerEnd = 'cross';
    } else {
      arrow = false;
    }

    edges.push({
      id: `${e.start}-${e.end}-${index}`,
      source: e.start,
      target: e.end,
      label: e.text || undefined,
      style: style,
      arrow: arrow,
      markerStart,
      markerEnd
    });
  });

  // Extract subgraphs
  const rawSubgraphs = db.getSubGraphs();
  const subgraphs: Subgraph[] = [];
  
  if (rawSubgraphs && rawSubgraphs.length > 0) {
    rawSubgraphs.forEach((sub: any) => {
      let title = sub.title || sub.id;
      if (title.startsWith('"') && title.endsWith('"')) {
        title = title.substring(1, title.length - 1);
      }
      
      subgraphs.push({
        id: sub.id,
        title: title.trim(),
        nodes: sub.nodes
      });

      // Map child nodes to parent subgraph container ID
      sub.nodes.forEach((nodeId: string) => {
        const node = nodes.find(n => n.id === nodeId);
        if (node) {
          node.parentId = sub.id;
        }
      });
    });
  }

  // Helper to locate node elements in rendered SVG
  function findNodeElement(container: HTMLElement, tempId: string, nodeId: string): Element | null {
    const selectors = [
      `[id^="${tempId}-${nodeId}-"]`,
      `[id^="flowchart-${nodeId}-"]`,
      `[id="flowchart-${nodeId}"]`,
      `[id="${nodeId}"]`,
      `g.node[id*="-${nodeId}-"]`,
      `g.node[id$="-${nodeId}"]`
    ];
    for (const sel of selectors) {
      const el = container.querySelector(sel);
      if (el) return el;
    }
    const allNodes = container.querySelectorAll('g.node');
    for (let i = 0; i < allNodes.length; i++) {
      const g = allNodes[i];
      const id = g.id || '';
      const parts = id.split('-');
      if (parts.includes(nodeId)) return g;
    }
    return null;
  }

  // Helper to locate subgraph elements in rendered SVG
  function findSubgraphElement(container: HTMLElement, tempId: string, subId: string): Element | null {
    const selectors = [
      `[id^="${tempId}-${subId}-"]`,
      `[id^="flowchart-${subId}-"]`,
      `[id="flowchart-${subId}"]`,
      `[id="${subId}"]`,
      `g.cluster[id*="-${subId}-"]`,
      `g.cluster[id$="-${subId}"]`
    ];
    for (const sel of selectors) {
      const el = container.querySelector(sel);
      if (el) return el;
    }
    const allClusters = container.querySelectorAll('g.cluster');
    for (let i = 0; i < allClusters.length; i++) {
      const g = allClusters[i];
      const id = g.id || '';
      const parts = id.split('-');
      if (parts.includes(subId)) return g;
    }
    return null;
  }

  // 2. Perform layout parsing from rendered SVG if layout comments are not present
  if (!layout || Object.keys(layout).length === 0) {
    layout = {};
    try {
      const tempId = `mermaid-temp-layout-${Date.now()}`;
      const { svg } = await mermaid.render(tempId, code);

      const tempDiv = document.createElement('div');
      tempDiv.id = 'temp-mermaid-container';
      tempDiv.style.position = 'absolute';
      tempDiv.style.visibility = 'hidden';
      tempDiv.style.top = '-9999px';
      tempDiv.style.width = '1400px';
      tempDiv.style.fontFamily = "'Outfit', -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif";
      tempDiv.innerHTML = svg;
      document.body.appendChild(tempDiv);

      const svgEl = tempDiv.querySelector('svg');
      if (svgEl) {
        const svgBounds = svgEl.getBoundingClientRect();
        const rawAbs: { [id: string]: { x: number; y: number; w: number; h: number } } = {};

        // Extract raw absolute bounds for subgraphs
        subgraphs.forEach((sub) => {
          const subEl = findSubgraphElement(tempDiv, tempId, sub.id);
          if (subEl) {
            const bounds = subEl.getBoundingClientRect();
            rawAbs[sub.id] = {
              x: bounds.left - svgBounds.left,
              y: bounds.top - svgBounds.top,
              w: bounds.width,
              h: bounds.height
            };
          }
        });

        // Extract raw absolute bounds for nodes
        nodes.forEach((node) => {
          const nodeEl = findNodeElement(tempDiv, tempId, node.id);
          if (nodeEl) {
            const bounds = nodeEl.getBoundingClientRect();
            rawAbs[node.id] = {
              x: bounds.left - svgBounds.left,
              y: bounds.top - svgBounds.top,
              w: bounds.width,
              h: bounds.height
            };
          }
        });

        // Assign subgraph layout metadata
        subgraphs.forEach((sub) => {
          if (rawAbs[sub.id]) {
            layout![sub.id] = { ...rawAbs[sub.id] };
          } else {
            // Fallback envelope if cluster SVG element wasn't directly matched
            const subChildren = nodes.filter(n => n.parentId === sub.id && rawAbs[n.id]);
            if (subChildren.length > 0) {
              let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;
              subChildren.forEach(child => {
                const cLoc = rawAbs[child.id];
                minX = Math.min(minX, cLoc.x);
                minY = Math.min(minY, cLoc.y);
                maxX = Math.max(maxX, cLoc.x + cLoc.w);
                maxY = Math.max(maxY, cLoc.y + cLoc.h);
              });
              layout![sub.id] = {
                x: minX - 25,
                y: minY - 45,
                w: (maxX - minX) + 50,
                h: (maxY - minY) + 65
              };
            } else {
              layout![sub.id] = { x: 100, y: 100, w: 220, h: 160 };
            }
          }
        });

        // Assign node layout metadata (relative to parent subgraph if nested)
        nodes.forEach((node) => {
          const nLoc = rawAbs[node.id];
          if (nLoc) {
            if (node.parentId && layout![node.parentId]) {
              const pLoc = layout![node.parentId];
              layout![node.id] = {
                x: nLoc.x - pLoc.x,
                y: nLoc.y - pLoc.y,
                w: nLoc.w,
                h: nLoc.h
              };
            } else {
              layout![node.id] = { ...nLoc };
            }
          }
        });
      }

      document.body.removeChild(tempDiv);
    } catch (err) {
      console.error("SVG layout extraction failed, falling back to dagre", err);
      layout = computeAutoLayout(nodes, edges, subgraphs, direction);
    }
  }

  if (layout) {
    verifyLayoutNoOverlaps(nodes, subgraphs, layout);
  }

  return {
    direction,
    nodes,
    edges,
    subgraphs,
    passthroughs: [],
    layout
  };
}

// Layout overlap verification function to print nodes overlaps warnings/errors
export function verifyLayoutNoOverlaps(
  nodes: GraphNode[],
  subgraphs: Subgraph[],
  layout: LayoutMetadata
): void {
  const rects: { id: string; x: number; y: number; w: number; h: number; parentId?: string }[] = [];
  
  // Collect absolute coordinates of all nodes
  nodes.forEach(node => {
    const loc = layout[node.id];
    if (loc) {
      let absX = loc.x;
      let absY = loc.y;
      
      // If child of a subgraph, translate relative to parent absolute coordinate
      if (node.parentId && layout[node.parentId]) {
        const parent = layout[node.parentId];
        absX += parent.x;
        absY += parent.y;
      }
      
      rects.push({
        id: node.id,
        x: absX,
        y: absY,
        w: loc.w || 160,
        h: loc.h || 50,
        parentId: node.parentId
      });
    }
  });

  // Collect subgraphs too (don't overlap parent container with sibling nodes)
  subgraphs.forEach(sub => {
    const loc = layout[sub.id];
    if (loc) {
      rects.push({
        id: sub.id,
        x: loc.x,
        y: loc.y,
        w: loc.w || 220,
        h: loc.h || 160
      });
    }
  });

  const overlap = (
    a: { x: number; y: number; w: number; h: number },
    b: { x: number; y: number; w: number; h: number }
  ) =>
    a.x < b.x + b.w && b.x < a.x + a.w &&
    a.y < b.y + b.h && b.y < a.y + a.h;

  for (let i = 0; i < rects.length; i++) {
    for (let j = i + 1; j < rects.length; j++) {
      const a = rects[i];
      const b = rects[j];
      
      // Skip parent-child overlap checks
      if (a.id === b.parentId || b.id === a.parentId) {
        continue;
      }
      
      if (overlap(a, b)) {
        console.warn(`[Layout Overlap Warning] Node "${a.id}" overlaps with Node "${b.id}"!`, a, b);
      }
    }
  }
}
