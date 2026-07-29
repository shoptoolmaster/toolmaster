import { initPageShell } from "../components/page-shell.js";
import { Cart } from "../utils/cart.js";
import { formatCurrency, escapeHtml } from "../utils/helpers.js";
import { toast } from "../utils/toast.js";

initPageShell();

function render() {
  const items = Cart.getItems();
  const empty = document.getElementById("cart-empty");
  const layout = document.getElementById("cart-layout");

  if (!items.length) {
    empty.style.display = "block";
    layout.style.display = "none";
    return;
  }
  empty.style.display = "none";
  layout.style.display = "grid";

  document.getElementById("cart-items").innerHTML = items.map((i) => `
    <div class="cart-item" data-id="${i.id}">
      <img src="${i.image || ""}" alt="${escapeHtml(i.name)}">
      <div>
        <div class="cart-item-title">${escapeHtml(i.name)}</div>
        <div class="cart-item-meta mono">SKU ${escapeHtml(i.sku || "-")} \u00b7 ${formatCurrency(i.discountPrice || i.price)} each</div>
        <div class="cart-item-actions" style="margin-top:8px">
          <div class="qty-stepper">
            <button type="button" class="qty-minus">−</button>
            <input type="number" class="qty-input" value="${i.qty}" min="1">
            <button type="button" class="qty-plus">+</button>
          </div>
          <button class="btn btn-ghost btn-sm remove-item">Remove</button>
        </div>
      </div>
      <div class="mono" style="font-weight:600">${formatCurrency((i.discountPrice || i.price) * i.qty)}</div>
    </div>
  `).join("");

  document.getElementById("summary-subtotal").textContent = formatCurrency(Cart.subtotal());
  document.getElementById("summary-count").textContent = Cart.count();
  document.getElementById("summary-total").textContent = formatCurrency(Cart.subtotal());

  wireRowEvents();
}

function wireRowEvents() {
  document.querySelectorAll(".cart-item").forEach((row) => {
    const id = row.dataset.id;
    const input = row.querySelector(".qty-input");
    row.querySelector(".qty-minus").addEventListener("click", () => {
      const next = Math.max(1, (parseInt(input.value) || 1) - 1);
      input.value = next;
      Cart.setQty(id, next);
    });
    row.querySelector(".qty-plus").addEventListener("click", () => {
      const next = (parseInt(input.value) || 1) + 1;
      input.value = next;
      Cart.setQty(id, next);
    });
    input.addEventListener("change", () => Cart.setQty(id, Math.max(1, parseInt(input.value) || 1)));
    row.querySelector(".remove-item").addEventListener("click", () => {
      Cart.remove(id);
      toast.info("Item removed from cart");
    });
  });
}

document.getElementById("clear-cart-btn").addEventListener("click", () => {
  if (confirm("Clear all items from your cart?")) {
    Cart.clear();
    toast.info("Cart cleared");
  }
});

window.addEventListener("cart:changed", render);
render();
