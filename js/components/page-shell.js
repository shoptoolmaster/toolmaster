// ============================================================================
// PAGE SHELL BOOTSTRAP
// Every public page calls initPageShell(activeFile) once on load.
// ============================================================================
import { navbarHTML, initNavbar } from "./navbar.js";
import { footerHTML } from "./footer.js";
import { initScrollReveal } from "../utils/helpers.js";
import { isFirebaseConfigured } from "../firebase/firebase-init.js";
import { getSettings } from "../services/settings-service.js";
import { toast } from "../utils/toast.js";

export function initPageShell(activeFile = "") {
  const navMount = document.getElementById("navbar-mount");
  const footerMount = document.getElementById("footer-mount");
  if (navMount) navMount.innerHTML = navbarHTML(activeFile);
  if (footerMount) footerMount.innerHTML = footerHTML();

  initNavbar();
  applySiteBranding();
  requestAnimationFrame(initScrollReveal);
  initPageTransitionCurtain();

  if (!isFirebaseConfigured()) {
    setTimeout(() => {
      toast.info("Demo mode: paste your Firebase config into js/firebase/firebase-config.js to load live data.", 7000);
    }, 600);
  }
}

/**
 * Applies the admin-managed branding after the shared page chrome has been
 * mounted.  The fallback navbar mark stays visible while the settings load.
 */
async function applySiteBranding() {
  try {
    const settings = await getSettings();
    if (!settings) return;

    const logo = document.querySelector(".navbar-logo");
    if (logo && settings.logo) {
      const image = document.createElement("img");
      image.className = "navbar-logo-image";
      image.alt = settings.companyName ? `${settings.companyName} logo` : "Site logo";
      image.addEventListener("error", () => image.remove());
      image.addEventListener("load", () => logo.querySelector(".mark")?.remove(), { once: true });
      image.src = settings.logo;
      logo.prepend(image);
    }

    if (settings.favicon) updateFavicon(settings.favicon, settings.faviconVersion);
  } catch (error) {
    // Branding is optional; leave the built-in mark/favicon in place if it
    // cannot be read without interrupting the page.
    console.warn("Could not load site branding", error);
  }
}

function updateFavicon(url, version) {
  const icon = document.querySelector('link[rel~="icon"]') || document.createElement("link");
  icon.rel = "icon";
  icon.href = addCacheVersion(url, version);
  if (!icon.parentNode) document.head.appendChild(icon);
}

function addCacheVersion(url, version) {
  if (!version || url.startsWith("data:")) return url;
  try {
    const parsed = new URL(url, window.location.href);
    parsed.searchParams.set("v", version);
    return parsed.href;
  } catch {
    return url;
  }
}

function initPageTransitionCurtain() {
  if (document.getElementById("page-transition")) return;
  const el = document.createElement("div");
  el.id = "page-transition";
  document.body.appendChild(el);

  document.addEventListener("click", (e) => {
    const a = e.target.closest("a[href]");
    if (!a) return;
    const url = a.getAttribute("href");
    if (!url || url.startsWith("#") || url.startsWith("http") || a.target === "_blank" || a.hasAttribute("download")) return;
    if (e.metaKey || e.ctrlKey || e.shiftKey) return;
    e.preventDefault();
    el.classList.add("leave");
    setTimeout(() => { window.location.href = url; }, 260);
  });
}
