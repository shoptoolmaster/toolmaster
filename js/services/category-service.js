// ============================================================================
// CATEGORY SERVICE  ->  Firestore collection: "categories"
// Schema (Firestore doc):
// {
//   name, slug, description,
//   featured: boolean, enabled: boolean, displayOrder: number,
//   createdAt, updatedAt
// }
// NOTE: The category `image` is NOT stored in this Firestore document. It
// lives in the Realtime Database (see image-link-service.js) and is merged
// onto each category object as `image: string` below, so every page that
// reads `category.image` keeps working exactly as before.
//
// NOTE ON SORTING: We deliberately do NOT combine a Firestore `where()` with
// an `orderBy()` on a different field (e.g. where("enabled") + orderBy
// ("displayOrder")) — Firestore requires a manually-created composite index
// for that combination, and without it the query throws instead of just
// returning results, which is confusing on a fresh project. Categories are
// few enough that we fetch them with `where` only (or no filter at all) and
// sort by displayOrder client-side. This also means a category added
// directly from the Firebase console — which won't have a displayOrder
// field — still shows up (sorted to the end) instead of silently vanishing.
// ============================================================================
import {
  db, collection, doc, getDoc, getDocs, addDoc, updateDoc, deleteDoc,
  query, where, serverTimestamp, writeBatch
} from "../firebase/firebase-init.js";
import { getAllCategoryImages, setCategoryImage, deleteCategoryImage } from "./image-link-service.js";

const COL = "categories";

function attachImage(category, imagesMap) {
  return { ...category, image: imagesMap[category.id] || "" };
}

function sortByDisplayOrder(categories) {
  return [...categories].sort((a, b) => {
    const ao = a.displayOrder ?? Number.MAX_SAFE_INTEGER;
    const bo = b.displayOrder ?? Number.MAX_SAFE_INTEGER;
    if (ao !== bo) return ao - bo;
    return (a.name || "").localeCompare(b.name || "");
  });
}

export async function getAllCategories({ onlyEnabled = false } = {}) {
  const q = onlyEnabled
    ? query(collection(db, COL), where("enabled", "==", true))
    : collection(db, COL);
  const [snap, imagesMap] = await Promise.all([getDocs(q), getAllCategoryImages()]);
  const categories = snap.docs.map((d) => attachImage({ id: d.id, ...d.data() }, imagesMap));
  return sortByDisplayOrder(categories);
}

export async function getCategoryBySlug(slug) {
  const snap = await getDocs(query(collection(db, COL), where("slug", "==", slug)));
  if (snap.empty) return null;
  const d = snap.docs[0];
  const imagesMap = await getAllCategoryImages();
  return attachImage({ id: d.id, ...d.data() }, imagesMap);
}

export async function getCategoryById(id) {
  const d = await getDoc(doc(db, COL, id));
  if (!d.exists()) return null;
  const imagesMap = await getAllCategoryImages();
  return attachImage({ id: d.id, ...d.data() }, imagesMap);
}

/**
 * Creates a category. `data.image` (a pasted URL) is pulled out and written
 * to the Realtime Database under the new document's ID; everything else
 * goes to Firestore as usual.
 */
export async function createCategory(data) {
  const { image, ...rest } = data;
  const docRef = await addDoc(collection(db, COL), {
    ...rest,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp()
  });
  if (image) await setCategoryImage(docRef.id, image);
  return docRef;
}

export async function updateCategory(id, data) {
  const { image, ...rest } = data;
  const tasks = [updateDoc(doc(db, COL, id), { ...rest, updatedAt: serverTimestamp() })];
  if (image !== undefined) tasks.push(setCategoryImage(id, image));
  return Promise.all(tasks);
}

export async function deleteCategory(id) {
  await deleteCategoryImage(id);
  return deleteDoc(doc(db, COL, id));
}

/** Persist a new relative display order for a set of category IDs (drag & drop reorder). */
export async function reorderCategories(orderedIds) {
  const batch = writeBatch(db);
  orderedIds.forEach((id, index) => {
    batch.update(doc(db, COL, id), { displayOrder: index, updatedAt: serverTimestamp() });
  });
  return batch.commit();
}
