import { computeAutoLayout } from './src/lib/layout';

// Overlap validation helper
const overlap = (
  a: { x: number; y: number; w: number; h: number },
  b: { x: number; y: number; w: number; h: number }
) =>
  a.x < b.x + b.w && b.x < a.x + a.w &&
  a.y < b.y + b.h && b.y < a.y + a.h;

console.log("🚀 Running Layout Overlaps autotest fixtures...");

try {
  // Test Case 1: Basic Diagram
  const nodes1 = [
    { id: 'A', label: 'Start Node Label', shape: 'rectangle' },
    { id: 'B', label: 'Step 1 Node Label', shape: 'round' },
    { id: 'C', label: 'Step 2 Node Label', shape: 'diamond' }
  ];
  const edges1 = [
    { id: 'e1', source: 'A', target: 'B' },
    { id: 'e2', source: 'B', target: 'C' }
  ];
  const subgraphs1: any[] = [];

  const layout1 = computeAutoLayout(nodes1, edges1, subgraphs1, 'TD');

  const rects1 = nodes1.map(n => ({
    id: n.id,
    x: layout1[n.id].x,
    y: layout1[n.id].y,
    w: layout1[n.id].w || 160,
    h: layout1[n.id].h || 50
  }));

  for (let i = 0; i < rects1.length; i++) {
    for (let j = i + 1; j < rects1.length; j++) {
      const a = rects1[i];
      const b = rects1[j];
      const hasOverlap = overlap(a, b);
      if (hasOverlap) {
        throw new Error(`[FAIL] Overlap detected: Node "${a.id}" overlaps with Node "${b.id}"!`);
      }
    }
  }
  console.log("✅ Basic diagram layout overlap test: PASSED");

  // Test Case 2: Subgraphs Diagram
  const subgraphs2 = [
    { id: 'sub1', title: 'First Subgraph' }
  ];
  const nodes2 = [
    { id: 'A', label: 'Node A Inside Subgraph', shape: 'rectangle', parentId: 'sub1' },
    { id: 'B', label: 'Node B Inside Subgraph', shape: 'rectangle', parentId: 'sub1' },
    { id: 'C', label: 'Node C Outside', shape: 'rectangle' }
  ];
  const edges2 = [
    { id: 'e1', source: 'A', target: 'B' },
    { id: 'e2', source: 'B', target: 'C' }
  ];

  const layout2 = computeAutoLayout(nodes2, edges2, subgraphs2, 'TD');

  const rects2: any[] = [];
  nodes2.forEach(node => {
    const loc = layout2[node.id];
    let absX = loc.x;
    let absY = loc.y;
    
    if (node.parentId && layout2[node.parentId]) {
      const parent = layout2[node.parentId];
      absX += parent.x;
      absY += parent.y;
    }
    
    rects2.push({
      id: node.id,
      x: absX,
      y: absY,
      w: loc.w || 160,
      h: loc.h || 50,
      parentId: node.parentId
    });
  });

  subgraphs2.forEach(sub => {
    const loc = layout2[sub.id];
    rects2.push({
      id: sub.id,
      x: loc.x,
      y: loc.y,
      w: loc.w || 220,
      h: loc.h || 160
    });
  });

  for (let i = 0; i < rects2.length; i++) {
    for (let j = i + 1; j < rects2.length; j++) {
      const a = rects2[i];
      const b = rects2[j];
      
      if (a.id === b.parentId || b.id === a.parentId) {
        continue;
      }

      const hasOverlap = overlap(a, b);
      if (hasOverlap) {
        throw new Error(`[FAIL] Overlap detected: Element "${a.id}" overlaps with Element "${b.id}"!`);
      }
    }
  }
  console.log("✅ Subgraph diagram layout overlap test: PASSED");
  
  console.log("🎉 All layout verification autotests passed successfully!");
} catch (error: any) {
  console.error(error.message);
  process.exit(1);
}
