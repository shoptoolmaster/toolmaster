// ============================================================================
// NAVBAR COMPONENT
// ============================================================================
import { Cart } from "../utils/cart.js";
import { initTheme, toggleTheme, currentTheme, themeIcon } from "./theme.js";
import { debounce, highlightMatch, escapeHtml } from "../utils/helpers.js";
import { getAllProducts, searchProducts } from "../services/product-service.js";

const NAV_LINKS = [
  { href: "index.html", label: "Home" },
  { href: "categories.html", label: "Categories" },
  { href: "about.html", label: "About" },
  { href: "contact.html", label: "Contact" }
];

export function navbarHTML(activeFile = "") {
  const links = NAV_LINKS.map(
    (l) => `<a href="${l.href}" class="${activeFile === l.href ? "active" : ""}">${l.label}</a>`
  ).join("");

  return `
  <header class="navbar" id="site-navbar">
    <div class="container navbar-inner">
      <a href="index.html" class="navbar-logo">
        <span class="mark">TM</span> ToolMaster
      </a>
      <nav class="navbar-links" id="navbar-links" aria-label="Primary navigation">${links}
        <div class="search-bar mobile-search" id="mobile-search-wrap">
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="11" cy="11" r="7"/><path d="M21 21l-4.3-4.3"/></svg>
          <input type="text" id="mobile-search-input" placeholder="Search products, SKU..." autocomplete="off" />
          <div class="search-suggestions" id="mobile-search-suggestions"></div>
        </div>
      </nav>
      <div class="navbar-actions">
        <div class="search-bar" id="nav-search-wrap" style="width:220px;">
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="11" cy="11" r="7"/><path d="M21 21l-4.3-4.3"/></svg>
          <input type="text" id="nav-search-input" placeholder="Search products, SKU..." autocomplete="off" />
          <div class="search-suggestions" id="nav-search-suggestions"></div>
        </div>
        <button class="icon-btn theme-toggle" id="theme-toggle-btn" aria-label="Toggle theme"></button>
        <a href="cart.html" class="icon-btn" aria-label="Cart">
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="9" cy="21" r="1"/><circle cx="20" cy="21" r="1"/><path d="M1 1h4l2.68 13.39a2 2 0 002 1.61h9.72a2 2 0 002-1.61L23 6H6"/></svg>
          <span class="cart-count" id="cart-count-badge" style="display:none">0</span>
        </a>
        <button class="icon-btn mobile-toggle" id="mobile-menu-btn" aria-label="Open menu" aria-expanded="false" aria-controls="navbar-links">
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M3 12h18M3 6h18M3 18h18"/></svg>
        </button>
      </div>
    </div>
  </header>`;
}

let productCache = null;

async function runSearch(term, box) {
  if (!term) { box.classList.remove("is-open"); box.innerHTML = ""; return; }
  if (!productCache) {
    try { productCache = await getAllProducts(); } catch { productCache = []; }
  }
  const results = searchProducts(productCache, term).slice(0, 7);
  if (!results.length) {
    box.innerHTML = `<div class="search-suggestion-item"><span>No matches for "${escapeHtml(term)}"</span></div>`;
  } else {
    box.innerHTML = results.map((p) => `
      <a href="product-details.html?id=${p.id}" class="search-suggestion-item">
        <img src="${p.images?.[0] || ""}" alt="" onerror="this.style.opacity=0">
        <div>
          <div>${highlightMatch(escapeHtml(p.name), term)}</div>
          <div class="mono" style="font-size:11px;color:var(--text-tertiary)">${escapeHtml(p.sku || "")}</div>
        </div>
      </a>`).join("");
  }
  box.classList.add("is-open");
}

export function initNavbar() {
  initTheme();
  const themeBtn = document.getElementById("theme-toggle-btn");
  const paintTheme = () => { if (themeBtn) themeBtn.innerHTML = themeIcon(currentTheme()); };
  paintTheme();
  themeBtn?.addEventListener("click", () => { toggleTheme(); paintTheme(); });

  const nav = document.getElementById("site-navbar");
  const onScroll = () => nav?.classList.toggle("is-scrolled", window.scrollY > 8);
  onScroll();
  window.addEventListener("scroll", onScroll, { passive: true });

  const links = document.getElementById("navbar-links");
  const menuButton = document.getElementById("mobile-menu-btn");
  const closeMenu = () => {
    links?.classList.remove("is-open");
    menuButton?.setAttribute("aria-expanded", "false");
    menuButton?.setAttribute("aria-label", "Open menu");
  };
  menuButton?.addEventListener("click", () => {
    const isOpen = links?.classList.toggle("is-open") || false;
    menuButton.setAttribute("aria-expanded", String(isOpen));
    menuButton.setAttribute("aria-label", isOpen ? "Close menu" : "Open menu");
  });
  links?.querySelectorAll("a").forEach((link) => link.addEventListener("click", closeMenu));
  document.addEventListener("keydown", (e) => { if (e.key === "Escape") closeMenu(); });

  const updateCartBadge = () => {
    const badge = document.getElementById("cart-count-badge");
    if (!badge) return;
    const count = Cart.count();
    badge.textContent = count;
    badge.style.display = count > 0 ? "flex" : "none";
  };
  updateCartBadge();
  window.addEventListener("cart:changed", updateCartBadge);

  const setupSearch = (inputId, suggestionsId, wrapId) => {
    const input = document.getElementById(inputId);
    const box = document.getElementById(suggestionsId);
    if (!input || !box) return;
    const debounced = debounce((v) => runSearch(v, box), 220);
    input.addEventListener("input", (e) => debounced(e.target.value.trim()));
    input.addEventListener("keydown", (e) => {
      if (e.key === "Enter" && input.value.trim()) {
        window.location.href = `search.html?q=${encodeURIComponent(input.value.trim())}`;
      }
    });
    document.addEventListener("click", (e) => {
      if (!e.target.closest(`#${wrapId}`)) box.classList.remove("is-open");
    });
  };
  setupSearch("nav-search-input", "nav-search-suggestions", "nav-search-wrap");
  setupSearch("mobile-search-input", "mobile-search-suggestions", "mobile-search-wrap");
}
