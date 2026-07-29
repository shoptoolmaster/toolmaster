// ============================================================================
// CART (persisted to localStorage)
// ============================================================================

const CART_KEY = "ToolMaster_cart_v1";

function read() {
  try {
    return JSON.parse(localStorage.getItem(CART_KEY)) || [];
  } catch {
    return [];
  }
}

function write(items) {
  localStorage.setItem(CART_KEY, JSON.stringify(items));
  window.dispatchEvent(new CustomEvent("cart:changed", { detail: { items } }));
}

export const Cart = {
  getItems() {
    return read();
  },

  count() {
    return read().reduce((sum, i) => sum + i.qty, 0);
  },

  subtotal() {
    return read().reduce((sum, i) => sum + i.qty * (i.discountPrice || i.price), 0);
  },

  add(product, qty = 1) {
    const items = read();
    const existing = items.find((i) => i.id === product.id);
    if (existing) {
      existing.qty += qty;
    } else {
      items.push({
        id: product.id,
        name: product.name,
        sku: product.sku,
        price: product.price,
        discountPrice: product.discountPrice || null,
        image: product.images?.[0] || "",
        qty
      });
    }
    write(items);
  },

  setQty(id, qty) {
    let items = read();
    if (qty <= 0) {
      items = items.filter((i) => i.id !== id);
    } else {
      const item = items.find((i) => i.id === id);
      if (item) item.qty = qty;
    }
    write(items);
  },

  remove(id) {
    write(read().filter((i) => i.id !== id));
  },

  clear() {
    write([]);
  }
};
