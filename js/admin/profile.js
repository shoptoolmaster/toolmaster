import { bootAdminPage } from "./admin-page-boot.js";
import { auth, sendPasswordResetEmail } from "../firebase/firebase-init.js";
import { toast } from "../utils/toast.js";
import { initialsOf } from "../utils/helpers.js";

const mount = await bootAdminPage("profile.html", "Profile");
const currentUser = auth.currentUser;

mount.innerHTML = `
  <div class="card admin-panel" style="max-width:520px">
    <div style="display:flex;align-items:center;gap:16px;margin-bottom:var(--space-5)">
      <div class="admin-avatar" style="width:56px;height:56px;font-size:20px">${initialsOf((currentUser?.email || "?").split("@")[0].replace(/[._]/g, " "))}</div>
      <div>
        <div style="font-weight:700;font-size:16px">${currentUser?.email || "—"}</div>
        <div class="text-tertiary" style="font-size:13px">Administrator</div>
      </div>
    </div>
    <div class="field"><label>Account created</label><input type="text" disabled value="${currentUser?.metadata?.creationTime || "—"}"></div>
    <div class="field"><label>Last sign in</label><input type="text" disabled value="${currentUser?.metadata?.lastSignInTime || "—"}"></div>
    <button class="btn btn-secondary" id="reset-pw-btn">Send password reset email</button>
  </div>
`;

document.getElementById("reset-pw-btn").addEventListener("click", async () => {
  if (!currentUser?.email) return;
  try {
    await sendPasswordResetEmail(auth, currentUser.email);
    toast.success("Password reset email sent");
  } catch {
    toast.error("Couldn't send reset email");
  }
});
