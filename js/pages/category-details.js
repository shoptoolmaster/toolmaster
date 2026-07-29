import { initPageShell } from "../components/page-shell.js";
import { getCategoryBySlug } from "../services/category-service.js";
import { getProductsByCategory, filterAndSortProducts } from "../services/product-service.js";
import { productCardHTML, skeletonCards } from "../components/cards.js";
import { qs, escapeHtml } from "../utils/helpers.js";

initPageShell("categories.html");

const slug = qs("slug");
const grid = document.getElementById("products-grid");
grid.innerHTML = skeletonCards(6);

let allProducts = [];
const state = { brand: null, inStockOnly: false, featuredOnly: false, minPrice: null, maxPrice: null, sort: "newest" };

async function init() {
  if (!slug) {
    document.getElementById("category-title").textContent = "Category not found";
    grid.innerHTML = `<div class="empty-state" style="grid-column:1/-1"><h3>No category specified</h3></div>`;
    return;
  }
  try {
    const category = await getCategoryBySlug(slug);
    if (!category) {
      document.getElementById("category-title").textContent = "Category not found";
      grid.innerHTML = `<div class="empty-state" style="grid-column:1/-1"><h3>This category doesn't exist</h3><p><a href="categories.html">Back to categories</a></p></div>`;
      return;
    }
    document.title = `${category.name} — ToolMaster`;
    document.getElementById("category-title").textContent = category.name;
    document.getElementById("crumb-category").textContent = category.name;

    allProducts = await getProductsByCategory(category.id);
    buildBrandFilters(allProducts);
    render();
  } catch (e) {
    grid.innerHTML = `<div class="empty-state" style="grid-column:1/-1"><h3>Couldn't load this category</h3><p>Check your Firebase configuration.</p></div>`;
  }
}

function buildBrandFilters(products) {
  const brands = [...new Set(products.map((p) => p.brand).filter(Boolean))];
  const wrap = document.getElementById("brand-filters");
  if (!brands.length) { wrap.innerHTML = `<span class="text-tertiary" style="font-size:13px">No brands yet</span>`; return; }
  wrap.innerHTML = brands.map((b) => `
    <label class="filter-option"><span><input type="radio" name="brand" value="${escapeHtml(b)}"> ${escapeHtml(b)}</span></label>
  `).join("");
  wrap.addEventListener("change", (e) => { state.brand = e.target.value; render(); });
}

function render() {
  const filtered = filterAndSortProducts(allProducts, state);
  document.getElementById("result-count").textContent = `${filtered.length} product${filtered.length === 1 ? "" : "s"}`;
  grid.innerHTML = filtered.length
    ? filtered.map(productCardHTML).join("")
    : `<div class="empty-state" style="grid-column:1/-1"><h3>No products match these filters</h3><p>Try clearing a filter.</p></div>`;
  import("../utils/helpers.js").then((m) => m.initScrollReveal());
}

document.getElementById("filter-instock").addEventListener("change", (e) => { state.inStockOnly = e.target.checked; render(); });
document.getElementById("filter-featured").addEventListener("change", (e) => { state.featuredOnly = e.target.checked; render(); });
document.getElementById("filter-min-price").addEventListener("input", (e) => { state.minPrice = e.target.value ? Number(e.target.value) : null; render(); });
document.getElementById("filter-max-price").addEventListener("input", (e) => { state.maxPrice = e.target.value ? Number(e.target.value) : null; render(); });
document.getElementById("sort-select").addEventListener("change", (e) => { state.sort = e.target.value; render(); });
document.getElementById("clear-filters").addEventListener("click", () => {
  state.brand = null; state.inStockOnly = false; state.featuredOnly = false; state.minPrice = null; state.maxPrice = null;
  document.querySelectorAll('#brand-filters input').forEach((i) => (i.checked = false));
  document.getElementById("filter-instock").checked = false;
  document.getElementById("filter-featured").checked = false;
  document.getElementById("filter-min-price").value = "";
  document.getElementById("filter-max-price").value = "";
  render();
});

document.getElementById("open-filters").addEventListener("click", () => {
  document.getElementById("filters-panel").classList.add("is-open");
  document.getElementById("close-filters").style.display = "inline-flex";
});
document.getElementById("close-filters").addEventListener("click", () => document.getElementById("filters-panel").classList.remove("is-open"));

init();
