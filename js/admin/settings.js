import { bootAdminPage } from "./admin-page-boot.js";
import { getSettings, saveSettings } from "../services/settings-service.js";
import { imageLinkFieldHTML, wireImageLinkField } from "./image-link-field.js";
import { toast } from "../utils/toast.js";
import { logActivity } from "../services/settings-service.js";

const mount = await bootAdminPage("settings.html", "Settings");

mount.innerHTML = `
  <div class="grid-2">
    <div class="card admin-panel">
      <div class="admin-panel-head"><h3>Company information</h3></div>
      <div class="field"><label>Company name</label><input type="text" id="s-name"></div>
      <div class="field"><label>Contact number</label><input type="text" id="s-phone"></div>
      <div class="field"><label>Contact email</label><input type="text" id="s-email"></div>
      <div class="field"><label>Address</label><textarea id="s-address"></textarea></div>
    </div>

    <div class="card admin-panel">
      <div class="admin-panel-head"><h3>Branding</h3></div>
      ${imageLinkFieldHTML("Logo image URL", "logo", "", 60)}
      ${imageLinkFieldHTML("Favicon image URL", "favicon", "", 40)}
    </div>
  </div>

  <div class="card admin-panel">
    <div class="admin-panel-head"><h3>Social media links</h3></div>
    <div class="form-row">
      <div class="field"><label>Facebook</label><input type="text" id="s-facebook" placeholder="https://facebook.com/..."></div>
      <div class="field"><label>Instagram</label><input type="text" id="s-instagram" placeholder="https://instagram.com/..."></div>
    </div>
    <div class="form-row">
      <div class="field"><label>LinkedIn</label><input type="text" id="s-linkedin" placeholder="https://linkedin.com/..."></div>
      <div class="field"><label>Twitter / X</label><input type="text" id="s-twitter" placeholder="https://x.com/..."></div>
    </div>
  </div>

  <button class="btn btn-primary btn-lg" id="save-settings-btn">Save all settings</button>
`;

const getLogoUrl = wireImageLinkField(mount, "logo", 60);
const getFaviconUrl = wireImageLinkField(mount, "favicon", 40);

getSettings().then((s) => {
  if (!s) return;
  document.getElementById("s-name").value = s.companyName || "";
  document.getElementById("s-phone").value = s.phone || "";
  document.getElementById("s-email").value = s.email || "";
  document.getElementById("s-address").value = s.address || "";
  document.getElementById("s-facebook").value = s.social?.facebook || "";
  document.getElementById("s-instagram").value = s.social?.instagram || "";
  document.getElementById("s-linkedin").value = s.social?.linkedin || "";
  document.getElementById("s-twitter").value = s.social?.twitter || "";

  if (s.logo) {
    document.getElementById("logo-input").value = s.logo;
    document.getElementById("logo-preview").innerHTML = `<img src="${s.logo}" style="max-height:60px;border-radius:8px">`;
  }
  if (s.favicon) {
    document.getElementById("favicon-input").value = s.favicon;
    document.getElementById("favicon-preview").innerHTML = `<img src="${s.favicon}" style="max-height:40px;border-radius:8px">`;
  }
});

document.getElementById("save-settings-btn").addEventListener("click", async () => {
  const data = {
    companyName: val("s-name"), phone: val("s-phone"), email: val("s-email"), address: val("s-address"),
    logo: getLogoUrl(), favicon: getFaviconUrl(),
    social: { facebook: val("s-facebook"), instagram: val("s-instagram"), linkedin: val("s-linkedin"), twitter: val("s-twitter") }
  };
  try {
    await saveSettings(data);
    await logActivity("Updated site settings");
    toast.success("Settings saved");
  } catch { toast.error("Couldn't save settings"); }
});

function val(id) { return document.getElementById(id).value.trim(); }
