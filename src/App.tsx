import React, { useState, useEffect, useRef } from 'react';
import mermaid from 'mermaid';
import { CodeEditor } from './components/CodeEditor';
import { VisualCanvas } from './components/VisualCanvas';
import { Toolbar, ShapesPalette } from './components/Toolbar';
import { AuthModal } from './components/AuthModal';
import { DiagramList } from './components/DiagramList';
import { PropertyPanel } from './components/PropertyPanel';
import { parseMermaidCode, LayoutMetadata } from './lib/parser';
import { computeAutoLayout } from './lib/layout';
import { useFlowStore } from './store/store';
import { 
  auth,
  saveDiagram, 
  getDiagrams, 
  deleteDiagram, 
  DiagramDoc, 
  isFirebaseEnabled 
} from './lib/firebase';
import { Folder, LogIn, LogOut, Sun, Moon } from 'lucide-react';
import { toPng } from 'html-to-image';
import { getNodesBounds } from '@xyflow/react';

const INITIAL_CODE = `flowchart TD
    A[Welcome] --> B(Like mermaid)
    B --> C{Try Drag & Drop}
    C -->|Yes| D[Drag from left panel]
    C -->|No| E[Double click node to rename]
    D --> F[Build beautiful diagrams]
    E --> F
    
    subgraph Getting Started
        D
        E
    end
    
    style A fill:#a78bfa,stroke:#8b5cf6,stroke-width:2px,color:#fff
    style B fill:#60a5fa,stroke:#3b82f6,stroke-width:2px,color:#fff
    style F fill:#34d399,stroke:#10b981,stroke-width:2px,color:#fff`;

// Class-based ErrorBoundary to catch canvas-specific runtime errors
class ErrorBoundary extends React.Component<{ children: React.ReactNode }, { hasError: boolean; error: any }> {
  constructor(props: any) {
    super(props);
    this.state = { hasError: false, error: null };
  }

  static getDerivedStateFromError(error: any) {
    return { hasError: true, error };
  }

  componentDidCatch(error: any, errorInfo: any) {
    console.error("Canvas rendering failed:", error, errorInfo);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div style={{
          padding: '24px',
          color: '#ef4444',
          background: 'var(--bg-secondary)',
          borderRadius: '8px',
          border: '1px solid var(--border-color)',
          margin: '16px',
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          gap: '12px'
        }}>
          <h3>💥 Canvas Render Error</h3>
          <p style={{ fontSize: '11px', fontFamily: 'monospace', opacity: 0.8 }}>
            {this.state.error?.message || String(this.state.error)}
          </p>
          <button 
            className="btn btn-sm btn-primary"
            onClick={() => {
              this.setState({ hasError: false, error: null });
              window.location.reload();
            }}
          >
            Reload Workspace
          </button>
        </div>
      );
    }
    return this.props.children;
  }
}

export default function App() {
  // Bind directly to Flow Zustand store
  const mermaidCode = useFlowStore(state => state.mermaidCode);
  const layout = useFlowStore(state => state.layout);
  const direction = useFlowStore(state => state.direction);
  const nodes = useFlowStore(state => state.nodes);
  const edges = useFlowStore(state => state.edges);
  const subgraphs = useFlowStore(state => state.subgraphs);
  const undoStack = useFlowStore(state => state.undoStack);
  const redoStack = useFlowStore(state => state.redoStack);
  
  const setInitialState = useFlowStore(state => state.setInitialState);
  const setMermaidCode = useFlowStore(state => state.setMermaidCode);
  const setDirection = useFlowStore(state => state.setDirection);
  const addNode = useFlowStore(state => state.addNode);
  const undo = useFlowStore(state => state.undo);
  const redo = useFlowStore(state => state.redo);
  const setLayout = useFlowStore(state => state.setLayout);

  // Theme State
  const [theme, setTheme] = useState<'light' | 'dark'>(() => {
    return (localStorage.getItem('theme') as 'light' | 'dark') || 'dark';
  });

  // User Auth State
  const [user, setUser] = useState<any>(null);
  const [isAuthOpen, setIsAuthOpen] = useState(false);

  // Saved Diagrams List Panel State
  const [isListOpen, setIsListOpen] = useState(false);
  const [diagrams, setDiagrams] = useState<DiagramDoc[]>([]);
  const [currentDiagId, setCurrentDiagId] = useState<string>('default-diagram');
  const [currentDiagTitle, setCurrentDiagTitle] = useState<string>('My Flowchart');

  // Static preview states for non-flowchart fallback
  const [staticSvg, setStaticSvg] = useState<string | null>(null);
  const [staticError, setStaticError] = useState<string | null>(null);

  const [rfInstance, setRfInstance] = useState<any>(null);
  const parseTimeoutRef = useRef<number | null>(null);

  // Split Panel Resize State
  const [editorWidth, setEditorWidth] = useState(40); // percentage
  const containerRef = useRef<HTMLDivElement>(null);
  const isResizing = useRef(false);

  const isFlowchart = mermaidCode.trim().match(/^(graph|flowchart)\b/i);

  // 1. Initial parse setup
  useEffect(() => {
    const init = async () => {
      try {
        const data = await parseMermaidCode(INITIAL_CODE);
        setInitialState(INITIAL_CODE, data.layout || {}, data);
      } catch (err) {
        console.error("Initial parsing failed", err);
      }
    };
    init();
  }, [setInitialState]);

  // Sync theme setup class on document body
  useEffect(() => {
    document.body.classList.remove('light-theme', 'dark-theme');
    document.body.classList.add(`${theme}-theme`);
    localStorage.setItem('theme', theme);
  }, [theme]);

  // 2. Fetch User saved diagrams list
  const fetchDiagramsList = async (currentUser: any) => {
    try {
      const list = await getDiagrams(currentUser);
      setDiagrams(list);
    } catch (e) {
      console.error("Fetch saved diagrams failed", e);
    }
  };

  useEffect(() => {
    fetchDiagramsList(user);
  }, [user]);

  // Keyboard Shortcuts (Cmd+Z, Cmd+Shift+Z)
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      const isCmd = e.metaKey || e.ctrlKey;
      if (isCmd && e.key === 'z') {
        e.preventDefault();
        if (e.shiftKey) {
          redo();
        } else {
          undo();
        }
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [undo, redo]);

  // Static preview renderer for non-flowchart diagrams
  useEffect(() => {
    if (!isFlowchart && mermaidCode.trim()) {
      setStaticSvg(null);
      setStaticError(null);

      const renderStatic = async () => {
        try {
          mermaid.initialize({ startOnLoad: false, theme: theme === 'dark' ? 'dark' : 'default' });
          const tempId = `mermaid-static-preview-${Date.now()}`;
          const { svg } = await mermaid.render(tempId, mermaidCode);
          setStaticSvg(svg);
        } catch (err: any) {
          console.error("Static render failed:", err);
          setStaticError(err?.message || String(err));
        }
      };
      // Short delay to avoid rendering half-typed code blocks
      const t = setTimeout(renderStatic, 400);
      return () => clearTimeout(t);
    }
  }, [mermaidCode, isFlowchart, theme]);

  // Save changes to db automatically
  useEffect(() => {
    if (!mermaidCode || currentDiagId === 'default-diagram') return;

    const autoSave = setTimeout(() => {
      saveDiagram({
        id: currentDiagId,
        title: currentDiagTitle,
        mermaidCode,
        layout: JSON.stringify(layout)
      }, user).then(() => {
        fetchDiagramsList(user);
      });
    }, 800);

    return () => clearTimeout(autoSave);
  }, [mermaidCode, layout, currentDiagId, currentDiagTitle, user]);

  // 3. Code change handler
  const handleCodeChange = (newCode: string) => {
    setMermaidCode(newCode);

    if (parseTimeoutRef.current) {
      clearTimeout(parseTimeoutRef.current);
    }

    parseTimeoutRef.current = window.setTimeout(async () => {
      // Avoid parsing if the last modification was made in canvas
      if (useFlowStore.getState().lastEditSource === 'canvas') {
        return;
      }

      try {
        const parsed = await parseMermaidCode(newCode);
        setMermaidCode(newCode, parsed);
      } catch (err) {
        console.error("Code parse error", err);
      }
    }, 450);
  };

  // Toggle Theme
  const toggleTheme = () => {
    setTheme(prev => prev === 'dark' ? 'light' : 'dark');
  };

  // Palette Click to add shape in the center
  const handleShapeClick = (shapeType: string) => {
    addNode(shapeType, 200, 200);
  };

  // Trigger Dagre Layout compute
  const handleAutoLayout = () => {
    const computed = computeAutoLayout(nodes, edges, subgraphs, direction);
    setLayout(computed);
  };

  const handleExportPng = () => {
    if (!rfInstance) return;

    const currentNodes = rfInstance.getNodes();
    if (currentNodes.length === 0) return;

    // Save selection to restore after export
    const originalSelectedNodeId = useFlowStore.getState().selectedNodeId;
    const originalSelectedEdgeId = useFlowStore.getState().selectedEdgeId;

    // 1. Clear selection from store
    useFlowStore.getState().setSelectedElements(null, null);

    const viewport = rfInstance.getViewport();
    const bounds = getNodesBounds(currentNodes);
    
    const margin = 50;
    const w = bounds.width + margin * 2;
    const h = bounds.height + margin * 2;

    const flowEl = document.querySelector('.react-flow') as HTMLElement;
    const flowViewportEl = document.querySelector('.react-flow__viewport') as HTMLElement;
    if (!flowEl || !flowViewportEl) return;

    // 2. Add exporting class on root react-flow container and viewport
    flowEl.classList.add('exporting');
    flowViewportEl.classList.add('exporting');

    const EXCLUDE = [
      'react-flow__handle',
      'react-flow__minimap',
      'react-flow__controls',
      'react-flow__background',
      'react-flow__resize-control',
      'react-flow__attribution'
    ];

    // Wait a brief timeout to let DOM flush selection states before rendering
    setTimeout(() => {
      toPng(flowViewportEl, {
        width: w,
        height: h,
        pixelRatio: 3.5, // Super sharp high-resolution export
        backgroundColor: 'transparent',
        style: {
          width: `${w}px`,
          height: `${h}px`,
          transform: `translate(${-bounds.x + margin}px, ${-bounds.y + margin}px) scale(1)`,
          transformOrigin: 'top left'
        },
        filter: (el: any) => {
          if (!el || !el.classList) return true;
          return !EXCLUDE.some(c => el.classList.contains(c));
        }
      })
        .then((dataUrl: string) => {
          const link = document.createElement('a');
          link.download = `${currentDiagTitle.replace(/\s+/g, '_') || 'diagram'}.png`;
          link.href = dataUrl;
          link.click();
        })
        .catch((err: any) => {
          console.error('Export PNG failed', err);
          alert('Could not export to PNG.');
        })
        .finally(() => {
          // 4. Ensure cleanup occurs in finally block
          flowEl.classList.remove('exporting');
          flowViewportEl.classList.remove('exporting');
          rfInstance.setViewport(viewport);
          // Restore selection
          useFlowStore.getState().setSelectedElements(originalSelectedNodeId, originalSelectedEdgeId);
        });
    }, 50);
  };

  // Set flow direction (TB / LR)
  const handleDirectionChange = (newDir: string) => {
    setDirection(newDir);
  };

  // 6. User Diagram Document CRUD Actions
  const handleSelectDiagram = async (id: string) => {
    const diag = diagrams.find(d => d.id === id);
    if (!diag) return;

    setCurrentDiagId(diag.id);
    setCurrentDiagTitle(diag.title);
    
    let loadedLayout: LayoutMetadata = {};
    if (diag.layout) {
      try {
        loadedLayout = JSON.parse(diag.layout);
      } catch (e) {
        console.error(e);
      }
    }

    try {
      const parsed = await parseMermaidCode(diag.mermaidCode);
      if (Object.keys(loadedLayout).length > 0) {
        parsed.layout = loadedLayout;
      }
      setInitialState(diag.mermaidCode, parsed.layout || {}, parsed);
    } catch (err) {
      console.error("Select diagram parse failed", err);
    }
  };

  // New diagram document creation
  const handleNewDiagram = async () => {
    const newId = `diagram-${Date.now()}`;
    const newTitle = `Diagram #${diagrams.length + 1}`;
    
    setCurrentDiagId(newId);
    setCurrentDiagTitle(newTitle);

    try {
      const parsed = await parseMermaidCode(INITIAL_CODE);
      const computed = computeAutoLayout(parsed.nodes, parsed.edges, parsed.subgraphs, parsed.direction);
      setInitialState(INITIAL_CODE, computed, parsed);
      
      await saveDiagram({
        id: newId,
        title: newTitle,
        mermaidCode: INITIAL_CODE,
        layout: JSON.stringify(computed)
      }, user);
      fetchDiagramsList(user);
    } catch (err) {
      console.error("New diagram initialization failed", err);
    }
  };

  // Delete diagram document
  const handleDeleteDiagram = async (id: string) => {
    await deleteDiagram(id, user);
    fetchDiagramsList(user);

    if (currentDiagId === id) {
      handleNewDiagram();
    }
  };

  // Rename diagram document
  const handleRenameDiagram = async (id: string, newTitle: string) => {
    if (currentDiagId === id) {
      setCurrentDiagTitle(newTitle);
    }

    const diag = diagrams.find(d => d.id === id);
    if (diag) {
      const updated = { ...diag, title: newTitle };
      await saveDiagram(updated, user);
      fetchDiagramsList(user);
    }
  };

  // User SSO login success handler
  const handleLoginSuccess = (loggedInUser: any) => {
    setUser(loggedInUser);
  };

  const handleLogout = () => {
    if (isFirebaseEnabled && auth) {
      auth.signOut();
    }
    setUser(null);
  };

  // Split panel resize event handlers
  const startResize = (e: React.MouseEvent) => {
    e.preventDefault();
    isResizing.current = true;
    document.addEventListener('mousemove', onResize);
    document.addEventListener('mouseup', stopResize);
  };

  const onResize = (e: MouseEvent) => {
    if (!isResizing.current || !containerRef.current) return;
    const containerWidth = containerRef.current.getBoundingClientRect().width;
    const percentage = (e.clientX / containerWidth) * 100;
    
    if (percentage > 20 && percentage < 80) {
      setEditorWidth(percentage);
    }
  };

  const stopResize = () => {
    isResizing.current = false;
    document.removeEventListener('mousemove', onResize);
    document.removeEventListener('mouseup', stopResize);
  };

  return (
    <div className="app-container">
      {/* App Header bar */}
      <header className="app-header glass-panel">
        <div className="app-logo" onClick={() => window.location.reload()}>
          🧜‍♀️ Like mermaid
          <span style={{ fontSize: '9px', background: 'rgba(128,128,128,0.15)', padding: '2px 5px', borderRadius: '3px', color: 'var(--text-secondary)' }}>
            v2.0.0
          </span>
        </div>
        
        {/* Document Title input */}
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
          <input
            type="text"
            value={currentDiagTitle}
            onChange={(e) => handleRenameDiagram(currentDiagId, e.target.value)}
            style={{
              background: 'transparent',
              border: 'none',
              borderBottom: '1px solid transparent',
              color: 'var(--text-primary)',
              fontSize: '14px',
              fontFamily: 'Outfit, sans-serif',
              fontWeight: 600,
              padding: '2px 6px',
              textAlign: 'center',
              width: '180px',
              outline: 'none',
              transition: 'border-color 0.2s'
            }}
            onFocus={(e) => e.target.style.borderColor = 'var(--accent-primary)'}
            onBlur={(e) => e.target.style.borderColor = 'transparent'}
          />
        </div>

        <div className="header-actions">
          {/* Theme Switcher Toggle */}
          <button 
            onClick={toggleTheme} 
            className="btn btn-sm btn-icon" 
            title={theme === 'dark' ? 'Switch to Light Theme' : 'Switch to Dark Theme'}
          >
            {theme === 'dark' ? <Sun size={13} /> : <Moon size={13} />}
          </button>

          {/* Diagrams folder */}
          <button onClick={() => setIsListOpen(true)} className="btn btn-sm" title="View Saved Diagrams">
            <Folder size={13} />
            <span>Diagrams</span>
          </button>

          {/* User Signin / User identity badge */}
          {user ? (
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
              <div className="user-badge">
                <div className="user-avatar" style={{ backgroundImage: user.photoURL ? `url(${user.photoURL})` : undefined }} />
                <span>{user.displayName}</span>
              </div>
              <button onClick={handleLogout} className="btn btn-sm btn-icon" title="Log Out">
                <LogOut size={13} />
              </button>
            </div>
          ) : (
            <button onClick={() => setIsAuthOpen(true)} className="btn btn-sm btn-primary">
              <LogIn size={13} />
              Sign In
            </button>
          )}
        </div>
      </header>

      {/* Main split work space */}
      <main className="main-content" ref={containerRef}>
        {/* Left Side: Monaco Editor */}
        <div className="editor-panel" style={{ width: `${editorWidth}%` }}>
          <div className="editor-header">
            <span>💻 Mermaid Syntax Code</span>
            <span style={{ fontSize: '10px', color: 'var(--text-muted)' }}>
              Auto-syncs to canvas
            </span>
          </div>
          <CodeEditor value={mermaidCode} onChange={handleCodeChange} theme={theme} />
          
          {/* Draggable boundary split controller */}
          <div className="resize-handle" onMouseDown={startResize} />
        </div>

        {/* Right Side: Visual canvas with React Flow */}
        <div className="canvas-container" style={{ width: `${100 - editorWidth}%`, height: '100%', position: 'relative' }}>
          
          {/* Floating shapes menu palette */}
          <ShapesPalette onShapeClick={handleShapeClick} />

          {/* Floating actions toolbar */}
          <Toolbar
            direction={direction}
            onDirectionChange={handleDirectionChange}
            onAutoLayout={handleAutoLayout}
            mermaidCode={mermaidCode}
            onUndo={undo}
            onRedo={redo}
            canUndo={undoStack.length > 0}
            canRedo={redoStack.length > 0}
            onExportPng={handleExportPng}
          />

          {/* Fixed Right Properties Panel */}
          <PropertyPanel />

          {/* Visual editor canvas element */}
          <div style={{ width: '100%', height: '100%' }}>
            {isFlowchart ? (
              <ErrorBoundary>
                <VisualCanvas
                  theme={theme}
                  onInit={setRfInstance}
                />
              </ErrorBoundary>
            ) : (
              <div style={{
                width: '100%',
                height: '100%',
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
                justifyContent: 'center',
                overflow: 'auto',
                padding: '24px',
                background: 'var(--bg-primary)'
              }}>
                <div style={{
                  marginBottom: '16px',
                  fontSize: '11px',
                  color: 'var(--text-secondary)',
                  background: 'var(--bg-secondary)',
                  border: '1px solid var(--border-color)',
                  padding: '6px 12px',
                  borderRadius: '6px',
                  boxShadow: '0 4px 12px rgba(0,0,0,0.1)'
                }}>
                  ℹ️ Static preview rendering. Visual editing is only available for Flowcharts.
                </div>
                {staticError ? (
                  <div style={{ color: 'var(--text-danger)', fontSize: '11px', fontFamily: 'monospace', padding: '12px', background: 'rgba(239,68,68,0.1)', border: '1px solid rgba(239,68,68,0.2)', borderRadius: '6px' }}>
                    Syntax Error: {staticError}
                  </div>
                ) : staticSvg ? (
                  <div 
                    dangerouslySetInnerHTML={{ __html: staticSvg }} 
                    style={{ 
                      maxWidth: '100%', 
                      maxHeight: '100%', 
                      padding: '16px',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center'
                    }} 
                  />
                ) : (
                  <div style={{ color: 'var(--text-secondary)', fontSize: '11px' }}>
                    Loading preview...
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      </main>

      {/* Modals and Sliding Drawers */}
      <AuthModal 
        isOpen={isAuthOpen} 
        onClose={() => setIsAuthOpen(false)} 
        onLoginSuccess={handleLoginSuccess} 
      />

      <DiagramList
        isOpen={isListOpen}
        onClose={() => setIsListOpen(false)}
        diagrams={diagrams}
        currentDiagramId={currentDiagId}
        onSelectDiagram={handleSelectDiagram}
        onDeleteDiagram={handleDeleteDiagram}
        onNewDiagram={handleNewDiagram}
        onRenameDiagram={handleRenameDiagram}
      />
    </div>
  );
}
