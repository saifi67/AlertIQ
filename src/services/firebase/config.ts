/**
 * AlertIQ CIRO — Firebase Configuration
 * Firebase JS SDK initialization for auth + firestore.
 */

import { initializeApp, getApps, getApp, FirebaseApp } from 'firebase/app';
import { getAuth, Auth } from 'firebase/auth';
import { getFirestore, Firestore } from 'firebase/firestore';

const firebaseConfig = {
  apiKey: 'PLACEHOLDER_FIREBASE_API_KEY',
  authDomain: 'alertiq-ciro.firebaseapp.com',
  projectId: 'alertiq-ciro',
  storageBucket: 'alertiq-ciro.firebasestorage.app',
  messagingSenderId: '000000000000',
  appId: '1:000000000000:web:placeholder',
  measurementId: 'G-PLACEHOLDER',
};

let app: FirebaseApp;
let auth: Auth;
let db: Firestore;

function initializeFirebase(): FirebaseApp {
  if (getApps().length === 0) {
    app = initializeApp(firebaseConfig);
  } else {
    app = getApp();
  }
  return app;
}

export function getFirebaseApp(): FirebaseApp {
  if (!app) {
    app = initializeFirebase();
  }
  return app;
}

export function getFirebaseAuth(): Auth {
  if (!auth) {
    auth = getAuth(getFirebaseApp());
  }
  return auth;
}

export function getFirebaseDb(): Firestore {
  if (!db) {
    db = getFirestore(getFirebaseApp());
  }
  return db;
}

// Initialize eagerly
initializeFirebase();

export { app, auth, db };
