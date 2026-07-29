// ============================================================================
// FIREBASE INITIALIZATION
// Imports the Firebase SDK from the official CDN (no bundler / npm required)
// and initializes the services used throughout the app.
//
// NOTE: This project does NOT use Firebase Storage. Product/category/brand/
// testimonial/site images are plain external URLs (pasted by the admin) —
// those links are stored in the Realtime Database and images are loaded
// directly from wherever they're hosted (e.g. a CDN, imgur, your own server).
// ============================================================================

import { initializeApp } from "https://www.gstatic.com/firebasejs/10.13.0/firebase-app.js";
import {
  getAuth, onAuthStateChanged, signInWithEmailAndPassword, signOut,
  sendPasswordResetEmail
} from "https://www.gstatic.com/firebasejs/10.13.0/firebase-auth.js";
import {
  getFirestore, collection, doc, getDoc, getDocs, addDoc, setDoc, updateDoc,
  deleteDoc, query, where, orderBy, limit, startAfter, onSnapshot, serverTimestamp,
  Timestamp, writeBatch, increment
} from "https://www.gstatic.com/firebasejs/10.13.0/firebase-firestore.js";
import {
  getDatabase, ref as dbRef, set as dbSet, get as dbGet, remove as dbRemove,
  update as dbUpdate
} from "https://www.gstatic.com/firebasejs/10.13.0/firebase-database.js";

import { firebaseConfig } from "./firebase-config.js";

const app = initializeApp(firebaseConfig);

export const auth = getAuth(app);
export const db = getFirestore(app);
export const rtdb = getDatabase(app);

// Re-export the Firestore/Auth/Realtime Database helpers so every other
// module can import everything from this single file.
export {
  onAuthStateChanged, signInWithEmailAndPassword, signOut, sendPasswordResetEmail,
  collection, doc, getDoc, getDocs, addDoc, setDoc, updateDoc, deleteDoc,
  query, where, orderBy, limit, startAfter, onSnapshot, serverTimestamp, Timestamp,
  writeBatch, increment,
  dbRef, dbSet, dbGet, dbRemove, dbUpdate
};

/**
 * Checks whether Firebase has been configured with real (non-placeholder)
 * credentials, so we can show a friendly setup notice instead of cryptic
 * Firebase errors on a fresh clone of the project.
 */
export function isFirebaseConfigured() {
  return firebaseConfig.apiKey && !firebaseConfig.apiKey.startsWith("YOUR_");
}
