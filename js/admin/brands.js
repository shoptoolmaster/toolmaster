import { bootAdminPage } from "./admin-page-boot.js";
import { getAllBrands, createBrand, updateBrand, deleteBrand } from "../services/catalog-extras-service.js";
import { imageLinkFieldHTML, wireImageLinkField } from "./image-link-field.js";
import { escapeHtml } from "../utils/helpers.js";
import { toast } from "../utils/toast.js";
import { logActivity } from "../services/settings-service.js";

const mount = await bootAdminPage("brands.html", "Brands");

mount.innerHTML = `
  <div class="table-toolbar">
    <h3 style="font-size:15px">Brands shown in the homepage strip</h3>
    <button class="btn btn-primary" id="add-brand-btn">+ Add brand</button>
  </div>
  <div class="card admin-panel">
    <table class="data-table">
      <thead><tr><th>Logo</th><th>Name</th><th>Website</th><th>Status</th><th></th></tr></thead>
      <tbody id="b-rows"></tbody>
    </table>
    <div id="b-empty" style="display:none" class="empty-state"><h3>No brands yet</h3><p>Add brand logos to display them on the homepage.</p></div>
  </div>
`;

let brands = [];

async function load() {
  document.getElementById("b-rows").innerHTML = `<tr><td colspan="5"><div class="skeleton" style="height:40px"></div></td></tr>`;
  brands = await getAllBrands();
  render();
}

function render() {
  document.getElementById("b-empty").style.display = brands.length ? "none" : "block";
  document.getElementById("b-rows").innerHTML = brands.map((b) => `
    <tr data-id="${b.id}">
      <td><img class="thumb" src="${b.logo || ""}" alt=""></td>
      <td><b>${escapeHtml(b.name)}</b></td>
      <td class="text-secondary">${escapeHtml(b.website || "-")}</td>
      <td><span class="badge ${b.enabled ? "badge-green" : "badge-neutral"}">${b.enabled ? "Enabled" : "Disabled"}</span></td>
      <td class="row-actions">
        <button class="btn btn-icon btn-secondary edit-btn">✎</button>
        <button class="btn btn-icon btn-danger delete-btn">✕</button>
      </td>
    </tr>
  `).join("");

  document.querySelectorAll("#b-rows tr").forEach((row) => {
    const brand = brands.find((b) => b.id === row.dataset.id);
    row.querySelector(".edit-btn").addEventListener("click", () => openModal(brand));
    row.querySelector(".delete-btn").addEventListener("click", async () => {
      if (!confirm(`Delete brand "${brand.name}"?`)) return;
      await deleteBrand(brand.id);
      toast.success("Brand deleted");
      load();
    });
  });
}

document.getElementById("add-brand-btn").addEventListener("click", () => openModal(null));

function openModal(brand) {
  const isEdit = !!brand;
  const overlay = document.createElement("div");
  overlay.className = "modal-overlay";
  overlay.innerHTML = `
    <div class="modal">
      <div class="modal-header"><h3>${isEdit ? "Edit brand" : "Add brand"}</h3><button class="btn btn-icon btn-ghost" id="modal-close">✕</button></div>
      <div class="modal-body">
        <div class="field"><label>Name *</label><input type="text" id="m-name" value="${escapeHtml(brand?.name || "")}"></div>
        <div class="field"><label>Website</label><input type="text" id="m-website" value="${escapeHtml(brand?.website || "")}"></div>
        ${imageLinkFieldHTML("Logo image URL", "m-logo", brand?.logo || "", 60)}
        <label class="checkbox-row"><input type="checkbox" id="m-enabled" ${brand?.enabled !== false ? "checked" : ""}> Enabled</label>
      </div>
      <div class="modal-footer">
        <button class="btn btn-secondary" id="modal-cancel">Cancel</button>
        <button class="btn btn-primary" id="modal-save">${isEdit ? "Save changes" : "Create brand"}</button>
      </div>
    </div>`;
  document.body.appendChild(overlay);
  requestAnimationFrame(() => overlay.classList.add("is-open"));
  const close = () => { overlay.classList.remove("is-open"); setTimeout(() => overlay.remove(), 200); };
  overlay.querySelector("#modal-close").addEventListener("click", close);
  overlay.querySelector("#modal-cancel").addEventListener("click", close);

  const getLogoUrl = wireImageLinkField(overlay, "m-logo", 60);

  overlay.querySelector("#modal-save").addEventListener("click", async () => {
    const name = overlay.querySelector("#m-name").value.trim();
    if (!name) { toast.error("Brand name is required"); return; }
    const data = {
      name, website: overlay.querySelector("#m-website").value.trim(),
      logo: getLogoUrl(), enabled: overlay.querySelector("#m-enabled").checked
    };
    try {
      if (isEdit) { await updateBrand(brand.id, data); toast.success("Brand updated"); }
      else { data.displayOrder = brands.length; await createBrand(data); toast.success("Brand created"); }
      await logActivity(`${isEdit ? "Updated" : "Created"} brand "${name}"`);
      close();
      load();
    } catch { toast.error("Couldn't save brand"); }
  });
}

load();
