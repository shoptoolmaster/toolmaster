// ============================================================================
// IMAGE LINK SERVICE  ->  Firebase Realtime Database
// ----------------------------------------------------------------------------
// This project does NOT upload files to Firebase Storage. Instead, the admin
// pastes a direct image URL (hosted anywhere — your own server, a CDN,
// imgur, etc.) and that URL string is stored here, in the Realtime Database,
// keyed by the Firestore document ID it belongs to. The <img> tags across
// the site then load the picture straight from that external link.
//
// Realtime Database layout:
//   /productImages/{productId}     -> ["https://...", "https://...", ...]
//   /categoryImages/{categoryId}   -> "https://..."
//   /brandLogos/{brandId}          -> "https://..."
//   /testimonialPhotos/{testimonialId} -> "https://..."
//   /siteImages                    -> { logo, favicon, banner }
//
// Every "getAll..." function below does a single bulk read of its node and
// returns a plain { id: value } map, matching the "fetch once, work in
// memory" pattern already used for products/categories elsewhere in this
// project — so list pages don't do one database call per row.
// ============================================================================
import { rtdb, dbRef, dbSet, dbGet, dbRemove, dbUpdate } from "../firebase/firebase-init.js";

async function readNode(path) {
  const snap = await dbGet(dbRef(rtdb, path));
  return snap.exists() ? snap.val() : {};
}

// ---------------- Product images (array of URLs per product) ----------------

export async function getAllProductImages() {
  return readNode("productImages");
}

export async function getProductImages(productId) {
  const snap = await dbGet(dbRef(rtdb, `productImages/${productId}`));
  return snap.exists() ? snap.val() : [];
}

export async function setProductImages(productId, urls) {
  return dbSet(dbRef(rtdb, `productImages/${productId}`), urls || []);
}

export async function deleteProductImages(productId) {
  return dbRemove(dbRef(rtdb, `productImages/${productId}`));
}

// ---------------- Category image (single URL per category) ----------------

export async function getAllCategoryImages() {
  return readNode("categoryImages");
}

export async function setCategoryImage(categoryId, url) {
  return dbSet(dbRef(rtdb, `categoryImages/${categoryId}`), url || "");
}

export async function deleteCategoryImage(categoryId) {
  return dbRemove(dbRef(rtdb, `categoryImages/${categoryId}`));
}

// ---------------- Brand logo (single URL per brand) ----------------

export async function getAllBrandLogos() {
  return readNode("brandLogos");
}

export async function setBrandLogo(brandId, url) {
  return dbSet(dbRef(rtdb, `brandLogos/${brandId}`), url || "");
}

export async function deleteBrandLogo(brandId) {
  return dbRemove(dbRef(rtdb, `brandLogos/${brandId}`));
}

// ---------------- Testimonial photo (single URL per testimonial) ----------------

export async function getAllTestimonialPhotos() {
  return readNode("testimonialPhotos");
}

export async function setTestimonialPhoto(testimonialId, url) {
  return dbSet(dbRef(rtdb, `testimonialPhotos/${testimonialId}`), url || "");
}

export async function deleteTestimonialPhoto(testimonialId) {
  return dbRemove(dbRef(rtdb, `testimonialPhotos/${testimonialId}`));
}

// ---------------- Site-wide images (logo / favicon / banner) ----------------

export async function getSiteImages() {
  return readNode("siteImages"); // { logo, favicon, banner }
}

export async function setSiteImages(partial) {
  return dbUpdate(dbRef(rtdb, "siteImages"), partial);
}

// ---------------- About page gallery (flat array of URLs, admin-managed) ----------------
// Displayed as a shuffled carousel on the About page — order doesn't matter
// here, so unlike product images there's no reordering/cover concept.

export async function getAboutGalleryImages() {
  const snap = await dbGet(dbRef(rtdb, "aboutGallery"));
  return snap.exists() ? snap.val() : [];
}

export async function setAboutGalleryImages(urls) {
  return dbSet(dbRef(rtdb, "aboutGallery"), urls || []);
}
