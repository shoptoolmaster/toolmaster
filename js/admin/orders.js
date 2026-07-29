import { bootAdminPage } from "./admin-page-boot.js";
import { getAllOrders, updateOrderStatus, deleteOrder, bulkUpdateStatus, bulkDelete, filterOrders } from "../services/order-service.js";
import { formatCurrency, formatDateTime, escapeHtml, csvFromRows, downloadFile } from "../utils/helpers.js";
import { toast } from "../utils/toast.js";
import { logActivity } from "../services/settings-service.js";

const mount = await bootAdminPage("orders.html", "Orders");

mount.innerHTML = `
  <div class="table-toolbar">
    <div class="search-bar"><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="11" cy="11" r="7"/><path d="M21 21l-4.3-4.3"/></svg><input type="text" id="o-search" placeholder="Order #, name, phone, email..."></div>
    <div style="display:flex;gap:10px;flex-wrap:wrap">
      <select id="o-status-filter" style="padding:9px 12px;border-radius:8px;border:1px solid var(--border);background:var(--bg-raised);color:var(--text-primary)">
        <option value="">All statuses</option>
        <option value="pending">Pending</option>
        <option value="contacted">Contacted</option>
        <option value="approved">Approved</option>
        <option value="completed">Completed</option>
        <option value="cancelled">Cancelled</option>
      </select>
      <select id="o-date-filter" style="padding:9px 12px;border-radius:8px;border:1px solid var(--border);background:var(--bg-raised);color:var(--text-primary)">
        <option value="">All time</option>
        <option value="today">Today</option>
        <option value="yesterday">Yesterday</option>
        <option value="week">This week</option>
        <option value="month">This month</option>
      </select>
      <button class="btn btn-secondary" id="export-csv-btn">Export CSV</button>
    </div>
  </div>

  <div class="card admin-panel" id="bulk-bar" style="display:none">
    <div style="display:flex;align-items:center;gap:12px;flex-wrap:wrap">
      <span id="bulk-count" style="font-size:13px;font-weight:600"></span>
      <select id="bulk-status-select" style="padding:7px 10px;border-radius:8px;border:1px solid var(--border);background:var(--bg-raised);color:var(--text-primary)">
        <option value="pending">Set: Pending</option>
        <option value="contacted">Set: Contacted</option>
        <option value="approved">Set: Approved</option>
        <option value="completed">Set: Completed</option>
        <option value="cancelled">Set: Cancelled</option>
      </select>
      <button class="btn btn-secondary btn-sm" id="bulk-apply-status">Apply</button>
      <button class="btn btn-danger btn-sm" id="bulk-delete">Delete selected</button>
    </div>
  </div>

  <div class="card admin-panel">
    <table class="data-table">
      <thead><tr>
        <th><input type="checkbox" id="select-all"></th>
        <th>Order #</th><th>Customer</th><th>Company</th><th>Total</th><th>Status</th><th>Date</th><th></th>
      </tr></thead>
      <tbody id="o-rows"></tbody>
    </table>
    <div id="o-empty" style="display:none" class="empty-state"><h3>No orders found</h3><p>Orders placed through the storefront will appear here.</p></div>
  </div>
`;

let orders = [];
const selected = new Set();

async function load() {
  document.getElementById("o-rows").innerHTML = `<tr><td colspan="8"><div class="skeleton" style="height:40px"></div></td></tr>`;
  orders = await getAllOrders();
  render();
}

function dateRangeFor(key) {
  const now = new Date();
  const startOfToday = new Date(now); startOfToday.setHours(0, 0, 0, 0);
  switch (key) {
    case "today": return { from: startOfToday, to: now };
    case "yesterday": {
      const y = new Date(startOfToday); y.setDate(y.getDate() - 1);
      return { from: y, to: startOfToday };
    }
    case "week": { const w = new Date(startOfToday); w.setDate(w.getDate() - 7); return { from: w, to: now }; }
    case "month": { const m = new Date(startOfToday); m.setMonth(m.getMonth() - 1); return { from: m, to: now }; }
    default: return {};
  }
}

function render() {
  const search = document.getElementById("o-search").value.trim();
  const status = document.getElementById("o-status-filter").value;
  const { from, to } = dateRangeFor(document.getElementById("o-date-filter").value);
  const filtered = filterOrders(orders, { search, status, dateFrom: from, dateTo: to });

  document.getElementById("o-empty").style.display = filtered.length ? "none" : "block";
  document.getElementById("o-rows").innerHTML = filtered.map((o) => `
    <tr data-id="${o.id}">
      <td><input type="checkbox" class="row-check" ${selected.has(o.id) ? "checked" : ""}></td>
      <td class="mono">${o.orderNumber}</td>
      <td>${escapeHtml(o.customer?.name || "")}<div class="text-tertiary" style="font-size:12px">${escapeHtml(o.customer?.phone || "")}</div></td>
      <td>${escapeHtml(o.customer?.company || "-")}</td>
      <td class="mono">${formatCurrency(o.total)}</td>
      <td>
        <select class="status-select status-${o.status}" data-id="${o.id}">
          ${["pending", "contacted", "approved", "completed", "cancelled"].map((s) => `<option value="${s}" ${o.status === s ? "selected" : ""}>${s[0].toUpperCase() + s.slice(1)}</option>`).join("")}
        </select>
      </td>
      <td class="text-tertiary">${formatDateTime(o.createdAt)}</td>
      <td class="row-actions">
        <button class="btn btn-icon btn-secondary view-btn" title="View / Print"><svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/><circle cx="12" cy="12" r="3"/></svg></button>
        <button class="btn btn-icon btn-danger delete-btn" title="Delete"><svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M3 6h18M8 6V4a2 2 0 012-2h4a2 2 0 012 2v2m3 0v14a2 2 0 01-2 2H7a2 2 0 01-2-2V6h14z"/></svg></button>
      </td>
    </tr>
  `).join("");

  document.querySelectorAll("#o-rows tr").forEach((row) => {
    const id = row.dataset.id;
    const order = filtered.find((o) => o.id === id);
    row.querySelector(".row-check").addEventListener("change", (e) => {
      if (e.target.checked) selected.add(id); else selected.delete(id);
      syncBulkBar();
    });
    row.querySelector(".status-select").addEventListener("change", async (e) => {
      const newStatus = e.target.value;
      e.target.className = `status-select status-${newStatus}`;
      await updateOrderStatus(id, newStatus);
      order.status = newStatus;
      await logActivity(`Order ${order.orderNumber} marked ${newStatus}`);
      toast.success(`Order ${order.orderNumber} marked ${newStatus}`);
    });
    row.querySelector(".view-btn").addEventListener("click", () => openOrderDetail(order));
    row.querySelector(".delete-btn").addEventListener("click", () => confirmDeleteOrder(order));
  });

  syncBulkBar();
}

function syncBulkBar() {
  const bar = document.getElementById("bulk-bar");
  bar.style.display = selected.size ? "block" : "none";
  document.getElementById("bulk-count").textContent = `${selected.size} selected`;
}

document.getElementById("select-all").addEventListener("change", (e) => {
  document.querySelectorAll(".row-check").forEach((cb) => {
    cb.checked = e.target.checked;
    const id = cb.closest("tr").dataset.id;
    if (e.target.checked) selected.add(id); else selected.delete(id);
  });
  syncBulkBar();
});

document.getElementById("o-search").addEventListener("input", render);
document.getElementById("o-status-filter").addEventListener("change", render);
document.getElementById("o-date-filter").addEventListener("change", render);

document.getElementById("bulk-apply-status").addEventListener("click", async () => {
  const status = document.getElementById("bulk-status-select").value;
  await bulkUpdateStatus([...selected], status);
  toast.success(`${selected.size} orders marked ${status}`);
  selected.clear();
  load();
});

document.getElementById("bulk-delete").addEventListener("click", async () => {
  if (!confirm(`Delete ${selected.size} selected orders? This cannot be undone.`)) return;
  await bulkDelete([...selected]);
  toast.success("Selected orders deleted");
  selected.clear();
  load();
});

document.getElementById("export-csv-btn").addEventListener("click", () => {
  const rows = orders.map((o) => [
    o.orderNumber, o.customer?.name, o.customer?.company, o.customer?.phone, o.customer?.email,
    o.status, o.total, formatDateTime(o.createdAt)
  ]);
  const csv = csvFromRows(["Order Number", "Customer", "Company", "Phone", "Email", "Status", "Total", "Date"], rows);
  downloadFile(`ToolMaster-orders-${Date.now()}.csv`, csv);
  toast.success("CSV exported");
});

function confirmDeleteOrder(order) {
  if (!confirm(`Delete order ${order.orderNumber}? This cannot be undone.`)) return;
  deleteOrder(order.id).then(() => {
    toast.success("Order deleted");
    load();
  }).catch(() => toast.error("Couldn't delete order"));
}

function openOrderDetail(order) {
  const overlay = document.createElement("div");
  overlay.className = "modal-overlay";
  const itemsRows = (order.items || []).map((i) => `
    <tr><td>${escapeHtml(i.name)}</td><td class="mono">${escapeHtml(i.sku || "-")}</td><td>${i.qty}</td><td class="mono">${formatCurrency(i.price)}</td><td class="mono">${formatCurrency(i.price * i.qty)}</td></tr>
  `).join("");

  overlay.innerHTML = `
    <div class="modal modal-lg" id="order-print-area">
      <div class="modal-header"><h3>Order ${order.orderNumber}</h3><button class="btn btn-icon btn-ghost" id="modal-close">✕</button></div>
      <div class="modal-body">
        <div class="grid-2" style="margin-bottom:var(--space-5)">
          <div>
            <h4 style="font-size:13px;color:var(--text-tertiary);margin-bottom:8px">Customer</h4>
            <p>${escapeHtml(order.customer?.name || "")}</p>
            <p class="text-secondary">${escapeHtml(order.customer?.company || "")}</p>
            <p class="text-secondary">${escapeHtml(order.customer?.phone || "")} · ${escapeHtml(order.customer?.email || "")}</p>
          </div>
          <div>
            <h4 style="font-size:13px;color:var(--text-tertiary);margin-bottom:8px">Shipping address</h4>
            <p class="text-secondary">${escapeHtml(order.shipping?.address || "")}</p>
            <p class="text-secondary">${escapeHtml(order.shipping?.city || "")}, ${escapeHtml(order.shipping?.state || "")} ${escapeHtml(order.shipping?.pincode || "")}</p>
            <p class="text-secondary">${escapeHtml(order.shipping?.country || "")}</p>
          </div>
        </div>
        ${order.notes ? `<p style="margin-bottom:var(--space-4)"><b>Notes:</b> ${escapeHtml(order.notes)}</p>` : ""}
        <table class="data-table">
          <thead><tr><th>Product</th><th>SKU</th><th>Qty</th><th>Price</th><th>Subtotal</th></tr></thead>
          <tbody>${itemsRows}</tbody>
        </table>
        <div style="text-align:right;margin-top:var(--space-4);font-size:16px;font-weight:700">Total: ${formatCurrency(order.total)}</div>
      </div>
      <div class="modal-footer">
        <button class="btn btn-secondary" id="print-order-btn">Print</button>
        <button class="btn btn-primary" id="modal-close-2">Close</button>
      </div>
    </div>`;
  document.body.appendChild(overlay);
  requestAnimationFrame(() => overlay.classList.add("is-open"));
  const close = () => { overlay.classList.remove("is-open"); setTimeout(() => overlay.remove(), 200); };
  overlay.querySelector("#modal-close").addEventListener("click", close);
  overlay.querySelector("#modal-close-2").addEventListener("click", close);
  overlay.querySelector("#print-order-btn").addEventListener("click", () => {
    const printWindow = window.open("", "_blank");
    printWindow.document.write(`<html><head><title>${order.orderNumber}</title></head><body>${document.getElementById("order-print-area").innerHTML}</body></html>`);
    printWindow.document.close();
    printWindow.print();
  });
}

load();
