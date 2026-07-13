import { initializeApp, getApps, getApp } from 'firebase/app';
import { getAuth, GoogleAuthProvider, User } from 'firebase/auth';
import { getFirestore } from 'firebase/firestore';

// Default config placeholder. In a production app, these would be populated
// or loaded from an environment file.
const firebaseConfig = {
  apiKey: "PLACEHOLDER",
  authDomain: "PLACEHOLDER",
  projectId: "PLACEHOLDER",
  storageBucket: "PLACEHOLDER",
  messagingSenderId: "PLACEHOLDER",
  appId: "PLACEHOLDER"
};

let app;
let auth: any = null;
let db: any = null;
let googleProvider: any = null;
let isFirebaseEnabled = false;

// Check if credentials are configured (not placeholders)
if (firebaseConfig.apiKey && firebaseConfig.apiKey !== "PLACEHOLDER") {
  try {
    app = getApps().length === 0 ? initializeApp(firebaseConfig) : getApp();
    auth = getAuth(app);
    db = getFirestore(app);
    googleProvider = new GoogleAuthProvider();
    isFirebaseEnabled = true;
    console.log("[Firebase] Initialized successfully");
  } catch (error) {
    console.error("[Firebase] Initialization error, falling back to LocalStorage:", error);
  }
} else {
  console.log("[Firebase] Configuration not provided, running in Local-First mode.");
}

export { auth, db, googleProvider, isFirebaseEnabled };

// Standardized structure for diagram data
export interface DiagramDoc {
  id: string;
  title: string;
  mermaidCode: string;
  layout?: string; // stringified JSON
  updatedAt: number;
  userId?: string;
}

// Local Storage Helper
const LOCAL_STORAGE_KEY = 'mermaid_editor_diagrams';

function getLocalDiagrams(): DiagramDoc[] {
  try {
    const raw = localStorage.getItem(LOCAL_STORAGE_KEY);
    return raw ? JSON.parse(raw) : [];
  } catch (e) {
    console.error("Local storage read error", e);
    return [];
  }
}

function saveLocalDiagrams(diagrams: DiagramDoc[]) {
  try {
    localStorage.setItem(LOCAL_STORAGE_KEY, JSON.stringify(diagrams));
  } catch (e) {
    console.error("Local storage write error", e);
  }
}

// Global API that switches between Cloud and Local Storage
export async function saveDiagram(doc: Omit<DiagramDoc, 'updatedAt'>, user: User | null): Promise<DiagramDoc> {
  const completeDoc: DiagramDoc = {
    ...doc,
    updatedAt: Date.now(),
    userId: user?.uid || 'local'
  };

  // If Firebase is configured and user is logged in, save to Firestore
  if (isFirebaseEnabled && db && user) {
    const { doc: firestoreDoc, setDoc } = await import('firebase/firestore');
    const docRef = firestoreDoc(db, 'diagrams', completeDoc.id);
    await setDoc(docRef, completeDoc);
    return completeDoc;
  }

  // Fallback to local storage
  const list = getLocalDiagrams();
  const idx = list.findIndex(d => d.id === completeDoc.id);
  if (idx !== -1) {
    list[idx] = completeDoc;
  } else {
    list.push(completeDoc);
  }
  saveLocalDiagrams(list);
  return completeDoc;
}

export async function getDiagrams(user: User | null): Promise<DiagramDoc[]> {
  if (isFirebaseEnabled && db && user) {
    const { collection, query, where, getDocs, orderBy } = await import('firebase/firestore');
    const q = query(
      collection(db, 'diagrams'),
      where('userId', '==', user.uid),
      orderBy('updatedAt', 'desc')
    );
    try {
      const snapshot = await getDocs(q);
      const list: DiagramDoc[] = [];
      snapshot.forEach(docSnap => {
        list.push(docSnap.data() as DiagramDoc);
      });
      return list;
    } catch (e) {
      console.warn("Firestore fetch error, falling back to local:", e);
    }
  }

  // Fallback to local storage (filter if needed, or return all local)
  return getLocalDiagrams().sort((a, b) => b.updatedAt - a.updatedAt);
}

export async function deleteDiagram(id: string, user: User | null): Promise<void> {
  if (isFirebaseEnabled && db && user) {
    const { doc, deleteDoc } = await import('firebase/firestore');
    const docRef = doc(db, 'diagrams', id);
    await deleteDoc(docRef);
    return;
  }

  const list = getLocalDiagrams();
  const filtered = list.filter(d => d.id !== id);
  saveLocalDiagrams(filtered);
}
