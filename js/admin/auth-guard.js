// ============================================================================
// ADMIN AUTH GUARD
// Import this at the top of every admin page controller (except login.js).
// Resolves with the Firebase user once confirmed signed in; otherwise
// redirects to login.html immediately.
// ============================================================================
import { auth, onAuthStateChanged, signOut } from "../firebase/firebase-init.js";

export function requireAdmin() {
  return new Promise((resolve) => {
    onAuthStateChanged(auth, (user) => {
      if (user) {
        resolve(user);
      } else {
        const returnTo = encodeURIComponent(window.location.pathname.split("/").pop());
        window.location.href = `login.html?redirect=${returnTo}`;
      }
    });
  });
}

export async function adminSignOut() {
  await signOut(auth);
  window.location.href = "login.html";
}
