import { bootAdminPage } from "./admin-page-boot.js";
import {
  getAllCategories, createCategory, updateCategory, deleteCategory, reorderCategories
} from "../services/category-service.js";
import { getProductsByCategory, deleteProduct, updateProduct } from "../services/product-service.js";
import { imageLinkFieldHTML, wireImageLinkField } from "./image-link-field.js";
import { slugify, escapeHtml, formatDate } from "../utils/helpers.js";
import { toast } from "../utils/toast.js";
import { logActivity } from "../services/settings-service.js";

const mount = await bootAdminPage("categories.html", "Categories");

mount.innerHTML = `
  <div class="table-toolbar">
    <div class="search-bar"><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="11" cy="11" r="7"/><path d="M21 21l-4.3-4.3"/></svg><input type="text" id="cat-search" placeholder="Search categories..."></div>
    <button class="btn btn-primary" id="add-category-btn">+ Add category</button>
  </div>
  <div class="card admin-panel">
    <p class="text-tertiary" style="font-size:12px;margin-bottom:var(--space-3)">Drag rows by the handle to reorder how categories appear on the site.</p>
    <table class="data-table">
      <thead><tr><th></th><th>Image</th><th>Name</th><th>Slug</th><th>Featured</th><th>Status</th><th>Updated</th><th></th></tr></thead>
      <tbody id="cat-rows"></tbody>
    </table>
    <div id="cat-empty" style="display:none" class="empty-state"><h3>No categories yet</h3><p>Add your first category to start building the catalog.</p></div>
  </div>
`;

let categories = [];
let dragSrcId = null;

async function load() {
  document.getElementById("cat-rows").innerHTML = `<tr><td colspan="8"><div class="skeleton" style="height:40px"></div></td></tr>`;
  categories = await getAllCategories();
  render();
}

function render(filterTerm = "") {
  const rows = document.getElementById("cat-rows");
  const list = filterTerm ? categories.filter((c) => c.name.toLowerCase().includes(filterTerm.toLowerCase())) : categories;
  document.getElementById("cat-empty").style.display = list.length ? "none" : "block";

  rows.innerHTML = list.map((c) => `
    <tr draggable="true" data-id="${c.id}">
      <td style="cursor:grab;color:var(--text-tertiary)">⠿</td>
      <td><img class="thumb" src="${c.image || ""}" alt=""></td>
      <td><b>${escapeHtml(c.name)}</b></td>
      <td class="mono text-secondary">${escapeHtml(c.slug)}</td>
      <td>${c.featured ? `<span class="badge badge-amber">Featured</span>` : "—"}</td>
      <td>
        <label class="checkbox-row">
          <input type="checkbox" class="toggle-enabled" ${c.enabled ? "checked" : ""}>
          <span class="badge ${c.enabled ? "badge-green" : "badge-neutral"}">${c.enabled ? "Enabled" : "Disabled"}</span>
        </label>
      </td>
      <td class="text-tertiary">${formatDate(c.updatedAt)}</td>
      <td class="row-actions">
        <button class="btn btn-icon btn-secondary edit-btn" title="Edit"><svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M11 4H4a2 2 0 00-2 2v14a2 2 0 002 2h14a2 2 0 002-2v-7"/><path d="M18.5 2.5a2.12 2.12 0 013 3L12 15l-4 1 1-4z"/></svg></button>
        <button class="btn btn-icon btn-danger delete-btn" title="Delete"><svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M3 6h18M8 6V4a2 2 0 012-2h4a2 2 0 012 2v2m3 0v14a2 2 0 01-2 2H7a2 2 0 01-2-2V6h14z"/></svg></button>
      </td>
    </tr>
  `).join("");

  wireRowEvents(list);
  wireDragDrop();
}

function wireRowEvents(list) {
  document.querySelectorAll("#cat-rows tr").forEach((row) => {
    const id = row.dataset.id;
    const category = list.find((c) => c.id === id);
    row.querySelector(".edit-btn").addEventListener("click", () => openModal(category));
    row.querySelector(".delete-btn").addEventListener("click", () => confirmDelete(category));
    row.querySelector(".toggle-enabled").addEventListener("change", async (e) => {
      await updateCategory(id, { enabled: e.target.checked });
      category.enabled = e.target.checked;
      toast.success(`${category.name} ${e.target.checked ? "enabled" : "disabled"}`);
      render(document.getElementById("cat-search").value);
    });
  });
}

function wireDragDrop() {
  const rows = document.querySelectorAll("#cat-rows tr");
  rows.forEach((row) => {
    row.addEventListener("dragstart", () => { dragSrcId = row.dataset.id; row.style.opacity = "0.4"; });
    row.addEventListener("dragend", () => { row.style.opacity = "1"; });
    row.addEventListener("dragover", (e) => e.preventDefault());
    row.addEventListener("drop", async (e) => {
      e.preventDefault();
      const targetId = row.dataset.id;
      if (!dragSrcId || dragSrcId === targetId) return;
      const srcIdx = categories.findIndex((c) => c.id === dragSrcId);
      const targetIdx = categories.findIndex((c) => c.id === targetId);
      const [moved] = categories.splice(srcIdx, 1);
      categories.splice(targetIdx, 0, moved);
      render(document.getElementById("cat-search").value);
      try {
        await reorderCategories(categories.map((c) => c.id));
        toast.success("Category order updated");
      } catch {
        toast.error("Couldn't save the new order");
      }
    });
  });
}

document.getElementById("cat-search").addEventListener("input", (e) => render(e.target.value));
document.getElementById("add-category-btn").addEventListener("click", () => openModal(null));

// ---------------- Modal: create / edit ----------------
function openModal(category) {
  const isEdit = !!category;
  const overlay = document.createElement("div");
  overlay.className = "modal-overlay";
  overlay.innerHTML = `
    <div class="modal">
      <div class="modal-header"><h3>${isEdit ? "Edit category" : "Add category"}</h3><button class="btn btn-icon btn-ghost" id="modal-close">✕</button></div>
      <div class="modal-body">
        <div class="field"><label>Name *</label><input type="text" id="m-name" value="${escapeHtml(category?.name || "")}"></div>
        <div class="field"><label>Slug</label><input type="text" id="m-slug" value="${escapeHtml(category?.slug || "")}" placeholder="auto-generated from name"></div>
        <div class="field"><label>Description</label><textarea id="m-desc">${escapeHtml(category?.description || "")}</textarea></div>
        ${imageLinkFieldHTML("Category image", "m-image", category?.image || "", 100)}
        <div class="form-row">
          <label class="checkbox-row"><input type="checkbox" id="m-featured" ${category?.featured ? "checked" : ""}> Featured on homepage</label>
          <label class="checkbox-row"><input type="checkbox" id="m-enabled" ${category?.enabled !== false ? "checked" : ""}> Enabled</label>
        </div>
      </div>
      <div class="modal-footer">
        <button class="btn btn-secondary" id="modal-cancel">Cancel</button>
        <button class="btn btn-primary" id="modal-save">${isEdit ? "Save changes" : "Create category"}</button>
      </div>
    </div>`;
  document.body.appendChild(overlay);
  requestAnimationFrame(() => overlay.classList.add("is-open"));

  const close = () => { overlay.classList.remove("is-open"); setTimeout(() => overlay.remove(), 200); };
  overlay.querySelector("#modal-close").addEventListener("click", close);
  overlay.querySelector("#modal-cancel").addEventListener("click", close);
  overlay.addEventListener("click", (e) => { if (e.target === overlay) close(); });

  const nameInput = overlay.querySelector("#m-name");
  const slugInput = overlay.querySelector("#m-slug");
  nameInput.addEventListener("input", () => { if (!slugInput.dataset.touched) slugInput.value = slugify(nameInput.value); });
  slugInput.addEventListener("input", () => { slugInput.dataset.touched = "1"; });

  const getImageUrl = wireImageLinkField(overlay, "m-image", 100);

  overlay.querySelector("#modal-save").addEventListener("click", async () => {
    const name = nameInput.value.trim();
    if (!name) { toast.error("Category name is required"); return; }
    const data = {
      name,
      slug: slugInput.value.trim() || slugify(name),
      description: overlay.querySelector("#m-desc").value.trim(),
      image: getImageUrl(),
      featured: overlay.querySelector("#m-featured").checked,
      enabled: overlay.querySelector("#m-enabled").checked
    };
    const saveBtn = overlay.querySelector("#modal-save");
    saveBtn.disabled = true;
    saveBtn.innerHTML = `<span class="spinner"></span>`;
    try {
      if (isEdit) {
        await updateCategory(category.id, data);
        toast.success("Category updated");
        await logActivity(`Updated category "${name}"`);
      } else {
        data.displayOrder = categories.length;
        await createCategory(data);
        toast.success("Category created");
        await logActivity(`Created category "${name}"`);
      }
      close();
      load();
    } catch (e) {
      toast.error("Couldn't save category");
      saveBtn.disabled = false;
      saveBtn.textContent = isEdit ? "Save changes" : "Create category";
    }
  });
}

// ---------------- Delete with product handling ----------------
async function confirmDelete(category) {
  const products = await getProductsByCategory(category.id);
  const overlay = document.createElement("div");
  overlay.className = "modal-overlay";
  overlay.innerHTML = `
    <div class="modal">
      <div class="modal-header"><h3>Delete "${escapeHtml(category.name)}"?</h3></div>
      <div class="modal-body">
        ${products.length
          ? `<p>This category contains <b>${products.length}</b> product${products.length === 1 ? "" : "s"}. What should happen to them?</p>
             <div class="field" style="margin-top:var(--space-4)">
               <label class="filter-option"><span><input type="radio" name="del-mode" value="move" checked> Move products to Uncategorized</span></label>
               <label class="filter-option"><span><input type="radio" name="del-mode" value="delete"> Delete these products permanently</span></label>
             </div>`
          : `<p>This category has no products. This action cannot be undone.</p>`}
      </div>
      <div class="modal-footer">
        <button class="btn btn-secondary" id="del-cancel">Cancel</button>
        <button class="btn btn-danger" id="del-confirm">Delete category</button>
      </div>
    </div>`;
  document.body.appendChild(overlay);
  requestAnimationFrame(() => overlay.classList.add("is-open"));
  const close = () => { overlay.classList.remove("is-open"); setTimeout(() => overlay.remove(), 200); };
  overlay.querySelector("#del-cancel").addEventListener("click", close);
  overlay.addEventListener("click", (e) => { if (e.target === overlay) close(); });

  overlay.querySelector("#del-confirm").addEventListener("click", async () => {
    const mode = overlay.querySelector('input[name="del-mode"]:checked')?.value || "move";
    const btn = overlay.querySelector("#del-confirm");
    btn.disabled = true;
    btn.innerHTML = `<span class="spinner"></span>`;
    try {
      if (products.length) {
        if (mode === "delete") {
          await Promise.all(products.map((p) => deleteProduct(p)));
        } else {
          await Promise.all(products.map((p) => updateProduct(p.id, { categoryId: "", categoryName: "Uncategorized" })));
        }
      }
      await deleteCategory(category.id);
      await logActivity(`Deleted category "${category.name}"`);
      toast.success("Category deleted");
      close();
      load();
    } catch (e) {
      toast.error("Couldn't delete category");
      btn.disabled = false;
      btn.textContent = "Delete category";
    }
  });
}

load();
