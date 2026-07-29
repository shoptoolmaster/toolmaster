// ============================================================================
// ADMIN PAGE BOOTSTRAP
// Call at the top of every admin page controller to mount the shell,
// enforce auth, and get back the #admin-content-mount element to render into.
// ============================================================================
import { requireAdmin } from "./auth-guard.js";
import { adminShellHTML, initAdminShell } from "./admin-shell.js";

export async function bootAdminPage(activeFile, title) {
  const user = await requireAdmin();
  document.getElementById("admin-root").innerHTML = adminShellHTML(activeFile, title);
  initAdminShell(user);
  return document.getElementById("admin-content-mount");
}
