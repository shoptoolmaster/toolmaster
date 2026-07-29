import { initPageShell } from "../components/page-shell.js";
import { Cart } from "../utils/cart.js";
import { formatCurrency, escapeHtml } from "../utils/helpers.js";
import { toast } from "../utils/toast.js";
import { createOrder } from "../services/order-service.js";
import { sendOrderEmails } from "../services/email-service.js";
import { getSettings } from "../services/settings-service.js";
import { logActivity } from "../services/settings-service.js";

initPageShell();

const items = Cart.getItems();
const form = document.getElementById("checkout-form");

if (!items.length) {
  document.getElementById("checkout-empty").style.display = "block";
  form.style.display = "none";
} else {
  renderSummary();
}

function renderSummary() {
  document.getElementById("checkout-items").innerHTML = items.map((i) => `
    <div style="display:flex;justify-content:space-between;padding:8px 0;border-bottom:1px solid var(--border);font-size:13px">
      <span>${escapeHtml(i.name)} <span class="text-tertiary">×${i.qty}</span></span>
      <span class="mono">${formatCurrency((i.discountPrice || i.price) * i.qty)}</span>
    </div>
  `).join("");
  document.getElementById("checkout-subtotal").textContent = formatCurrency(Cart.subtotal());
  document.getElementById("checkout-total").textContent = formatCurrency(Cart.subtotal());
}

form?.addEventListener("submit", async (e) => {
  e.preventDefault();
  if (!validate()) return;

  const submitBtn = document.getElementById("submit-btn");
  submitBtn.disabled = true;
  submitBtn.innerHTML = `<span class="spinner"></span> Submitting...`;

  const customer = {
    name: val("f-name"), company: val("f-company"), phone: val("f-phone"),
    email: val("f-email")
  };
  const shipping = {
    address: val("f-address"), city: val("f-city"), state: val("f-state"),
    country: val("f-country"), pincode: val("f-pincode")
  };
  const notes = val("f-notes");
  const total = Cart.subtotal();
  const orderItems = items.map((i) => ({ id: i.id, name: i.name, sku: i.sku || "", qty: i.qty, price: i.discountPrice || i.price }));

  try {
    const order = await createOrder({ customer, shipping, notes, items: orderItems, total });

    // Email is best-effort - the order above is already saved regardless of outcome.
    let businessEmail;
    try { businessEmail = (await getSettings())?.email; } catch { /* use fallback */ }
    const emailResult = await sendOrderEmails({ order, customer, items: orderItems, total, businessEmail });

    await logActivity(`New order ${order.orderNumber} placed by ${customer.name}`, "system", "order");

    Cart.clear();
    form.style.display = "none";
    document.getElementById("checkout-success").style.display = "block";
    document.getElementById("success-order-number").textContent = order.orderNumber;

    if (!emailResult.customerSent && !emailResult.businessSent) {
      toast.info("Order saved. Email notifications couldn't be sent, but our team will still see your request in the dashboard.");
    } else {
      toast.success("Quote request submitted successfully");
    }
  } catch (err) {
    console.error(err);
    toast.error("Couldn't submit your request. Please check your connection and try again.");
    submitBtn.disabled = false;
    submitBtn.textContent = "Submit quote request";
  }
});

function validate() {
  const required = ["f-name", "f-phone", "f-email", "f-city", "f-state", "f-country", "f-pincode"];
  let valid = true;
  required.forEach((id) => {
    const el = document.getElementById(id);
    const field = el.closest(".field");
    if (!el.value.trim()) {
      field.classList.add("has-error");
      valid = false;
    } else {
      field.classList.remove("has-error");
    }
  });
  const email = val("f-email");
  if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    document.getElementById("f-email").closest(".field").classList.add("has-error");
    valid = false;
  }
  if (!valid) toast.error("Please fill in all required fields correctly");
  return valid;
}

function val(id) {
  return document.getElementById(id).value.trim();
}
