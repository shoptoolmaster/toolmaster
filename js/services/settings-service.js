// ============================================================================
// SETTINGS SERVICE  ->  Firestore collection: "settings", doc: "general"
// Schema (Firestore doc): { companyName, phone, email, address,
//           social: {facebook, instagram, linkedin, twitter} }
// NOTE: `logo`, `favicon` and `bannerImage` are NOT stored in this Firestore
// document — they live in the Realtime Database under /siteImages (see
// image-link-service.js) and are merged back onto the returned settings
// object below, so existing callers (getSettings().logo, etc.) keep working.
// ============================================================================
import { db, doc, getDoc, setDoc, collection, addDoc, getDocs, query, orderBy, limit, serverTimestamp } from "../firebase/firebase-init.js";
import { getSiteImages, setSiteImages } from "./image-link-service.js";

const SETTINGS_DOC = "settings/general";

export async function getSettings() {
  const [d, images] = await Promise.all([getDoc(doc(db, SETTINGS_DOC)), getSiteImages()]);
  if (!d.exists() && !images) return null;
  return {
    ...(d.exists() ? d.data() : {}),
    logo: images.logo || "",
    favicon: images.favicon || "",
    faviconVersion: images.faviconVersion || "",
    bannerImage: images.banner || ""
  };
}

export async function saveSettings(data) {
  const { logo, favicon, bannerImage, ...rest } = data;
  const tasks = [setDoc(doc(db, SETTINGS_DOC), { ...rest, updatedAt: serverTimestamp() }, { merge: true })];
  const imagePatch = {};
  if (logo !== undefined) imagePatch.logo = logo;
  if (favicon !== undefined) {
    imagePatch.favicon = favicon;
    // Favicons are aggressively cached by browsers. Updating this revision
    // lets public pages request the newly saved image immediately.
    imagePatch.faviconVersion = Date.now();
  }
  if (bannerImage !== undefined) imagePatch.banner = bannerImage;
  if (Object.keys(imagePatch).length) tasks.push(setSiteImages(imagePatch));
  return Promise.all(tasks);
}

// ============================================================================
// ACTIVITY LOG  ->  Firestore collection: "activity"
// Schema: { message, actor, type, createdAt }
// ============================================================================
const ACTIVITY_COL = "activity";

export async function logActivity(message, actor = "admin", type = "info") {
  try {
    await addDoc(collection(db, ACTIVITY_COL), { message, actor, type, createdAt: serverTimestamp() });
  } catch (e) {
    console.warn("Activity log failed", e);
  }
}

export async function getRecentActivity(max = 30) {
  const snap = await getDocs(query(collection(db, ACTIVITY_COL), orderBy("createdAt", "desc"), limit(max)));
  return snap.docs.map((d) => ({ id: d.id, ...d.data() }));
}
