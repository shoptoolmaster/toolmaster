import { bootAdminPage } from "./admin-page-boot.js";
import { getAllTestimonials, createTestimonial, updateTestimonial, deleteTestimonial } from "../services/catalog-extras-service.js";
import { imageLinkFieldHTML, wireImageLinkField } from "./image-link-field.js";
import { escapeHtml } from "../utils/helpers.js";
import { toast } from "../utils/toast.js";
import { logActivity } from "../services/settings-service.js";

const mount = await bootAdminPage("testimonials.html", "Testimonials");

mount.innerHTML = `
  <div class="table-toolbar">
    <h3 style="font-size:15px">Customer testimonials shown on the homepage</h3>
    <button class="btn btn-primary" id="add-btn">+ Add testimonial</button>
  </div>
  <div class="card admin-panel">
    <table class="data-table">
      <thead><tr><th>Photo</th><th>Name</th><th>Quote</th><th>Status</th><th></th></tr></thead>
      <tbody id="t-rows"></tbody>
    </table>
    <div id="t-empty" style="display:none" class="empty-state"><h3>No testimonials yet</h3><p>Add a customer quote to build trust on the homepage.</p></div>
  </div>
`;

let testimonials = [];

async function load() {
  document.getElementById("t-rows").innerHTML = `<tr><td colspan="5"><div class="skeleton" style="height:40px"></div></td></tr>`;
  testimonials = await getAllTestimonials();
  render();
}

function render() {
  document.getElementById("t-empty").style.display = testimonials.length ? "none" : "block";
  document.getElementById("t-rows").innerHTML = testimonials.map((t) => `
    <tr data-id="${t.id}">
      <td><img class="thumb" src="${t.photo || ""}" style="border-radius:50%" alt=""></td>
      <td><b>${escapeHtml(t.name)}</b><div class="text-tertiary" style="font-size:12px">${escapeHtml(t.role || "")}${t.company ? ", " + escapeHtml(t.company) : ""}</div></td>
      <td style="max-width:320px">${escapeHtml((t.quote || "").slice(0, 90))}${(t.quote || "").length > 90 ? "…" : ""}</td>
      <td><span class="badge ${t.enabled ? "badge-green" : "badge-neutral"}">${t.enabled ? "Enabled" : "Disabled"}</span></td>
      <td class="row-actions">
        <button class="btn btn-icon btn-secondary edit-btn">✎</button>
        <button class="btn btn-icon btn-danger delete-btn">✕</button>
      </td>
    </tr>
  `).join("");

  document.querySelectorAll("#t-rows tr").forEach((row) => {
    const t = testimonials.find((x) => x.id === row.dataset.id);
    row.querySelector(".edit-btn").addEventListener("click", () => openModal(t));
    row.querySelector(".delete-btn").addEventListener("click", async () => {
      if (!confirm(`Delete testimonial from "${t.name}"?`)) return;
      await deleteTestimonial(t.id);
      toast.success("Testimonial deleted");
      load();
    });
  });
}

document.getElementById("add-btn").addEventListener("click", () => openModal(null));

function openModal(item) {
  const isEdit = !!item;
  const overlay = document.createElement("div");
  overlay.className = "modal-overlay";
  overlay.innerHTML = `
    <div class="modal">
      <div class="modal-header"><h3>${isEdit ? "Edit testimonial" : "Add testimonial"}</h3><button class="btn btn-icon btn-ghost" id="modal-close">✕</button></div>
      <div class="modal-body">
        <div class="form-row">
          <div class="field"><label>Name *</label><input type="text" id="m-name" value="${escapeHtml(item?.name || "")}"></div>
          <div class="field"><label>Role</label><input type="text" id="m-role" value="${escapeHtml(item?.role || "")}"></div>
        </div>
        <div class="field"><label>Company</label><input type="text" id="m-company" value="${escapeHtml(item?.company || "")}"></div>
        <div class="field"><label>Quote *</label><textarea id="m-quote">${escapeHtml(item?.quote || "")}</textarea></div>
        ${imageLinkFieldHTML("Photo URL", "m-photo", item?.photo || "", 60, true)}
        <label class="checkbox-row"><input type="checkbox" id="m-enabled" ${item?.enabled !== false ? "checked" : ""}> Enabled</label>
      </div>
      <div class="modal-footer">
        <button class="btn btn-secondary" id="modal-cancel">Cancel</button>
        <button class="btn btn-primary" id="modal-save">${isEdit ? "Save changes" : "Create testimonial"}</button>
      </div>
    </div>`;
  document.body.appendChild(overlay);
  requestAnimationFrame(() => overlay.classList.add("is-open"));
  const close = () => { overlay.classList.remove("is-open"); setTimeout(() => overlay.remove(), 200); };
  overlay.querySelector("#modal-close").addEventListener("click", close);
  overlay.querySelector("#modal-cancel").addEventListener("click", close);

  const getPhotoUrl = wireImageLinkField(overlay, "m-photo", 60, true);

  overlay.querySelector("#modal-save").addEventListener("click", async () => {
    const name = overlay.querySelector("#m-name").value.trim();
    const quote = overlay.querySelector("#m-quote").value.trim();
    if (!name || !quote) { toast.error("Name and quote are required"); return; }
    const data = {
      name, role: overlay.querySelector("#m-role").value.trim(),
      company: overlay.querySelector("#m-company").value.trim(),
      quote, photo: getPhotoUrl(), enabled: overlay.querySelector("#m-enabled").checked
    };
    try {
      if (isEdit) { await updateTestimonial(item.id, data); toast.success("Testimonial updated"); }
      else { data.displayOrder = testimonials.length; await createTestimonial(data); toast.success("Testimonial created"); }
      await logActivity(`${isEdit ? "Updated" : "Created"} testimonial from "${name}"`);
      close();
      load();
    } catch { toast.error("Couldn't save testimonial"); }
  });
}

load();
