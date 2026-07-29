// ============================================================================
// PRODUCT SERVICE  ->  Firestore collection: "products"
// Schema (Firestore doc):
// {
//   name, categoryId, categoryName, brand, sku, modelNumber,
//   description, features: [string], specifications: [{label, value}],
//   applications: [string], price, discountPrice, inStock: boolean,
//   featured: boolean, tags: [string], seoTitle, seoDescription,
//   createdAt, updatedAt
// }
// NOTE: Image URLs are NOT stored in this Firestore document. They live in
// the Realtime Database (see image-link-service.js) and are merged onto each
// product object as `images: [string]` by the functions below, so every page
// that reads `product.images` keeps working exactly as before.
// ============================================================================
import {
  db, collection, doc, getDoc, getDocs, addDoc, updateDoc, deleteDoc,
  query, where, orderBy, limit as fsLimit, serverTimestamp
} from "../firebase/firebase-init.js";
import {
  getAllProductImages, getProductImages, setProductImages, deleteProductImages
} from "./image-link-service.js";

const COL = "products";

function attachImages(product, imagesMap) {
  return { ...product, images: imagesMap[product.id] || [] };
}

export async function getAllProducts() {
  const [snap, imagesMap] = await Promise.all([
    getDocs(query(collection(db, COL), orderBy("createdAt", "desc"))),
    getAllProductImages()
  ]);
  return snap.docs.map((d) => attachImages({ id: d.id, ...d.data() }, imagesMap));
}

export async function getProductById(id) {
  const [d, images] = await Promise.all([getDoc(doc(db, COL, id)), getProductImages(id)]);
  return d.exists() ? { id: d.id, ...d.data(), images } : null;
}

export async function getProductsByCategory(categoryId) {
  const [snap, imagesMap] = await Promise.all([
    getDocs(query(collection(db, COL), where("categoryId", "==", categoryId))),
    getAllProductImages()
  ]);
  return snap.docs.map((d) => attachImages({ id: d.id, ...d.data() }, imagesMap));
}

export async function getFeaturedProducts(max = 8) {
  const [snap, imagesMap] = await Promise.all([
    getDocs(query(collection(db, COL), where("featured", "==", true), fsLimit(max))),
    getAllProductImages()
  ]);
  return snap.docs.map((d) => attachImages({ id: d.id, ...d.data() }, imagesMap));
}

export async function getLatestProducts(max = 8) {
  const [snap, imagesMap] = await Promise.all([
    getDocs(query(collection(db, COL), orderBy("createdAt", "desc"), fsLimit(max))),
    getAllProductImages()
  ]);
  return snap.docs.map((d) => attachImages({ id: d.id, ...d.data() }, imagesMap));
}

/**
 * Creates a product. `data.images` (array of pasted URLs) is pulled out and
 * written to the Realtime Database under the new document's ID; everything
 * else goes to Firestore as usual.
 */
export async function createProduct(data) {
  const { images, ...rest } = data;
  const docRef = await addDoc(collection(db, COL), {
    ...rest,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp()
  });
  if (images) await setProductImages(docRef.id, images);
  return docRef;
}

export async function updateProduct(id, data) {
  const { images, ...rest } = data;
  const tasks = [updateDoc(doc(db, COL, id), { ...rest, updatedAt: serverTimestamp() })];
  if (images !== undefined) tasks.push(setProductImages(id, images));
  return Promise.all(tasks);
}

/** Deletes the Firestore document AND its image links in the Realtime Database. */
export async function deleteProduct(product) {
  await deleteProductImages(product.id);
  return deleteDoc(doc(db, COL, product.id));
}

/**
 * Client-side search across name / description / brand / sku / modelNumber / category.
 * Firestore doesn't do full-text search natively, so for a catalog of this size
 * we fetch once and filter in memory (fast, no extra infra required).
 */
export function searchProducts(products, queryStr) {
  const q = queryStr.trim().toLowerCase();
  if (!q) return products;
  return products.filter((p) => {
    const haystack = [p.name, p.description, p.brand, p.sku, p.modelNumber, p.categoryName]
      .filter(Boolean)
      .join(" ")
      .toLowerCase();
    return haystack.includes(q);
  });
}

export function filterAndSortProducts(products, { categoryId, brand, minPrice, maxPrice, inStockOnly, featuredOnly, sort } = {}) {
  let list = [...products];
  if (categoryId) list = list.filter((p) => p.categoryId === categoryId);
  if (brand) list = list.filter((p) => p.brand === brand);
  if (minPrice != null) list = list.filter((p) => (p.discountPrice || p.price) >= minPrice);
  if (maxPrice != null) list = list.filter((p) => (p.discountPrice || p.price) <= maxPrice);
  if (inStockOnly) list = list.filter((p) => p.inStock);
  if (featuredOnly) list = list.filter((p) => p.featured);

  switch (sort) {
    case "price-asc": list.sort((a, b) => (a.discountPrice || a.price) - (b.discountPrice || b.price)); break;
    case "price-desc": list.sort((a, b) => (b.discountPrice || b.price) - (a.discountPrice || a.price)); break;
    case "az": list.sort((a, b) => a.name.localeCompare(b.name)); break;
    case "za": list.sort((a, b) => b.name.localeCompare(a.name)); break;
    case "oldest": list.sort((a, b) => (a.createdAt?.seconds || 0) - (b.createdAt?.seconds || 0)); break;
    case "newest":
    default: list.sort((a, b) => (b.createdAt?.seconds || 0) - (a.createdAt?.seconds || 0));
  }
  return list;
}
