import { bootAdminPage } from "./admin-page-boot.js";
import { getSettings, saveSettings } from "../services/settings-service.js";
import { imageLinkFieldHTML, wireImageLinkField } from "./image-link-field.js";
import { toast } from "../utils/toast.js";
import { logActivity } from "../services/settings-service.js";

const mount = await bootAdminPage("homepage.html", "Homepage");

mount.innerHTML = `
  <div class="card admin-panel" style="max-width:640px">
    <div class="admin-panel-head"><h3>Homepage banner</h3></div>
    <p class="text-secondary" style="font-size:13px;margin-bottom:var(--space-4)">Paste a direct image URL to use as a promotional banner on the storefront. Product and category content is managed from their own sections.</p>
    ${imageLinkFieldHTML("Banner image URL", "banner", "", 140)}
    <button class="btn btn-primary" id="save-banner-btn" style="margin-top:var(--space-4)">Save banner</button>
  </div>

  <div class="card admin-panel" style="max-width:640px;margin-top:var(--space-5)">
    <div class="admin-panel-head"><h3>Homepage sections</h3></div>
    <p class="text-secondary" style="font-size:13px">Featured categories, featured products, brands and testimonials are pulled automatically from their respective sections — mark items as <b>Featured</b> or <b>Enabled</b> there to control what appears on the homepage.</p>
    <div style="display:flex;gap:10px;margin-top:var(--space-4);flex-wrap:wrap">
      <a href="categories.html" class="btn btn-secondary btn-sm">Manage categories</a>
      <a href="products.html" class="btn btn-secondary btn-sm">Manage products</a>
      <a href="brands.html" class="btn btn-secondary btn-sm">Manage brands</a>
      <a href="testimonials.html" class="btn btn-secondary btn-sm">Manage testimonials</a>
    </div>
  </div>
`;

const getBannerUrl = wireImageLinkField(mount, "banner", 140);

getSettings().then((s) => {
  const url = s?.bannerImage || "";
  if (!url) return;
  const input = document.getElementById("banner-input");
  const preview = document.getElementById("banner-preview");
  input.value = url;
  preview.innerHTML = `<img src="${url}" style="max-height:140px;border-radius:8px">`;
});

document.getElementById("save-banner-btn").addEventListener("click", async () => {
  try {
    await saveSettings({ bannerImage: getBannerUrl() });
    await logActivity("Updated homepage banner");
    toast.success("Homepage banner saved");
  } catch { toast.error("Couldn't save banner"); }
});
