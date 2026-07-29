// ============================================================================
// FIREBASE CONFIGURATION
// ----------------------------------------------------------------------------
// 1. Go to https://console.firebase.google.com
// 2. Create (or open) your project.
// 3. Project settings -> General -> "Your apps" -> Web app -> copy the config.
// 4. Paste the values below, replacing every "YOUR_..." placeholder.
// 5. This project stores image LINKS (not files) in the Firebase Realtime
//    Database — Firebase Storage is not used anywhere. You still need the
//    databaseURL value below; see FIREBASE_SETUP.md for exactly where to
//    find it and how to create the Realtime Database.
// 6. Do NOT commit real production keys to a public repository if you can
//    avoid it — Firebase web config is not a secret the way a server key is
//    (it is restricted by Firebase Security Rules + authorized domains),
//    but keep this file out of public view if you'd rather be cautious.
// ============================================================================

export const firebaseConfig = {
  apiKey: "AIzaSyB_3oHxWqTTw2MMcuPAs45gWRCHPRWydrU",
  authDomain: "tool-master-b16a3.firebaseapp.com",
  databaseURL: "https://tool-master-b16a3-default-rtdb.firebaseio.com",
  projectId: "tool-master-b16a3",
  storageBucket: "tool-master-b16a3.firebasestorage.app",
  messagingSenderId: "531044891401",
  appId: "1:531044891401:web:fc9a6bc15b44503f2bb1d8",
  measurementId: "G-19JL3DRPKZ"
};

// ============================================================================
// EMAILJS CONFIGURATION
// ----------------------------------------------------------------------------
// 1. Create a free account at https://www.emailjs.com
// 2. Add an Email Service (Gmail, Outlook, etc.) -> copy the Service ID.
// 3. Create three Email Templates:
//      - one for the CUSTOMER order confirmation
//      - one for the BUSINESS new-order notification
//      - one for CONTACT form messages
//    Copy each Template ID.
// 4. Account -> General -> copy your Public Key.
// 5. Paste all four values below.
// ============================================================================

export const emailjsConfig = {
  PUBLIC_KEY: "jeSIcZo1xdnqaHDmO",
  SERVICE_ID: "service_xehzb65",
  CUSTOMER_TEMPLATE_ID: "template_ukq0i8j",
  BUSINESS_TEMPLATE_ID: "template_ukq0i8j",
  CONTACT_TEMPLATE_ID: "template_ukq0i8j"
};

// ============================================================================
// GENERAL APP SETTINGS
// ============================================================================
export const appConfig = {
  companyName: "ToolMaster",
  currency: "INR",
  currencySymbol: "\u20B9",
  orderNumberPrefix: "TW",
  // Business notification recipient (used as a fallback if not set in
  // Firestore /settings/general -> businessEmail)
  fallbackBusinessEmail: "orders@yourcompany.com"
};
