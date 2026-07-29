// ============================================================================
// HOME PAGE CONTROLLER
// ============================================================================
import { initPageShell } from "../components/page-shell.js";
import { getAllCategories } from "../services/category-service.js";
import { getFeaturedProducts, getLatestProducts, getAllProducts } from "../services/product-service.js";
import { getAllBrands, getAllTestimonials } from "../services/catalog-extras-service.js";
import { getSettings } from "../services/settings-service.js";
import { categoryCardHTML, productCardHTML, skeletonCards } from "../components/cards.js";
import { escapeHtml } from "../utils/helpers.js";

initPageShell("index.html");

const heroInput = document.getElementById("hero-search-input");
heroInput?.addEventListener("keydown", (e) => {
  if (e.key === "Enter" && heroInput.value.trim()) {
    window.location.href = `search.html?q=${encodeURIComponent(heroInput.value.trim())}`;
  }
});

document.getElementById("categories-grid").innerHTML = skeletonCards(4);
document.getElementById("featured-grid").innerHTML = skeletonCards(4);
document.getElementById("latest-grid").innerHTML = skeletonCards(4);

loadCategories();
loadProducts();
loadBrandsAndTestimonials();
loadBanner();

async function loadBanner() {
  try {
    const settings = await getSettings();
    const url = settings?.bannerImage;
    if (!url) return; // section stays hidden if no banner has been set
    document.getElementById("promo-banner-img").src = url;
    document.getElementById("promo-banner-section").style.display = "block";
  } catch (e) {
    // Banner is a nice-to-have — fail silently rather than showing an error toast.
  }
}

let categoryCount = 0;

async function loadCategories() {
  const grid = document.getElementById("categories-grid");
  try {
    const enabled = await getAllCategories({ onlyEnabled: true });
    categoryCount = enabled.length;
    const featured = enabled.filter((c) => c.featured);
    const list = (featured.length ? featured : enabled).slice(0, 4);
    grid.innerHTML = list.length
      ? list.map(categoryCardHTML).join("")
      : emptyState("No categories yet", "Add categories from the admin dashboard to populate this section.");
    updateStat(1, categoryCount, "Categories covered");
    updateStripStat(1, categoryCount);
  } catch (e) {
    grid.innerHTML = emptyState("Couldn't load categories", "Check your Firebase configuration.");
  }
}

async function loadProducts() {
  const featuredGrid = document.getElementById("featured-grid");
  const latestGrid = document.getElementById("latest-grid");
  try {
    const [featured, latest, all] = await Promise.all([
      getFeaturedProducts(4),
      getLatestProducts(4),
      getAllProducts()
    ]);
    featuredGrid.innerHTML = featured.length ? featured.map(productCardHTML).join("") : emptyState("No featured products yet", "Mark products as Featured in the admin dashboard.");
    latestGrid.innerHTML = latest.length ? latest.map(productCardHTML).join("") : emptyState("Catalog is empty", "Add your first product from the admin dashboard.");

    const brandCount = new Set(all.map((p) => p.brand).filter(Boolean)).size;
    updateStat(0, all.length, "Product SKUs");
    updateStat(2, brandCount, "Brands stocked");
    updateStat(3, "24/7", "Requests accepted");
    updateStripStat(0, all.length);
    updateStripStat(2, brandCount);
    requestAnimationFrame(() => import("../utils/helpers.js").then((m) => m.initScrollReveal()));
  } catch (e) {
    featuredGrid.innerHTML = emptyState("Couldn't load products", "Check your Firebase configuration.");
    latestGrid.innerHTML = "";
  }
}

function updateStripStat(index, value) {
  const strip = document.getElementById("stats-strip");
  const cell = strip?.children[index]?.querySelector("b");
  if (cell) cell.textContent = value;
}

async function loadBrandsAndTestimonials() {
  try {
    const brands = await getAllBrands({ onlyEnabled: true });
    document.getElementById("brands-strip").innerHTML = brands.length
      ? brands.map((b) => `<img src="${b.logo}" alt="${escapeHtml(b.name)}" title="${escapeHtml(b.name)}">`).join("")
      : `<span class="text-tertiary">Brand logos will appear here once added in the admin dashboard.</span>`;
  } catch { /* silent - optional section */ }

  try {
    const testimonials = await getAllTestimonials({ onlyEnabled: true });
    document.getElementById("testimonials-grid").innerHTML = testimonials.length
      ? testimonials.map((t) => `
        <div class="card testimonial-card reveal">
          <p class="testimonial-quote">"${escapeHtml(t.quote)}"</p>
          <div class="testimonial-person">
            <img src="${t.photo || ""}" alt="">
            <div><b>${escapeHtml(t.name)}</b><span>${escapeHtml(t.role || "")}${t.company ? ", " + escapeHtml(t.company) : ""}</span></div>
          </div>
        </div>`).join("")
      : emptyState("No testimonials yet", "");
  } catch { /* silent - optional section */ }
}

function updateStat(index, value, label) {
  const wrap = document.getElementById("hero-stats");
  if (!wrap || !wrap.children[index]) return;
  wrap.children[index].outerHTML = `<div class="hero-stat"><b>${value}</b><span>${label}</span></div>`;
}

function emptyState(title, sub) {
  return `<div class="empty-state" style="grid-column:1/-1">
    <svg width="40" height="40" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5"><rect x="3" y="3" width="18" height="18" rx="2"/><path d="M3 9h18M9 21V9"/></svg>
    <h3>${title}</h3><p>${sub}</p>
  </div>`;
}
