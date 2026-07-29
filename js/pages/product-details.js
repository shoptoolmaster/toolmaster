import { initPageShell } from "../components/page-shell.js";
import { getProductById, getProductsByCategory } from "../services/product-service.js";
import { getCategoryById } from "../services/category-service.js";
import { productCardHTML } from "../components/cards.js";
import { formatCurrency, qs, escapeHtml } from "../utils/helpers.js";
import { Cart } from "../utils/cart.js";
import { toast } from "../utils/toast.js";

initPageShell();

const id = qs("id");
const root = document.getElementById("product-root");

async function init() {
  if (!id) return showNotFound();
  try {
    const product = await getProductById(id);
    if (!product) return showNotFound();
    document.title = `${product.name} — ToolMaster`;

    const category = product.categoryId ? await getCategoryById(product.categoryId) : null;
    document.getElementById("breadcrumb").innerHTML = `
      <a href="index.html">Home</a><span>/</span>
      ${category ? `<a href="category-details.html?slug=${category.slug}">${escapeHtml(category.name)}</a><span>/</span>` : ""}
      <span>${escapeHtml(product.name)}</span>`;

    render(product);

    if (category) {
      const related = (await getProductsByCategory(category.id)).filter((p) => p.id !== product.id).slice(0, 4);
      if (related.length) {
        document.getElementById("related-section").style.display = "block";
        document.getElementById("related-grid").innerHTML = related.map(productCardHTML).join("");
      }
    }
  } catch (e) {
    root.innerHTML = `<div class="empty-state"><h3>Couldn't load this product</h3><p>Check your Firebase configuration.</p></div>`;
  }
}

function render(p) {
  const images = p.images?.length ? p.images : [""];
  const hasDiscount = p.discountPrice && p.discountPrice < p.price;
  const specs = (p.specifications || []).map((s) => `<tr><td>${escapeHtml(s.label)}</td><td>${escapeHtml(s.value)}</td></tr>`).join("");
  const features = (p.features || []).map((f) => `<li>${escapeHtml(f)}</li>`).join("");
  const applications = (p.applications || []).map((a) => `<li>${escapeHtml(a)}</li>`).join("");
  const tags = (p.tags || []).map((t) => `<span class="spec-tag">${escapeHtml(t)}</span>`).join("");

  root.innerHTML = `
  <div class="product-detail">
    <div>
      <div class="product-gallery-main"><img id="gallery-main-img" src="${images[0]}" alt="${escapeHtml(p.name)}"></div>
      ${images.length > 1 ? `<div class="product-gallery-thumbs">${images.map((img, i) => `<img src="${img}" class="${i === 0 ? "active" : ""}" data-idx="${i}">`).join("")}</div>` : ""}
    </div>
    <div class="anim-fade-up">
      <div class="product-info-header">
        <span class="badge ${p.inStock ? "badge-green" : "badge-red"}">${p.inStock ? "In stock" : "Out of stock"}</span>
        ${p.featured ? `<span class="badge badge-amber">Featured</span>` : ""}
      </div>
      <h1 style="font-size:28px;margin-bottom:8px">${escapeHtml(p.name)}</h1>
      <p class="text-secondary mono" style="font-size:13px">SKU ${escapeHtml(p.sku || "-")} &nbsp;\u00b7&nbsp; Model ${escapeHtml(p.modelNumber || "-")} &nbsp;\u00b7&nbsp; ${escapeHtml(p.brand || "")}</p>

      <div class="product-price-row">
        <span class="price mono">${formatCurrency(hasDiscount ? p.discountPrice : p.price)}</span>
        ${hasDiscount ? `<span class="old-price mono">${formatCurrency(p.price)}</span>` : ""}
      </div>

      <p style="color:var(--text-secondary)">${escapeHtml(p.description || "")}</p>

      ${tags ? `<div class="spec-tags-row">${tags}</div>` : ""}

      <div class="product-actions-row">
        <div class="qty-stepper">
          <button id="qty-minus" type="button">−</button>
          <input type="number" id="qty-input" value="1" min="1">
          <button id="qty-plus" type="button">+</button>
        </div>
        <button class="btn btn-primary btn-lg" id="add-to-cart" ${p.inStock ? "" : "disabled"}>
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="9" cy="21" r="1"/><circle cx="20" cy="21" r="1"/><path d="M1 1h4l2.68 13.39a2 2 0 002 1.61h9.72a2 2 0 002-1.61L23 6H6"/></svg>
          Add to cart
        </button>
        <a href="cart.html" class="btn btn-secondary btn-lg">View cart</a>
      </div>

      <div class="tabs">
        <button class="tab-btn active" data-tab="features">Features</button>
        <button class="tab-btn" data-tab="specs">Specifications</button>
        <button class="tab-btn" data-tab="applications">Applications</button>
      </div>
      <div class="tab-panel active" data-panel="features">${features ? `<ul style="padding-left:18px;color:var(--text-secondary)">${features}</ul>` : `<p class="text-tertiary">No feature details added.</p>`}</div>
      <div class="tab-panel" data-panel="specs">${specs ? `<table class="spec-table">${specs}</table>` : `<p class="text-tertiary">No specification sheet added.</p>`}</div>
      <div class="tab-panel" data-panel="applications">${applications ? `<ul style="padding-left:18px;color:var(--text-secondary)">${applications}</ul>` : `<p class="text-tertiary">No application notes added.</p>`}</div>
    </div>
  </div>`;

  wireGallery();
  wireTabs();
  wireQty();
  document.getElementById("add-to-cart")?.addEventListener("click", () => {
    const qty = Math.max(1, parseInt(document.getElementById("qty-input").value) || 1);
    Cart.add(p, qty);
    toast.success(`Added ${qty} × ${p.name} to cart`);
  });
}

function wireGallery() {
  document.querySelectorAll(".product-gallery-thumbs img").forEach((img) => {
    img.addEventListener("click", () => {
      document.getElementById("gallery-main-img").src = img.src;
      document.querySelectorAll(".product-gallery-thumbs img").forEach((i) => i.classList.remove("active"));
      img.classList.add("active");
    });
  });
}

function wireTabs() {
  document.querySelectorAll(".tab-btn").forEach((btn) => {
    btn.addEventListener("click", () => {
      document.querySelectorAll(".tab-btn").forEach((b) => b.classList.remove("active"));
      document.querySelectorAll(".tab-panel").forEach((p) => p.classList.remove("active"));
      btn.classList.add("active");
      document.querySelector(`.tab-panel[data-panel="${btn.dataset.tab}"]`).classList.add("active");
    });
  });
}

function wireQty() {
  const input = document.getElementById("qty-input");
  document.getElementById("qty-minus").addEventListener("click", () => (input.value = Math.max(1, (parseInt(input.value) || 1) - 1)));
  document.getElementById("qty-plus").addEventListener("click", () => (input.value = (parseInt(input.value) || 1) + 1));
}

function showNotFound() {
  root.innerHTML = `<div class="empty-state"><h3>Product not found</h3><p>It may have been removed. <a href="categories.html">Browse categories</a> instead.</p></div>`;
}

init();
