import { initializeApp, type FirebaseApp } from 'firebase/app';
import { connectAuthEmulator, getAuth, type Auth } from 'firebase/auth';
import {
  collection,
  connectFirestoreEmulator,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  getFirestore,
  initializeFirestore,
  query,
  runTransaction,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  type Firestore,
} from 'firebase/firestore';
import { connectStorageEmulator, getStorage, type FirebaseStorage } from 'firebase/storage';

const env = import.meta.env;

export const USE_EMULATORS = env.VITE_USE_EMULATORS !== 'false';
const EMULATOR_HOST = env.VITE_EMULATOR_HOST || '127.0.0.1';

const config = {
  apiKey: env.VITE_FIREBASE_API_KEY || 'demo-folio-key',
  authDomain: env.VITE_FIREBASE_AUTH_DOMAIN || 'demo-folio.firebaseapp.com',
  projectId: env.VITE_FIREBASE_PROJECT_ID || 'demo-folio',
  storageBucket: env.VITE_FIREBASE_STORAGE_BUCKET || 'demo-folio.appspot.com',
  messagingSenderId: env.VITE_FIREBASE_MESSAGING_SENDER_ID || '000000000000',
  appId: env.VITE_FIREBASE_APP_ID || '1:000000000000:web:demo',
};

export const firebaseConfigured = USE_EMULATORS || Boolean(env.VITE_FIREBASE_API_KEY);

export const app: FirebaseApp = initializeApp(config);
export const auth: Auth = getAuth(app);

// Live page content is cached by Yjs + IndexedDB. Notebook metadata uses the
// default in-memory cache. Long polling is used against the emulator because
// the WebChannel listen stream can drop on local networks.
export const db: Firestore = USE_EMULATORS
  ? initializeFirestore(app, { experimentalForceLongPolling: true })
  : getFirestore(app);

export const storage: FirebaseStorage = getStorage(app);

if (import.meta.env.DEV) {
  // Debug handle for local diagnosis only. Never shipped in a production build.
  (window as unknown as Record<string, unknown>).__folio = {
    app,
    auth,
    db,
    storage,
    fs: { collection, deleteDoc, doc, getDoc, getDocs, query, runTransaction, serverTimestamp, setDoc, updateDoc, where },
  };
}

let emulatorsConnected = false;
if (USE_EMULATORS && !emulatorsConnected) {
  emulatorsConnected = true;
  connectAuthEmulator(auth, `http://${EMULATOR_HOST}:9099`, { disableWarnings: true });
  connectFirestoreEmulator(db, EMULATOR_HOST, 8080);
  connectStorageEmulator(storage, EMULATOR_HOST, 9199);
}
