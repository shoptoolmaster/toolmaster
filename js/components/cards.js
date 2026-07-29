// ============================================================================
// CARD RENDERERS
// ============================================================================
import { formatCurrency, escapeHtml } from "../utils/helpers.js";

export function productCardHTML(p) {
  const cover = p.images?.[0] || "";
  const hasDiscount = p.discountPrice && p.discountPrice < p.price;
  return `
  <a href="product-details.html?id=${p.id}" class="card product-card reveal">
    <div class="product-card-media">
      ${p.featured ? `<div class="product-card-ribbon">Featured</div>` : ""}
      <span class="product-card-stock ${p.inStock ? "stock-in" : "stock-out"}">${p.inStock ? "In stock" : "Out of stock"}</span>
      <img src="${cover}" alt="${escapeHtml(p.name)}" loading="lazy" onerror="this.src='';this.style.background='var(--bg-raised-2)'">
    </div>
    <div class="product-card-body">
      <div class="product-card-sku mono">${escapeHtml(p.sku || "")}</div>
      <div class="product-card-title">${escapeHtml(p.name)}</div>
      <div class="product-card-cat">${escapeHtml(p.brand || p.categoryName || "")}</div>
      <div class="product-card-footer">
        <div class="product-card-price">
          ${hasDiscount ? `<span class="strike">${formatCurrency(p.price)}</span>${formatCurrency(p.discountPrice)}` : formatCurrency(p.price)}
        </div>
        <span class="btn btn-icon btn-secondary" aria-hidden="true">
          <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M5 12h14M12 5l7 7-7 7"/></svg>
        </span>
      </div>
    </div>
  </a>`;
}

export function categoryCardHTML(c) {
  return `
  <a href="category-details.html?slug=${encodeURIComponent(c.slug)}" class="category-card reveal">
    <img src="${c.image || ""}" alt="${escapeHtml(c.name)}" loading="lazy">
    <div class="category-card-label">
      <h3>${escapeHtml(c.name)}</h3>
      <span>${escapeHtml(c.description || "View range")}</span>
    </div>
  </a>`;
}

export function skeletonCards(n = 8) {
  return Array.from({ length: n }).map(() => `
    <div class="card skeleton-card skeleton"></div>
  `).join("");
}
