import React, { useState } from 'react';
import { X, LogIn } from 'lucide-react';
import { auth, googleProvider, isFirebaseEnabled } from '../lib/firebase';
import { signInWithPopup, User } from 'firebase/auth';

interface AuthModalProps {
  isOpen: boolean;
  onClose: () => void;
  onLoginSuccess: (user: User | { uid: string; displayName: string; email: string; photoURL?: string }) => void;
}

export const AuthModal: React.FC<AuthModalProps> = ({ isOpen, onClose, onLoginSuccess }) => {
  const [localName, setLocalName] = useState('');
  const [error, setError] = useState('');

  if (!isOpen) return null;

  const handleGoogleSignIn = async () => {
    if (!isFirebaseEnabled || !auth || !googleProvider) {
      setError("Firebase credentials are not configured. Please use Local Dev Login below.");
      return;
    }

    try {
      const result = await signInWithPopup(auth, googleProvider);
      onLoginSuccess(result.user);
      onClose();
    } catch (err: any) {
      console.error("Google sign in failed", err);
      setError(err.message || "Authentication failed");
    }
  };

  const handleLocalSignIn = (e: React.FormEvent) => {
    e.preventDefault();
    if (!localName.trim()) {
      setError("Please enter a username.");
      return;
    }

    // Mock User Object
    const mockUser = {
      uid: `local-${Date.now()}`,
      displayName: localName.trim(),
      email: `${localName.trim().toLowerCase().replace(/\s+/g, '')}@example.com`
    };

    onLoginSuccess(mockUser);
    onClose();
  };

  return (
    <div className="modal-overlay">
      <div className="modal-content glass-panel-heavy">
        <div className="modal-header">
          <h3 className="modal-title">Sign In</h3>
          <button className="modal-close-btn" onClick={onClose}>
            <X size={18} />
          </button>
        </div>

        {error && (
          <div style={{ color: 'var(--accent-danger)', fontSize: '13px', textAlign: 'center', background: 'rgba(239,68,68,0.1)', padding: '8px', borderRadius: '6px', border: '1px solid rgba(239,68,68,0.2)' }}>
            {error}
          </div>
        )}

        <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
          {/* Google Sign In */}
          <button 
            onClick={handleGoogleSignIn} 
            className="btn auth-btn-google"
            style={{
              background: '#fff',
              color: '#1e293b',
              border: 'none',
              fontWeight: 600
            }}
          >
            <svg viewBox="0 0 24 24" width="18" height="18" xmlns="http://www.w3.org/2000/svg">
              <path d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" fill="#4285F4"/>
              <path d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" fill="#34A853"/>
              <path d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.06H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.94l2.85-2.22.81-.63z" fill="#FBBC05"/>
              <path d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.06l3.66 2.84c.87-2.6 3.3-4.52 6.16-4.52z" fill="#EA4335"/>
            </svg>
            Continue with Google
          </button>

          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', margin: '8px 0' }}>
            <div style={{ flex: 1, height: '1px', background: 'var(--border-color)' }} />
            <span style={{ fontSize: '11px', color: 'var(--text-muted)', textTransform: 'uppercase', fontWeight: 600 }}>Or Dev Login</span>
            <div style={{ flex: 1, height: '1px', background: 'var(--border-color)' }} />
          </div>

          {/* Local / Offline Sign In */}
          <form onSubmit={handleLocalSignIn} style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
              <label style={{ fontSize: '12px', color: 'var(--text-secondary)', fontWeight: 500 }}>Username</label>
              <input
                type="text"
                placeholder="Enter guest name..."
                value={localName}
                onChange={(e) => setLocalName(e.target.value)}
                style={{
                  background: 'rgba(0,0,0,0.2)',
                  border: '1px solid var(--border-color)',
                  borderRadius: '8px',
                  padding: '10px 14px',
                  color: '#fff',
                  outline: 'none',
                  fontSize: '14px',
                  transition: 'border-color 0.2s'
                }}
                onFocus={(e) => e.target.style.borderColor = 'var(--accent-primary)'}
                onBlur={(e) => e.target.style.borderColor = 'var(--border-color)'}
              />
            </div>
            <button type="submit" className="btn btn-primary" style={{ justifyContent: 'center', padding: '10px' }}>
              <LogIn size={16} />
              Start Local Editing
            </button>
          </form>
        </div>
      </div>
    </div>
  );
};
