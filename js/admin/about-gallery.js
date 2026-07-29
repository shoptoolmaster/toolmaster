import { bootAdminPage } from "./admin-page-boot.js";
import { getAboutGalleryImages, setAboutGalleryImages } from "../services/image-link-service.js";
import { toast } from "../utils/toast.js";
import { logActivity } from "../services/settings-service.js";
import { escapeHtml } from "../utils/helpers.js";

const mount = await bootAdminPage("about.html", "About Page");

mount.innerHTML = `
  <div class="card admin-panel" style="max-width:720px">
    <div class="admin-panel-head"><h3>About page carousel</h3></div>
    <p class="text-secondary" style="font-size:13px;margin-bottom:var(--space-4)">
      Add images here to build a photo carousel on the public About page. The order is
      shuffled at random every time a visitor loads the page, so there's no reordering —
      just add and remove images.
    </p>
    <p class="text-tertiary" style="font-size:12px;margin-bottom:10px">Paste one or more direct image URLs — one per line, or separated by commas — then click Add.</p>
    <div style="display:flex;gap:8px;align-items:flex-start">
      <textarea id="gallery-url-input" placeholder="https://example.com/photo-1.jpg&#10;https://example.com/photo-2.jpg" style="flex:1;padding:11px 14px;border-radius:8px;border:1px solid var(--border);background:var(--bg-raised);color:var(--text-primary);min-height:44px;resize:vertical"></textarea>
      <button type="button" class="btn btn-primary" id="add-gallery-btn">Add link(s)</button>
    </div>
    <div class="image-grid" id="gallery-grid" style="margin-top:var(--space-4)"></div>
    <div id="gallery-empty" class="empty-state" style="display:none"><h3>No images yet</h3><p>Add at least one image link above to show the carousel on the About page.</p></div>
    <button class="btn btn-primary" id="save-gallery-btn" style="margin-top:var(--space-5)">Save gallery</button>
  </div>
`;

let images = [];

getAboutGalleryImages().then((urls) => {
  images = urls || [];
  render();
}).catch(() => {
  toast.error("Couldn't load the current gallery — check your Realtime Database configuration.");
});

function render() {
  const grid = document.getElementById("gallery-grid");
  document.getElementById("gallery-empty").style.display = images.length ? "none" : "block";
  grid.innerHTML = images.map((url, idx) => `
    <div class="image-tile" data-idx="${idx}">
      <img src="${url}" alt="">
      <div class="tile-actions"><button type="button" class="remove-img-btn">Delete</button></div>
    </div>
  `).join("");
  grid.querySelectorAll(".image-tile").forEach((tile) => {
    tile.querySelector(".remove-img-btn").addEventListener("click", () => {
      images.splice(Number(tile.dataset.idx), 1);
      render();
    });
  });
}

document.getElementById("add-gallery-btn").addEventListener("click", () => {
  const input = document.getElementById("gallery-url-input");
  const raw = input.value.trim();
  if (!raw) return;
  const candidates = raw.split(/[\n,]+/).map((s) => s.trim()).filter(Boolean);
  const valid = [];
  const invalid = [];
  candidates.forEach((url) => {
    try { new URL(url); valid.push(url); } catch { invalid.push(url); }
  });
  images.push(...valid);
  input.value = "";
  render();
  if (valid.length) toast.success(`${valid.length} image link${valid.length > 1 ? "s" : ""} added`);
  if (invalid.length) toast.error(`${invalid.length} line${invalid.length > 1 ? "s" : ""} skipped — not a valid URL`);
});

document.getElementById("save-gallery-btn").addEventListener("click", async () => {
  const btn = document.getElementById("save-gallery-btn");
  btn.disabled = true;
  btn.innerHTML = `<span class="spinner"></span>`;
  try {
    await setAboutGalleryImages(images);
    await logActivity("Updated About page gallery");
    toast.success("Gallery saved");
  } catch {
    toast.error("Couldn't save the gallery");
  } finally {
    btn.disabled = false;
    btn.textContent = "Save gallery";
  }
});
