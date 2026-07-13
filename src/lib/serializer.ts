import { GraphData, GraphNode } from './parser';

// Map shape name to open/close bracket representation
function wrapNodeLabel(label: string, shape: string): string {
  // Quote label if it contains special characters
  const escapedLabel = label.includes('"') || label.includes('[') || label.includes(']') || label.includes('(') || label.includes(')')
    ? `"${label.replace(/"/g, '\\"')}"`
    : label;

  switch (shape) {
    case 'stadium':
      return `([${escapedLabel}])`;
    case 'subroutine':
      return `[[${escapedLabel}]]`;
    case 'cylinder':
      return `[(${escapedLabel})]`;
    case 'circle':
      return `((${escapedLabel}))`;
    case 'hexagon':
      return `{{${escapedLabel}}}`;
    case 'parallelogram':
      return `[/${escapedLabel}/]`;
    case 'trapezoid':
      return `[/${escapedLabel}\\]`;
    case 'trapezoid-alt':
      return `[\\${escapedLabel}/]`;
    case 'round':
      return `(${escapedLabel})`;
    case 'diamond':
      return `{${escapedLabel}}`;
    case 'asymmetric':
      return `>${escapedLabel}]`;
    case 'rectangle':
    default:
      return `[${escapedLabel}]`;
  }
}

export function serializeMermaidCode(data: GraphData): string {
  const lines: string[] = [];

  // 1. Diagram type and direction
  lines.push(`flowchart ${data.direction || 'TD'}`);

  // Helper to serialize a node declaration
  const serializeNode = (node: GraphNode, indent = '    ') => {
    return `${indent}${node.id}${wrapNodeLabel(node.label, node.shape)}`;
  };

  // Keep track of nodes that have been declared
  const declaredNodes = new Set<string>();

  // 2. Output Subgraphs
  if (data.subgraphs && data.subgraphs.length > 0) {
    for (const sub of data.subgraphs) {
      const subTitle = sub.title.includes(' ') || sub.title.includes('"')
        ? `"${sub.title.replace(/"/g, '\\"')}"`
        : sub.title;
        
      lines.push(`    subgraph ${sub.id} [${subTitle}]`);
      
      // Declare all nodes belonging to this subgraph
      const subNodes = data.nodes.filter(n => n.parentId === sub.id);
      for (const node of subNodes) {
        lines.push(serializeNode(node, '        '));
        declaredNodes.add(node.id);
      }
      lines.push('    end');
    }
  }

  // 3. Output Remaining Nodes (not in subgraphs)
  const rootNodes = data.nodes.filter(n => !n.parentId && !declaredNodes.has(n.id));
  for (const node of rootNodes) {
    lines.push(serializeNode(node, '    '));
    declaredNodes.add(node.id);
  }

  // 4. Output Edges
  if (data.edges && data.edges.length > 0) {
    for (const edge of data.edges) {
      let edgeCode = `    ${edge.source} `;
      
      const labelPart = edge.label ? `|${edge.label}|` : '';
      const mStart = edge.markerStart || 'none';
      const mEnd = edge.markerEnd || 'none';
      const style = edge.style || 'default';
      const arrowSymbol = edge.arrow !== false;
      
      if (style === 'dotted') {
        if (mStart === 'arrow' && mEnd === 'arrow') {
          edgeCode += `<-.->${labelPart}`;
        } else if (mEnd === 'arrow' || arrowSymbol) {
          edgeCode += `-.->${labelPart}`;
        } else {
          edgeCode += `-.-${labelPart}`;
        }
      } else if (style === 'thick') {
        if (mStart === 'arrow' && mEnd === 'arrow') {
          edgeCode += `<==>${labelPart}`;
        } else if (mEnd === 'arrow' || arrowSymbol) {
          edgeCode += `==>${labelPart}`;
        } else {
          edgeCode += `===${labelPart}`;
        }
      } else if (style === 'line') {
        edgeCode += `---${labelPart}`;
      } else {
        // default (solid)
        if (mStart === 'arrow' && mEnd === 'arrow') {
          edgeCode += `<-->${labelPart}`;
        } else if (mEnd === 'arrow' || arrowSymbol) {
          edgeCode += `-->${labelPart}`;
        } else if (mEnd === 'circle') {
          edgeCode += `--o${labelPart}`;
        } else if (mEnd === 'cross') {
          edgeCode += `--x${labelPart}`;
        } else {
          edgeCode += `---${labelPart}`;
        }
      }
      
      edgeCode += ` ${edge.target}`;
      lines.push(edgeCode);
    }
  }

  // 5. Output Styles (fill, stroke, color)
  if (data.nodes && data.nodes.length > 0) {
    for (const node of data.nodes) {
      if (node.style && (node.style.fill || node.style.stroke || node.style.color)) {
        const parts: string[] = [];
        if (node.style.fill) parts.push(`fill:${node.style.fill}`);
        if (node.style.stroke) parts.push(`stroke:${node.style.stroke}`);
        if (node.style.color) parts.push(`color:${node.style.color}`);
        lines.push(`    style ${node.id} ${parts.join(',')}`);
      }
    }
  }

  // 6. Output Passthroughs (styles, classes, click bindings)
  if (data.passthroughs && data.passthroughs.length > 0) {
    for (const pt of data.passthroughs) {
      // Avoid writing duplicate style declarations
      const trimmedPt = pt.trim();
      if (
        trimmedPt.startsWith('flowchart') || 
        trimmedPt.startsWith('graph') || 
        trimmedPt.startsWith('%% @layout:') ||
        trimmedPt.startsWith('style ')
      ) {
        continue;
      }
      lines.push(pt);
    }
  }

  // 7. Output Layout Metadata
  if (data.layout && Object.keys(data.layout).length > 0) {
    const layoutStr = JSON.stringify(data.layout);
    lines.push(`%% @layout: ${layoutStr}`);
  }

  return lines.join('\n');
}
