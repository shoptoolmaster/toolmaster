import { bootAdminPage } from "./admin-page-boot.js";
import {
  getAllProducts, createProduct, updateProduct, deleteProduct
} from "../services/product-service.js";
import { getAllCategories } from "../services/category-service.js";
import { formatCurrency, formatDate, escapeHtml, slugify } from "../utils/helpers.js";
import { toast } from "../utils/toast.js";
import { logActivity } from "../services/settings-service.js";

const mount = await bootAdminPage("products.html", "Products");

mount.innerHTML = `
  <div class="table-toolbar">
    <div class="search-bar"><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="11" cy="11" r="7"/><path d="M21 21l-4.3-4.3"/></svg><input type="text" id="p-search" placeholder="Search name, SKU, brand..."></div>
    <div style="display:flex;gap:10px">
      <select id="p-category-filter" style="padding:9px 12px;border-radius:8px;border:1px solid var(--border);background:var(--bg-raised);color:var(--text-primary)"><option value="">All categories</option></select>
      <button class="btn btn-primary" id="add-product-btn">+ Add product</button>
    </div>
  </div>
  <div class="card admin-panel">
    <table class="data-table">
      <thead><tr><th>Image</th><th>Name</th><th>SKU</th><th>Category</th><th>Price</th><th>Stock</th><th>Featured</th><th>Updated</th><th></th></tr></thead>
      <tbody id="p-rows"></tbody>
    </table>
    <div id="p-empty" style="display:none" class="empty-state"><h3>No products yet</h3><p>Add your first product to populate the catalog.</p></div>
  </div>
`;

let products = [];
let categories = [];

async function load() {
  document.getElementById("p-rows").innerHTML = `<tr><td colspan="9"><div class="skeleton" style="height:40px"></div></td></tr>`;
  [products, categories] = await Promise.all([getAllProducts(), getAllCategories()]);
  const catSelect = document.getElementById("p-category-filter");
  catSelect.innerHTML = `<option value="">All categories</option>` + categories.map((c) => `<option value="${c.id}">${escapeHtml(c.name)}</option>`).join("");
  render();
}

function render() {
  const search = document.getElementById("p-search").value.toLowerCase();
  const catFilter = document.getElementById("p-category-filter").value;
  let list = products;
  if (catFilter) list = list.filter((p) => p.categoryId === catFilter);
  if (search) list = list.filter((p) => [p.name, p.sku, p.brand, p.modelNumber].filter(Boolean).join(" ").toLowerCase().includes(search));

  document.getElementById("p-empty").style.display = list.length ? "none" : "block";
  document.getElementById("p-rows").innerHTML = list.map((p) => {
    const cat = categories.find((c) => c.id === p.categoryId);
    return `
    <tr data-id="${p.id}">
      <td><img class="thumb" src="${p.images?.[0] || ""}" alt=""></td>
      <td><b>${escapeHtml(p.name)}</b></td>
      <td class="mono text-secondary">${escapeHtml(p.sku || "-")}</td>
      <td>${escapeHtml(cat?.name || "Uncategorized")}</td>
      <td class="mono">${formatCurrency(p.discountPrice || p.price)}</td>
      <td><span class="badge ${p.inStock ? "badge-green" : "badge-red"}">${p.inStock ? "In stock" : "Out"}</span></td>
      <td>${p.featured ? `<span class="badge badge-amber">Yes</span>` : "—"}</td>
      <td class="text-tertiary">${formatDate(p.updatedAt)}</td>
      <td class="row-actions">
        <button class="btn btn-icon btn-secondary edit-btn" title="Edit"><svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M11 4H4a2 2 0 00-2 2v14a2 2 0 002 2h14a2 2 0 002-2v-7"/><path d="M18.5 2.5a2.12 2.12 0 013 3L12 15l-4 1 1-4z"/></svg></button>
        <button class="btn btn-icon btn-danger delete-btn" title="Delete"><svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M3 6h18M8 6V4a2 2 0 012-2h4a2 2 0 012 2v2m3 0v14a2 2 0 01-2 2H7a2 2 0 01-2-2V6h14z"/></svg></button>
      </td>
    </tr>`;
  }).join("");

  document.querySelectorAll("#p-rows tr").forEach((row) => {
    const product = list.find((p) => p.id === row.dataset.id);
    row.querySelector(".edit-btn").addEventListener("click", () => openModal(product));
    row.querySelector(".delete-btn").addEventListener("click", () => confirmDelete(product));
  });
}

document.getElementById("p-search").addEventListener("input", render);
document.getElementById("p-category-filter").addEventListener("change", render);
document.getElementById("add-product-btn").addEventListener("click", () => openModal(null));

// ============================================================================
// MODAL: create / edit product
// ============================================================================
function openModal(product) {
  const isEdit = !!product;
  let images = [...(product?.images || [])]; // working copy; committed on save
  let features = [...(product?.features || [])];
  let specs = [...(product?.specifications || [])];
  let applications = [...(product?.applications || [])];

  const overlay = document.createElement("div");
  overlay.className = "modal-overlay";
  overlay.innerHTML = `
    <div class="modal modal-lg">
      <div class="modal-header"><h3>${isEdit ? "Edit product" : "Add product"}</h3><button class="btn btn-icon btn-ghost" id="modal-close">✕</button></div>
      <div class="modal-body">
        <div class="admin-tabs" id="p-tabs">
          <button data-tab="basic" class="active">Basic info</button>
          <button data-tab="images">Images</button>
          <button data-tab="details">Features &amp; specs</button>
          <button data-tab="seo">SEO &amp; tags</button>
        </div>

        <div class="tab-panel active" data-panel="basic">
          <div class="form-row">
            <div class="field"><label>Product name *</label><input type="text" id="pf-name" value="${escapeHtml(product?.name || "")}"></div>
            <div class="field"><label>Category *</label><select id="pf-category"><option value="">Select category</option>${categories.map((c) => `<option value="${c.id}" ${c.id === product?.categoryId ? "selected" : ""}>${escapeHtml(c.name)}</option>`).join("")}</select></div>
          </div>
          <div class="form-row">
            <div class="field"><label>Brand</label><input type="text" id="pf-brand" value="${escapeHtml(product?.brand || "")}"></div>
            <div class="field"><label>SKU</label><input type="text" id="pf-sku" value="${escapeHtml(product?.sku || "")}"></div>
          </div>
          <div class="form-row">
            <div class="field"><label>Model number</label><input type="text" id="pf-model" value="${escapeHtml(product?.modelNumber || "")}"></div>
            <div class="field"><label>Stock status</label><select id="pf-stock"><option value="true" ${product?.inStock !== false ? "selected" : ""}>In stock</option><option value="false" ${product?.inStock === false ? "selected" : ""}>Out of stock</option></select></div>
          </div>
          <div class="form-row">
            <div class="field"><label>Price (₹) *</label><input type="number" id="pf-price" value="${product?.price ?? ""}"></div>
            <div class="field"><label>Discount price (₹)</label><input type="number" id="pf-discount" value="${product?.discountPrice ?? ""}"></div>
          </div>
          <div class="field"><label>Description</label><textarea id="pf-desc" style="min-height:110px">${escapeHtml(product?.description || "")}</textarea></div>
          <label class="checkbox-row"><input type="checkbox" id="pf-featured" ${product?.featured ? "checked" : ""}> Feature this product on the homepage</label>
        </div>

        <div class="tab-panel" data-panel="images">
          <p class="text-tertiary" style="font-size:12px;margin-bottom:10px">Paste one or more direct image URLs — one per line, or separated by commas — from your own server, a CDN, or an image host, then click Add. Links are saved to the Realtime Database; no file is uploaded.</p>
          <div style="display:flex;gap:8px;align-items:flex-start">
            <textarea id="pf-image-url-input" placeholder="https://example.com/image-1.jpg&#10;https://example.com/image-2.jpg" style="flex:1;padding:11px 14px;border-radius:8px;border:1px solid var(--border);background:var(--bg-raised);color:var(--text-primary);min-height:44px;resize:vertical"></textarea>
            <button type="button" class="btn btn-primary" id="pf-add-image-btn">Add link(s)</button>
          </div>
          <p class="text-tertiary" style="font-size:12px;margin-top:14px">Drag tiles to reorder. The first image is the cover shown in listings.</p>
          <div class="image-grid" id="pf-image-grid"></div>
        </div>

        <div class="tab-panel" data-panel="details">
          <h4 style="font-size:13px;margin-bottom:8px">Features</h4>
          <div id="pf-features-list"></div>
          <button class="btn btn-secondary btn-sm" id="pf-add-feature" type="button">+ Add feature</button>

          <h4 style="font-size:13px;margin:var(--space-5) 0 8px">Specifications</h4>
          <div id="pf-specs-list"></div>
          <button class="btn btn-secondary btn-sm" id="pf-add-spec" type="button">+ Add specification</button>

          <h4 style="font-size:13px;margin:var(--space-5) 0 8px">Applications</h4>
          <div id="pf-apps-list"></div>
          <button class="btn btn-secondary btn-sm" id="pf-add-app" type="button">+ Add application</button>
        </div>

        <div class="tab-panel" data-panel="seo">
          <div class="field"><label>Tags (comma separated)</label><input type="text" id="pf-tags" value="${escapeHtml((product?.tags || []).join(", "))}"></div>
          <div class="field"><label>SEO title</label><input type="text" id="pf-seo-title" value="${escapeHtml(product?.seoTitle || "")}"></div>
          <div class="field"><label>SEO description</label><textarea id="pf-seo-desc">${escapeHtml(product?.seoDescription || "")}</textarea></div>
        </div>
      </div>
      <div class="modal-footer">
        <button class="btn btn-secondary" id="modal-cancel">Cancel</button>
        <button class="btn btn-primary" id="modal-save">${isEdit ? "Save changes" : "Create product"}</button>
      </div>
    </div>`;
  document.body.appendChild(overlay);
  requestAnimationFrame(() => overlay.classList.add("is-open"));
  const close = () => { overlay.classList.remove("is-open"); setTimeout(() => overlay.remove(), 200); };
  overlay.querySelector("#modal-close").addEventListener("click", close);
  overlay.querySelector("#modal-cancel").addEventListener("click", close);

  // Tabs
  overlay.querySelectorAll("#p-tabs button").forEach((btn) => {
    btn.addEventListener("click", () => {
      overlay.querySelectorAll("#p-tabs button").forEach((b) => b.classList.remove("active"));
      overlay.querySelectorAll(".tab-panel").forEach((p) => p.classList.remove("active"));
      btn.classList.add("active");
      overlay.querySelector(`.tab-panel[data-panel="${btn.dataset.tab}"]`).classList.add("active");
    });
  });

  // ---- Images ----
  const grid = overlay.querySelector("#pf-image-grid");
  function renderImages() {
    grid.innerHTML = images.map((url, idx) => `
      <div class="image-tile" draggable="true" data-idx="${idx}">
        <img src="${url}">
        ${idx === 0 ? `<span class="badge badge-amber cover-badge">Cover</span>` : ""}
        <div class="tile-actions">
          ${idx !== 0 ? `<button type="button" class="set-cover-btn">Set cover</button>` : ""}
          <button type="button" class="remove-img-btn">Delete</button>
        </div>
      </div>
    `).join("");

    grid.querySelectorAll(".image-tile").forEach((tile) => {
      const idx = Number(tile.dataset.idx);
      tile.querySelector(".remove-img-btn").addEventListener("click", () => {
        images.splice(idx, 1);
        renderImages();
      });
      tile.querySelector(".set-cover-btn")?.addEventListener("click", () => {
        const [chosen] = images.splice(idx, 1);
        images.unshift(chosen);
        renderImages();
      });
      tile.addEventListener("dragstart", () => tile.classList.add("dragging"));
      tile.addEventListener("dragend", () => tile.classList.remove("dragging"));
      tile.addEventListener("dragover", (e) => e.preventDefault());
      tile.addEventListener("drop", (e) => {
        e.preventDefault();
        const srcIdx = Number(grid.querySelector(".dragging")?.dataset.idx);
        const targetIdx = Number(tile.dataset.idx);
        if (isNaN(srcIdx) || srcIdx === targetIdx) return;
        const [moved] = images.splice(srcIdx, 1);
        images.splice(targetIdx, 0, moved);
        renderImages();
      });
    });
  }
  renderImages();

  const urlInput = overlay.querySelector("#pf-image-url-input");
  const addImageBtn = overlay.querySelector("#pf-add-image-btn");
  function addImageLink() {
    const raw = urlInput.value.trim();
    if (!raw) return;
    const candidates = raw.split(/[\n,]+/).map((s) => s.trim()).filter(Boolean);
    const valid = [];
    const invalid = [];
    candidates.forEach((url) => {
      try { new URL(url); valid.push(url); } catch { invalid.push(url); }
    });
    if (valid.length) images.push(...valid);
    urlInput.value = "";
    renderImages();
    if (valid.length) toast.success(`${valid.length} image link${valid.length > 1 ? "s" : ""} added`);
    if (invalid.length) toast.error(`${invalid.length} line${invalid.length > 1 ? "s" : ""} skipped — not a valid URL`);
  }
  addImageBtn.addEventListener("click", addImageLink);
  urlInput.addEventListener("keydown", (e) => {
    if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); addImageLink(); }
  });

  // ---- Dynamic lists: features / specs / applications ----
  renderSimpleList(overlay.querySelector("#pf-features-list"), features, "feature");
  overlay.querySelector("#pf-add-feature").addEventListener("click", () => { features.push(""); renderSimpleList(overlay.querySelector("#pf-features-list"), features, "feature"); });

  renderSpecList(overlay.querySelector("#pf-specs-list"), specs);
  overlay.querySelector("#pf-add-spec").addEventListener("click", () => { specs.push({ label: "", value: "" }); renderSpecList(overlay.querySelector("#pf-specs-list"), specs); });

  renderSimpleList(overlay.querySelector("#pf-apps-list"), applications, "application");
  overlay.querySelector("#pf-add-app").addEventListener("click", () => { applications.push(""); renderSimpleList(overlay.querySelector("#pf-apps-list"), applications, "application"); });

  function renderSimpleList(container, arr, kind) {
    container.innerHTML = arr.map((v, i) => `
      <div style="display:flex;gap:8px;margin-bottom:8px">
        <input type="text" data-idx="${i}" value="${escapeHtml(v)}" placeholder="${kind === "feature" ? "e.g. Impact-resistant shell" : "e.g. Chemical handling"}" style="flex:1;padding:9px 12px;border-radius:8px;border:1px solid var(--border);background:var(--bg-raised);color:var(--text-primary)">
        <button type="button" class="btn btn-icon btn-danger remove-row" data-idx="${i}">✕</button>
      </div>`).join("");
    container.querySelectorAll("input").forEach((inp) => inp.addEventListener("input", (e) => { arr[Number(e.target.dataset.idx)] = e.target.value; }));
    container.querySelectorAll(".remove-row").forEach((btn) => btn.addEventListener("click", (e) => {
      arr.splice(Number(e.target.dataset.idx), 1);
      renderSimpleList(container, arr, kind);
    }));
  }

  function renderSpecList(container, arr) {
    container.innerHTML = arr.map((s, i) => `
      <div style="display:flex;gap:8px;margin-bottom:8px">
        <input type="text" data-idx="${i}" data-field="label" value="${escapeHtml(s.label)}" placeholder="Label (e.g. Material)" style="flex:1;padding:9px 12px;border-radius:8px;border:1px solid var(--border);background:var(--bg-raised);color:var(--text-primary)">
        <input type="text" data-idx="${i}" data-field="value" value="${escapeHtml(s.value)}" placeholder="Value (e.g. ABS plastic)" style="flex:1;padding:9px 12px;border-radius:8px;border:1px solid var(--border);background:var(--bg-raised);color:var(--text-primary)">
        <button type="button" class="btn btn-icon btn-danger remove-row" data-idx="${i}">✕</button>
      </div>`).join("");
    container.querySelectorAll("input").forEach((inp) => inp.addEventListener("input", (e) => {
      arr[Number(e.target.dataset.idx)][e.target.dataset.field] = e.target.value;
    }));
    container.querySelectorAll(".remove-row").forEach((btn) => btn.addEventListener("click", (e) => {
      arr.splice(Number(e.target.dataset.idx), 1);
      renderSpecList(container, arr);
    }));
  }

  // ---- Save ----
  overlay.querySelector("#modal-save").addEventListener("click", async () => {
    const name = overlay.querySelector("#pf-name").value.trim();
    const categoryId = overlay.querySelector("#pf-category").value;
    const price = parseFloat(overlay.querySelector("#pf-price").value);
    if (!name || !categoryId || isNaN(price)) {
      toast.error("Name, category and price are required");
      return;
    }
    const categoryName = categories.find((c) => c.id === categoryId)?.name || "";
    const discountVal = overlay.querySelector("#pf-discount").value;

    const data = {
      name, categoryId, categoryName,
      brand: overlay.querySelector("#pf-brand").value.trim(),
      sku: overlay.querySelector("#pf-sku").value.trim(),
      modelNumber: overlay.querySelector("#pf-model").value.trim(),
      description: overlay.querySelector("#pf-desc").value.trim(),
      price,
      discountPrice: discountVal ? parseFloat(discountVal) : null,
      inStock: overlay.querySelector("#pf-stock").value === "true",
      featured: overlay.querySelector("#pf-featured").checked,
      images,
      features: features.filter(Boolean),
      specifications: specs.filter((s) => s.label || s.value),
      applications: applications.filter(Boolean),
      tags: overlay.querySelector("#pf-tags").value.split(",").map((t) => t.trim()).filter(Boolean),
      seoTitle: overlay.querySelector("#pf-seo-title").value.trim(),
      seoDescription: overlay.querySelector("#pf-seo-desc").value.trim()
    };

    const saveBtn = overlay.querySelector("#modal-save");
    saveBtn.disabled = true;
    saveBtn.innerHTML = `<span class="spinner"></span>`;
    try {
      if (isEdit) {
        await updateProduct(product.id, data);
        toast.success("Product updated");
        await logActivity(`Updated product "${name}"`);
      } else {
        await createProduct(data);
        toast.success("Product created");
        await logActivity(`Created product "${name}"`);
      }
      close();
      load();
    } catch (e) {
      console.error(e);
      toast.error("Couldn't save product");
      saveBtn.disabled = false;
      saveBtn.textContent = isEdit ? "Save changes" : "Create product";
    }
  });
}

async function confirmDelete(product) {
  const overlay = document.createElement("div");
  overlay.className = "modal-overlay";
  overlay.innerHTML = `
    <div class="modal">
      <div class="modal-header"><h3>Delete "${escapeHtml(product.name)}"?</h3></div>
      <div class="modal-body"><p>This permanently deletes the product and all its uploaded images. This cannot be undone.</p></div>
      <div class="modal-footer">
        <button class="btn btn-secondary" id="del-cancel">Cancel</button>
        <button class="btn btn-danger" id="del-confirm">Delete product</button>
      </div>
    </div>`;
  document.body.appendChild(overlay);
  requestAnimationFrame(() => overlay.classList.add("is-open"));
  const close = () => { overlay.classList.remove("is-open"); setTimeout(() => overlay.remove(), 200); };
  overlay.querySelector("#del-cancel").addEventListener("click", close);
  overlay.querySelector("#del-confirm").addEventListener("click", async () => {
    const btn = overlay.querySelector("#del-confirm");
    btn.disabled = true;
    btn.innerHTML = `<span class="spinner"></span>`;
    try {
      await deleteProduct(product);
      await logActivity(`Deleted product "${product.name}"`);
      toast.success("Product deleted");
      close();
      load();
    } catch (e) {
      toast.error("Couldn't delete product");
      btn.disabled = false;
      btn.textContent = "Delete product";
    }
  });
}

load();
