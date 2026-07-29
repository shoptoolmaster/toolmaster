// ============================================================================
// BRAND SERVICE  ->  Firestore collection: "brands"
// Schema (Firestore doc): { name, website, displayOrder, enabled, createdAt, updatedAt }
// NOTE: `logo` is NOT stored in this Firestore document — it lives in the
// Realtime Database (see image-link-service.js) and is merged back onto
// each brand object as `logo: string` below.
//
// NOTE ON SORTING: like categories, we avoid combining a Firestore where()
// with an orderBy() on a different field (that pairing needs a manually
// created composite index and throws without one) — we filter with `where`
// only and sort by displayOrder client-side instead.
// ============================================================================
import {
  db, collection, doc, getDoc, getDocs, addDoc, updateDoc, deleteDoc,
  query, where, serverTimestamp
} from "../firebase/firebase-init.js";
import {
  getAllBrandLogos, setBrandLogo, deleteBrandLogo,
  getAllTestimonialPhotos, setTestimonialPhoto, deleteTestimonialPhoto
} from "./image-link-service.js";

function sortByDisplayOrder(list) {
  return [...list].sort((a, b) => {
    const ao = a.displayOrder ?? Number.MAX_SAFE_INTEGER;
    const bo = b.displayOrder ?? Number.MAX_SAFE_INTEGER;
    return ao - bo;
  });
}

const BRAND_COL = "brands";

export async function getAllBrands({ onlyEnabled = false } = {}) {
  const q = onlyEnabled
    ? query(collection(db, BRAND_COL), where("enabled", "==", true))
    : collection(db, BRAND_COL);
  const [snap, logosMap] = await Promise.all([getDocs(q), getAllBrandLogos()]);
  const brands = snap.docs.map((d) => ({ id: d.id, ...d.data(), logo: logosMap[d.id] || "" }));
  return sortByDisplayOrder(brands);
}

export async function createBrand(data) {
  const { logo, ...rest } = data;
  const docRef = await addDoc(collection(db, BRAND_COL), { ...rest, createdAt: serverTimestamp(), updatedAt: serverTimestamp() });
  if (logo) await setBrandLogo(docRef.id, logo);
  return docRef;
}

export async function updateBrand(id, data) {
  const { logo, ...rest } = data;
  const tasks = [updateDoc(doc(db, BRAND_COL, id), { ...rest, updatedAt: serverTimestamp() })];
  if (logo !== undefined) tasks.push(setBrandLogo(id, logo));
  return Promise.all(tasks);
}

export async function deleteBrand(id) {
  await deleteBrandLogo(id);
  return deleteDoc(doc(db, BRAND_COL, id));
}

// ============================================================================
// TESTIMONIAL SERVICE  ->  Firestore collection: "testimonials"
// Schema (Firestore doc): { name, role, company, quote, rating, enabled, displayOrder, createdAt, updatedAt }
// NOTE: `photo` is NOT stored in this Firestore document — it lives in the
// Realtime Database and is merged back onto each testimonial object below.
// ============================================================================

const TESTIMONIAL_COL = "testimonials";

export async function getAllTestimonials({ onlyEnabled = false } = {}) {
  const q = onlyEnabled
    ? query(collection(db, TESTIMONIAL_COL), where("enabled", "==", true))
    : collection(db, TESTIMONIAL_COL);
  const [snap, photosMap] = await Promise.all([getDocs(q), getAllTestimonialPhotos()]);
  const testimonials = snap.docs.map((d) => ({ id: d.id, ...d.data(), photo: photosMap[d.id] || "" }));
  return sortByDisplayOrder(testimonials);
}

export async function createTestimonial(data) {
  const { photo, ...rest } = data;
  const docRef = await addDoc(collection(db, TESTIMONIAL_COL), { ...rest, createdAt: serverTimestamp(), updatedAt: serverTimestamp() });
  if (photo) await setTestimonialPhoto(docRef.id, photo);
  return docRef;
}

export async function updateTestimonial(id, data) {
  const { photo, ...rest } = data;
  const tasks = [updateDoc(doc(db, TESTIMONIAL_COL, id), { ...rest, updatedAt: serverTimestamp() })];
  if (photo !== undefined) tasks.push(setTestimonialPhoto(id, photo));
  return Promise.all(tasks);
}

export async function deleteTestimonial(id) {
  await deleteTestimonialPhoto(id);
  return deleteDoc(doc(db, TESTIMONIAL_COL, id));
}
