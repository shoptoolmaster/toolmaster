import { bootAdminPage } from "./admin-page-boot.js";
import { getAllOrders } from "../services/order-service.js";
import { getAllProducts } from "../services/product-service.js";
import { getAllCategories } from "../services/category-service.js";
import { getRecentActivity } from "../services/settings-service.js";
import { formatCurrency, formatDateTime, escapeHtml } from "../utils/helpers.js";

const mount = await bootAdminPage("dashboard.html", "Dashboard");

mount.innerHTML = `
  <div class="grid-4" id="stat-cards" style="margin-bottom:var(--space-5)">
    ${Array.from({ length: 4 }).map(() => `<div class="card stat-card skeleton" style="height:90px"></div>`).join("")}
  </div>

  <div class="grid-2" style="margin-bottom:var(--space-5)">
    <div class="card admin-panel">
      <div class="admin-panel-head"><h3>Orders — last 14 days</h3></div>
      <canvas id="orders-chart" height="200"></canvas>
    </div>
    <div class="card admin-panel">
      <div class="admin-panel-head"><h3>Order status breakdown</h3></div>
      <canvas id="status-chart" height="200"></canvas>
      <div class="chart-legend" id="status-legend"></div>
    </div>
  </div>

  <div class="grid-2">
    <div class="card admin-panel">
      <div class="admin-panel-head"><h3>Recent orders</h3><a href="orders.html" class="btn btn-ghost btn-sm">View all</a></div>
      <div id="recent-orders"></div>
    </div>
    <div class="card admin-panel">
      <div class="admin-panel-head"><h3>Recent products</h3><a href="products.html" class="btn btn-ghost btn-sm">View all</a></div>
      <div id="recent-products"></div>
    </div>
  </div>

  <div class="card admin-panel">
    <div class="admin-panel-head"><h3>Latest activity</h3><a href="activity.html" class="btn btn-ghost btn-sm">View all</a></div>
    <div id="activity-feed"></div>
  </div>
`;

load();

async function load() {
  try {
    const [orders, products, categories, activity] = await Promise.all([
      getAllOrders(), getAllProducts(), getAllCategories(), getRecentActivity(8)
    ]);
    renderStats(orders, products, categories);
    renderCharts(orders);
    renderRecentOrders(orders.slice(0, 6));
    renderRecentProducts(products.slice(0, 6));
    renderActivity(activity);
  } catch (e) {
    console.error(e);
    mount.innerHTML = `<div class="empty-state"><h3>Couldn't load dashboard data</h3><p>Check your Firebase configuration and security rules.</p></div>`;
  }
}

function renderStats(orders, products, categories) {
  const today = new Date(); today.setHours(0, 0, 0, 0);
  const weekAgo = new Date(today); weekAgo.setDate(weekAgo.getDate() - 7);
  const monthAgo = new Date(today); monthAgo.setMonth(monthAgo.getMonth() - 1);
  const dateOf = (o) => o.createdAt?.toDate ? o.createdAt.toDate() : new Date(o.createdAt || 0);

  const pending = orders.filter((o) => o.status === "pending").length;
  const completed = orders.filter((o) => o.status === "completed").length;
  const cancelled = orders.filter((o) => o.status === "cancelled").length;
  const todayCount = orders.filter((o) => dateOf(o) >= today).length;
  const weekCount = orders.filter((o) => dateOf(o) >= weekAgo).length;
  const monthCount = orders.filter((o) => dateOf(o) >= monthAgo).length;

  const cards = [
    { label: "Total products", value: products.length },
    { label: "Total categories", value: categories.length },
    { label: "Pending orders", value: pending },
    { label: "Completed orders", value: completed },
    { label: "Cancelled orders", value: cancelled },
    { label: "Today's orders", value: todayCount },
    { label: "This week", value: weekCount },
    { label: "This month", value: monthCount }
  ];

  document.getElementById("stat-cards").innerHTML = cards.slice(0, 4).map(statCardHTML).join("");
  // Insert the remaining four in a second row for full visibility.
  const secondRow = document.createElement("div");
  secondRow.className = "grid-4";
  secondRow.style.marginBottom = "var(--space-5)";
  secondRow.innerHTML = cards.slice(4).map(statCardHTML).join("");
  document.getElementById("stat-cards").after(secondRow);
}

function statCardHTML(c) {
  return `<div class="card stat-card"><span class="label">${c.label}</span><span class="value">${c.value}</span></div>`;
}

function renderCharts(orders) {
  const days = Array.from({ length: 14 }).map((_, i) => {
    const d = new Date(); d.setHours(0, 0, 0, 0); d.setDate(d.getDate() - (13 - i));
    return d;
  });
  const dateOf = (o) => o.createdAt?.toDate ? o.createdAt.toDate() : new Date(o.createdAt || 0);
  const counts = days.map((d) => {
    const next = new Date(d); next.setDate(next.getDate() + 1);
    return orders.filter((o) => { const od = dateOf(o); return od >= d && od < next; }).length;
  });

  const styles = getComputedStyle(document.documentElement);
  const amber = styles.getPropertyValue("--brand-amber").trim();
  const grid = styles.getPropertyValue("--grid-line").trim();
  const text = styles.getPropertyValue("--text-tertiary").trim();

  new Chart(document.getElementById("orders-chart"), {
    type: "line",
    data: {
      labels: days.map((d) => d.toLocaleDateString("en-IN", { day: "2-digit", month: "short" })),
      datasets: [{
        data: counts, borderColor: amber, backgroundColor: amber + "22",
        fill: true, tension: 0.35, pointRadius: 0, borderWidth: 2
      }]
    },
    options: {
      plugins: { legend: { display: false } },
      scales: {
        x: { grid: { color: grid }, ticks: { color: text, font: { size: 10 } } },
        y: { grid: { color: grid }, ticks: { color: text, precision: 0 } }
      }
    }
  });

  const statuses = ["pending", "contacted", "approved", "completed", "cancelled"];
  const colors = ["#E5A845", "#5B9DE0", amber, "#2FBE73", "#E5484D"];
  const statusCounts = statuses.map((s) => orders.filter((o) => o.status === s).length);

  new Chart(document.getElementById("status-chart"), {
    type: "doughnut",
    data: { labels: statuses, datasets: [{ data: statusCounts, backgroundColor: colors, borderWidth: 0 }] },
    options: { plugins: { legend: { display: false } }, cutout: "68%" }
  });

  document.getElementById("status-legend").innerHTML = statuses.map((s, i) =>
    `<span><i style="background:${colors[i]}"></i>${s} (${statusCounts[i]})</span>`
  ).join("");
}

function renderRecentOrders(orders) {
  const el = document.getElementById("recent-orders");
  el.innerHTML = orders.length ? orders.map((o) => `
    <div class="activity-item">
      <span class="activity-dot" style="background:var(--brand-amber)"></span>
      <div style="flex:1">
        <div><b class="mono">${o.orderNumber}</b> — ${escapeHtml(o.customer?.name || "")}</div>
        <div class="time">${formatDateTime(o.createdAt)} · ${formatCurrency(o.total)} · <span class="status-${o.status}">${o.status}</span></div>
      </div>
    </div>
  `).join("") : `<p class="text-tertiary" style="padding:12px 0">No orders yet.</p>`;
}

function renderRecentProducts(products) {
  const el = document.getElementById("recent-products");
  el.innerHTML = products.length ? products.map((p) => `
    <div class="activity-item">
      <img src="${p.images?.[0] || ""}" class="thumb" style="border-radius:6px" alt="">
      <div style="flex:1">
        <div><b>${escapeHtml(p.name)}</b></div>
        <div class="time">${escapeHtml(p.sku || "")} · ${formatDateTime(p.createdAt)}</div>
      </div>
    </div>
  `).join("") : `<p class="text-tertiary" style="padding:12px 0">No products yet.</p>`;
}

function renderActivity(activity) {
  const el = document.getElementById("activity-feed");
  el.innerHTML = activity.length ? activity.map((a) => `
    <div class="activity-item">
      <span class="activity-dot"></span>
      <div><div>${escapeHtml(a.message)}</div><div class="time">${formatDateTime(a.createdAt)}</div></div>
    </div>
  `).join("") : `<p class="text-tertiary" style="padding:12px 0">No activity recorded yet.</p>`;
}
