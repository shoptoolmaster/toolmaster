// ============================================================================
// ADMIN SHELL (sidebar + topbar), shared across all /admin pages
// ============================================================================
import { adminSignOut } from "./auth-guard.js";
import { initTheme, toggleTheme, currentTheme, themeIcon } from "../components/theme.js";
import { initialsOf } from "../utils/helpers.js";

const NAV = [
  {
    section: "Overview", items: [
      { href: "dashboard.html", label: "Dashboard", icon: "grid" }
    ]
  },
  {
    section: "Catalog", items: [
      { href: "products.html", label: "Products", icon: "box" },
      { href: "categories.html", label: "Categories", icon: "layers" },
      { href: "brands.html", label: "Brands", icon: "tag" }
    ]
  },
  {
    section: "Sales", items: [
      { href: "orders.html", label: "Orders", icon: "receipt" }
    ]
  },
  {
    section: "Site", items: [
      { href: "testimonials.html", label: "Testimonials", icon: "quote" },
      { href: "homepage.html", label: "Homepage", icon: "home" },
      { href: "about.html", label: "About Page", icon: "image" },
      { href: "settings.html", label: "Settings", icon: "settings" }
    ]
  },
  {
    section: "Account", items: [
      { href: "profile.html", label: "Profile", icon: "user" },
      { href: "activity.html", label: "Activity Log", icon: "clock" }
    ]
  }
];

const ICONS = {
  grid: `<rect x="3" y="3" width="7" height="7" rx="1.5"/><rect x="14" y="3" width="7" height="7" rx="1.5"/><rect x="3" y="14" width="7" height="7" rx="1.5"/><rect x="14" y="14" width="7" height="7" rx="1.5"/>`,
  box: `<path d="M21 8l-9-5-9 5 9 5 9-5z"/><path d="M3 8v8l9 5 9-5V8"/><path d="M12 13v8"/>`,
  layers: `<path d="M12 2l9 5-9 5-9-5 9-5z"/><path d="M3 12l9 5 9-5"/><path d="M3 17l9 5 9-5"/>`,
  tag: `<path d="M20.59 13.41L11 3.83 3.83 11l9.58 9.58a2 2 0 002.83 0l4.35-4.35a2 2 0 000-2.82z"/><circle cx="8" cy="8" r="1.5"/>`,
  receipt: `<path d="M4 3h16v18l-3-2-3 2-3-2-3 2-3-2-3 2V3z"/><path d="M8 8h8M8 12h8M8 16h5"/>`,
  quote: `<path d="M9 7H5a2 2 0 00-2 2v3a2 2 0 002 2h1v3l4-3h0V9a2 2 0 00-1-2z"/><path d="M19 7h-4a2 2 0 00-2 2v3a2 2 0 002 2h1v3l4-3h0V9a2 2 0 00-1-2z"/>`,
  home: `<path d="M3 9l9-7 9 7v11a2 2 0 01-2 2H5a2 2 0 01-2-2V9z"/><path d="M9 22V12h6v10"/>`,
  image: `<rect x="3" y="3" width="18" height="18" rx="2"/><circle cx="8.5" cy="8.5" r="1.5"/><path d="M21 15l-5-5L5 21"/>`,
  settings: `<circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.65 1.65 0 00.33 1.82l.06.06a2 2 0 11-2.83 2.83l-.06-.06a1.65 1.65 0 00-1.82-.33 1.65 1.65 0 00-1 1.51V21a2 2 0 01-4 0v-.09a1.65 1.65 0 00-1-1.51 1.65 1.65 0 00-1.82.33l-.06.06a2 2 0 11-2.83-2.83l.06-.06a1.65 1.65 0 00.33-1.82 1.65 1.65 0 00-1.51-1H3a2 2 0 010-4h.09a1.65 1.65 0 001.51-1 1.65 1.65 0 00-.33-1.82l-.06-.06a2 2 0 112.83-2.83l.06.06a1.65 1.65 0 001.82.33H9a1.65 1.65 0 001-1.51V3a2 2 0 014 0v.09a1.65 1.65 0 001 1.51 1.65 1.65 0 001.82-.33l.06-.06a2 2 0 112.83 2.83l-.06.06a1.65 1.65 0 00-.33 1.82V9a1.65 1.65 0 001.51 1H21a2 2 0 010 4h-.09a1.65 1.65 0 00-1.51 1z"/>`,
  user: `<path d="M20 21v-2a4 4 0 00-4-4H8a4 4 0 00-4 4v2"/><circle cx="12" cy="7" r="4"/>`,
  clock: `<circle cx="12" cy="12" r="10"/><path d="M12 6v6l4 2"/>`
};

function icon(name, size = 17) {
  return `<svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">${ICONS[name] || ""}</svg>`;
}

export function adminShellHTML(activeFile, title) {
  const nav = NAV.map((group) => `
    <div class="admin-nav-section">${group.section}</div>
    <div class="admin-nav">
      ${group.items.map((i) => `<a href="${i.href}" class="${activeFile === i.href ? "active" : ""}">${icon(i.icon)} ${i.label}</a>`).join("")}
    </div>
  `).join("");

  return `
  <div class="admin-shell">
    <aside class="admin-sidebar" id="admin-sidebar">
      <div class="admin-logo"><span class="mark">TW</span> ToolMaster Admin</div>
      ${nav}
      <div class="admin-sidebar-footer">
        <div class="admin-avatar" id="admin-avatar">A</div>
        <div style="flex:1;min-width:0">
          <div style="font-size:13px;font-weight:600;white-space:nowrap;overflow:hidden;text-overflow:ellipsis" id="admin-email">Loading…</div>
          <button class="btn-ghost" style="font-size:12px;padding:0;color:var(--brand-red)" id="sidebar-logout">Sign out</button>
        </div>
      </div>
    </aside>
    <div class="admin-main">
      <div class="admin-topbar">
        <div style="display:flex;align-items:center;gap:12px">
          <button class="icon-btn" id="admin-mobile-toggle" style="display:none"><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M3 12h18M3 6h18M3 18h18"/></svg></button>
          <h1>${title}</h1>
        </div>
        <div style="display:flex;align-items:center;gap:8px">
          <button class="icon-btn theme-toggle" id="admin-theme-toggle" aria-label="Toggle theme"></button>
          <a href="../index.html" class="btn btn-secondary btn-sm" target="_blank">View site</a>
        </div>
      </div>
      <div class="admin-content" id="admin-content-mount"></div>
    </div>
  </div>`;
}

export function initAdminShell(user) {
  initTheme();
  const themeBtn = document.getElementById("admin-theme-toggle");
  const paint = () => { if (themeBtn) themeBtn.innerHTML = themeIcon(currentTheme()); };
  paint();
  themeBtn?.addEventListener("click", () => { toggleTheme(); paint(); });

  if (user) {
    document.getElementById("admin-email").textContent = user.email;
    document.getElementById("admin-avatar").textContent = initialsOf(user.email.split("@")[0].replace(/[._]/g, " "));
  }
  document.getElementById("sidebar-logout")?.addEventListener("click", adminSignOut);

  const sidebar = document.getElementById("admin-sidebar");
  document.getElementById("admin-mobile-toggle")?.addEventListener("click", () => sidebar.classList.toggle("is-open"));
  const mq = window.matchMedia("(max-width: 980px)");
  const syncToggleVisibility = () => { document.getElementById("admin-mobile-toggle").style.display = mq.matches ? "flex" : "none"; };
  syncToggleVisibility();
  mq.addEventListener("change", syncToggleVisibility);
}
