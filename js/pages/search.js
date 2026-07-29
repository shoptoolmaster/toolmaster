import { initPageShell } from "../components/page-shell.js";
import { getAllProducts, searchProducts, filterAndSortProducts } from "../services/product-service.js";
import { productCardHTML, skeletonCards } from "../components/cards.js";
import { qs, escapeHtml } from "../utils/helpers.js";

initPageShell();

const grid = document.getElementById("results-grid");
grid.innerHTML = skeletonCards(6);

const input = document.getElementById("search-page-input");
const initialQuery = qs("q") || "";
input.value = initialQuery;
document.getElementById("search-title").textContent = initialQuery ? `Results for "${initialQuery}"` : "All products";

let allProducts = [];
let sort = "newest";

async function init() {
  try {
    allProducts = await getAllProducts();
    render();
  } catch (e) {
    grid.innerHTML = `<div class="empty-state" style="grid-column:1/-1"><h3>Couldn't load products</h3><p>Check your Firebase configuration.</p></div>`;
  }
}

function render() {
  const term = input.value.trim();
  const matched = searchProducts(allProducts, term);
  const sorted = filterAndSortProducts(matched, { sort });
  document.getElementById("result-count").textContent = `${sorted.length} product${sorted.length === 1 ? "" : "s"} found`;
  grid.innerHTML = sorted.length
    ? sorted.map(productCardHTML).join("")
    : `<div class="empty-state" style="grid-column:1/-1"><h3>No products match "${escapeHtml(term)}"</h3><p>Try a different keyword, SKU or brand.</p></div>`;
  import("../utils/helpers.js").then((m) => m.initScrollReveal());
}

let debounceTimer;
input.addEventListener("input", () => {
  clearTimeout(debounceTimer);
  debounceTimer = setTimeout(() => {
    const url = new URL(window.location);
    url.searchParams.set("q", input.value.trim());
    window.history.replaceState({}, "", url);
    document.getElementById("search-title").textContent = input.value.trim() ? `Results for "${input.value.trim()}"` : "All products";
    render();
  }, 200);
});

document.getElementById("sort-select").addEventListener("change", (e) => { sort = e.target.value; render(); });

init();
