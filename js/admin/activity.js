import { bootAdminPage } from "./admin-page-boot.js";
import { getRecentActivity } from "../services/settings-service.js";
import { formatDateTime, escapeHtml } from "../utils/helpers.js";

const mount = await bootAdminPage("activity.html", "Activity Log");

mount.innerHTML = `
  <div class="card admin-panel">
    <div class="admin-panel-head"><h3>All recent activity</h3></div>
    <div id="activity-list"><div class="skeleton" style="height:40px"></div></div>
  </div>
`;

getRecentActivity(100).then((activity) => {
  document.getElementById("activity-list").innerHTML = activity.length
    ? activity.map((a) => `
      <div class="activity-item">
        <span class="activity-dot"></span>
        <div><div>${escapeHtml(a.message)}</div><div class="time">${formatDateTime(a.createdAt)} · ${escapeHtml(a.actor || "system")}</div></div>
      </div>
    `).join("")
    : `<p class="text-tertiary" style="padding:12px 0">No activity recorded yet. Actions like creating products or updating orders will show up here.</p>`;
}).catch(() => {
  document.getElementById("activity-list").innerHTML = `<p class="text-tertiary">Couldn't load activity log.</p>`;
});
