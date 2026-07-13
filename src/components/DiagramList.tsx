import React, { useState } from 'react';
import { X, Trash2, Edit, Plus, FolderOpen } from 'lucide-react';
import { DiagramDoc } from '../lib/firebase';

interface DiagramListProps {
  isOpen: boolean;
  onClose: () => void;
  diagrams: DiagramDoc[];
  currentDiagramId: string;
  onSelectDiagram: (id: string) => void;
  onDeleteDiagram: (id: string) => void;
  onNewDiagram: () => void;
  onRenameDiagram: (id: string, newTitle: string) => void;
}

export const DiagramList: React.FC<DiagramListProps> = ({
  isOpen,
  onClose,
  diagrams,
  currentDiagramId,
  onSelectDiagram,
  onDeleteDiagram,
  onNewDiagram,
  onRenameDiagram
}) => {
  const [editingId, setEditingId] = useState<string | null>(null);
  const [renameTitle, setRenameTitle] = useState('');

  if (!isOpen) return null;

  const startRename = (diagram: DiagramDoc, e: React.MouseEvent) => {
    e.stopPropagation();
    setEditingId(diagram.id);
    setRenameTitle(diagram.title);
  };

  const saveRename = (id: string) => {
    if (renameTitle.trim()) {
      onRenameDiagram(id, renameTitle.trim());
    }
    setEditingId(null);
  };

  const handleKeyDown = (id: string, e: React.KeyboardEvent) => {
    if (e.key === 'Enter') {
      saveRename(id);
    } else if (e.key === 'Escape') {
      setEditingId(null);
    }
  };

  return (
    <div className="diagram-list-panel glass-panel-heavy">
      <div className="diagram-list-header">
        <h3 style={{ display: 'flex', alignItems: 'center', gap: '8px', fontSize: '16px', fontWeight: 700, fontFamily: 'Outfit' }}>
          <FolderOpen size={16} className="text-accent" style={{ color: 'var(--accent-primary)' }} />
          Saved Diagrams
        </h3>
        <button className="modal-close-btn" onClick={onClose}>
          <X size={18} />
        </button>
      </div>

      <div style={{ padding: '16px', borderBottom: '1px solid var(--border-color)' }}>
        <button 
          onClick={() => {
            onNewDiagram();
            onClose();
          }} 
          className="btn btn-primary" 
          style={{ width: '100%', justifyContent: 'center', gap: '8px' }}
        >
          <Plus size={16} />
          Create New Diagram
        </button>
      </div>

      <div className="diagram-items-container">
        {diagrams.length === 0 ? (
          <div style={{ padding: '40px 20px', textAlign: 'center', color: 'var(--text-muted)', fontSize: '13px' }}>
            No saved diagrams found. Click above to create one!
          </div>
        ) : (
          diagrams.map((diag) => {
            const isEditing = editingId === diag.id;
            const isActive = currentDiagramId === diag.id;
            const formattedDate = new Date(diag.updatedAt).toLocaleDateString(undefined, {
              month: 'short',
              day: 'numeric',
              hour: '2-digit',
              minute: '2-digit'
            });

            return (
              <div 
                key={diag.id}
                onClick={() => {
                  if (!isEditing) {
                    onSelectDiagram(diag.id);
                    onClose();
                  }
                }}
                className={`diagram-item ${isActive ? 'diagram-item-active' : ''}`}
              >
                <div className="diagram-info">
                  {isEditing ? (
                    <input
                      type="text"
                      value={renameTitle}
                      onChange={(e) => setRenameTitle(e.target.value)}
                      onBlur={() => saveRename(diag.id)}
                      onKeyDown={(e) => handleKeyDown(diag.id, e)}
                      onClick={(e) => e.stopPropagation()}
                      style={{
                        background: 'rgba(0,0,0,0.3)',
                        border: '1px solid var(--accent-primary)',
                        borderRadius: '4px',
                        padding: '2px 6px',
                        color: '#fff',
                        outline: 'none',
                        fontSize: '13px',
                        width: '90%'
                      }}
                      autoFocus
                    />
                  ) : (
                    <>
                      <span className="diagram-name">{diag.title}</span>
                      <span className="diagram-date">{formattedDate}</span>
                    </>
                  )}
                </div>

                <div style={{ display: 'flex', gap: '4px', pointerEvents: 'auto' }}>
                  {!isEditing && (
                    <>
                      <button 
                        onClick={(e) => startRename(diag, e)} 
                        className="btn btn-sm btn-icon"
                        style={{ border: 'none', background: 'transparent' }}
                        title="Rename Diagram"
                      >
                        <Edit size={12} />
                      </button>
                      <button 
                        onClick={(e) => {
                          e.stopPropagation();
                          if (confirm('Are you sure you want to delete this diagram?')) {
                            onDeleteDiagram(diag.id);
                          }
                        }} 
                        className="btn btn-sm btn-icon"
                        style={{ border: 'none', background: 'transparent', color: 'var(--accent-danger)' }}
                        title="Delete Diagram"
                      >
                        <Trash2 size={12} />
                      </button>
                    </>
                  )}
                </div>
              </div>
            );
          })
        )}
      </div>
    </div>
  );
};
