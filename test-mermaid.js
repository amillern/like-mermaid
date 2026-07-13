import mermaid from 'mermaid';

async function test() {
  try {
    mermaid.initialize({ startOnLoad: false });
    const code = `flowchart TD
      A[Welcome] --> B(Like mermaid)
      subgraph Box
        B
      end
    `;
    const diag = await mermaid.mermaidAPI.getDiagramFromText(code);
    console.log("SUCCESS!");
    console.log("Keys:", Object.keys(diag));
    console.log("DB keys:", Object.keys(diag.db));
    
    const db = diag.db;
    if (typeof db.getVertices === 'function') {
      console.log("Vertices:", db.getVertices());
    } else {
      console.log("getVertices not a function");
    }
    if (typeof db.getEdges === 'function') {
      console.log("Edges:", db.getEdges());
    } else {
      console.log("getEdges not a function");
    }
  } catch (e) {
    console.error("FAILED!", e);
  }
}

test();
