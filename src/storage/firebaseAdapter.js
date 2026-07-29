/**
 * Cloud storage adapter backed by Firebase Firestore, so every POS
 * terminal/computer that opens the app reads and writes the same data.
 *
 * Enabled automatically when the VITE_FIREBASE_* environment variables
 * are present (see .env.example). Firestore's free "Spark" plan is more
 * than enough for a single pharmacy — its daily free quota is roughly
 * 50,000 reads / 20,000 writes / 1GB storage, at no cost.
 *
 * Data model: one Firestore document holds the app's entire JSON state,
 * so reads/writes stay simple and match the single-document shape the
 * app already uses via window.storage.
 */
import { initializeApp, getApps } from "firebase/app";
import { getFirestore, doc, getDoc, setDoc, deleteDoc, onSnapshot } from "firebase/firestore";

const firebaseConfig = {
  apiKey: import.meta.env.VITE_FIREBASE_API_KEY,
  authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN,
  projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID,
  storageBucket: import.meta.env.VITE_FIREBASE_STORAGE_BUCKET,
  messagingSenderId: import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID,
  appId: import.meta.env.VITE_FIREBASE_APP_ID,
};

export const isFirebaseConfigured = Boolean(firebaseConfig.apiKey && firebaseConfig.projectId);

const COLLECTION = "pharmacy_kv";
let dbInstance = null;

function getDb() {
  if (!dbInstance) {
    const app = getApps().length ? getApps()[0] : initializeApp(firebaseConfig);
    dbInstance = getFirestore(app);
  }
  return dbInstance;
}

function docRef(key, shared) {
  const id = shared ? `shared__${key}` : `personal__${key}`;
  return doc(getDb(), COLLECTION, id);
}

export function createFirebaseStorage() {
  return {
    async get(key, shared = false) {
      const snap = await getDoc(docRef(key, shared));
      if (!snap.exists()) return null;
      return { key, value: snap.data().value, shared: !!shared };
    },
    async set(key, value, shared = false) {
      await setDoc(docRef(key, shared), { value, updatedAt: Date.now() });
      return { key, value, shared: !!shared };
    },
    async delete(key, shared = false) {
      const snap = await getDoc(docRef(key, shared));
      const existed = snap.exists();
      await deleteDoc(docRef(key, shared));
      return { key, deleted: existed, shared: !!shared };
    },
    async list() {
      // Not used by this app (it only ever reads/writes one known key),
      // so this is left unimplemented to keep the adapter simple.
      return { keys: [], prefix: "", shared: false };
    },
    // Real-time push updates: whenever any terminal writes new data,
    // every other open terminal receives it automatically.
    subscribe(key, callback, shared = false) {
      const unsubscribe = onSnapshot(docRef(key, shared), (snap) => {
        if (!snap.exists()) return;
        const data = snap.data();
        callback({ key, value: data.value, shared: !!shared, updatedAt: data.updatedAt });
      });
      return unsubscribe;
    },
  };
}
