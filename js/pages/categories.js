import { initPageShell } from "../components/page-shell.js";
import { getAllCategories } from "../services/category-service.js";
import { categoryCardHTML, skeletonCards } from "../components/cards.js";

initPageShell("categories.html");

const grid = document.getElementById("categories-grid");
grid.innerHTML = skeletonCards(8);

getAllCategories({ onlyEnabled: true })
  .then((categories) => {
    grid.innerHTML = categories.length
      ? categories.map(categoryCardHTML).join("")
      : `<div class="empty-state" style="grid-column:1/-1"><h3>No categories yet</h3><p>Add categories from the admin dashboard.</p></div>`;
    import("../utils/helpers.js").then((m) => m.initScrollReveal());
  })
  .catch(() => {
    grid.innerHTML = `<div class="empty-state" style="grid-column:1/-1"><h3>Couldn't load categories</h3><p>Check your Firebase configuration.</p></div>`;
  });
