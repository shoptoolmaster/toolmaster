import { auth, onAuthStateChanged, signInWithEmailAndPassword, sendPasswordResetEmail } from "../firebase/firebase-init.js";
import { toast } from "../utils/toast.js";
import { qs } from "../utils/helpers.js";

// If already signed in, skip straight to the dashboard (or wherever they came from).
onAuthStateChanged(auth, (user) => {
  if (user) {
    const redirect = qs("redirect") || "dashboard.html";
    window.location.href = redirect;
  }
});

document.getElementById("login-form").addEventListener("submit", async (e) => {
  e.preventDefault();
  const email = document.getElementById("login-email").value.trim();
  const password = document.getElementById("login-password").value;
  const btn = document.getElementById("login-submit");

  if (!email || !password) {
    toast.error("Enter your email and password");
    return;
  }

  btn.disabled = true;
  btn.innerHTML = `<span class="spinner"></span> Signing in...`;

  try {
    await signInWithEmailAndPassword(auth, email, password);
    // onAuthStateChanged above handles the redirect.
  } catch (err) {
    console.warn(err);
    const message = friendlyAuthError(err.code);
    toast.error(message);
    btn.disabled = false;
    btn.textContent = "Sign in";
  }
});

document.getElementById("forgot-password").addEventListener("click", async () => {
  const email = document.getElementById("login-email").value.trim();
  if (!email) {
    toast.error("Enter your email above first, then click Forgot password");
    return;
  }
  try {
    await sendPasswordResetEmail(auth, email);
    toast.success("Password reset email sent");
  } catch (err) {
    toast.error(friendlyAuthError(err.code));
  }
});

function friendlyAuthError(code) {
  switch (code) {
    case "auth/invalid-api-key":
    case "auth/api-key-not-valid":
      return "Firebase API key is invalid. Update js/firebase/firebase-config.js with the current web-app configuration.";
    case "auth/invalid-email": return "That email address doesn't look valid.";
    case "auth/user-not-found":
    case "auth/invalid-credential":
    case "auth/wrong-password": return "Incorrect email or password.";
    case "auth/too-many-requests": return "Too many attempts. Please wait and try again.";
    case "auth/operation-not-allowed": return "Email/password sign-in is not enabled in Firebase Authentication.";
    case "auth/network-request-failed": return "Couldn't reach Firebase. Check your connection and try again.";
    default: return "Couldn't sign in. Check your Firebase configuration and credentials.";
  }
}
