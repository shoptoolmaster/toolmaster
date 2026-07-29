// ============================================================================
// TOAST NOTIFICATIONS
// ============================================================================

function ensureStack() {
  let stack = document.querySelector(".toast-stack");
  if (!stack) {
    stack = document.createElement("div");
    stack.className = "toast-stack";
    document.body.appendChild(stack);
  }
  return stack;
}

const ICONS = {
  success: `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M20 6L9 17l-5-5"/></svg>`,
  error: `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="10"/><path d="M15 9l-6 6M9 9l6 6"/></svg>`,
  info: `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="10"/><path d="M12 16v-4M12 8h.01"/></svg>`
};

/**
 * Show a toast notification.
 * @param {string} message
 * @param {"success"|"error"|"info"} type
 * @param {number} duration ms before auto-dismiss
 */
export function showToast(message, type = "info", duration = 4200) {
  const stack = ensureStack();
  const el = document.createElement("div");
  el.className = `toast ${type}`;
  el.innerHTML = `<span style="color:var(--brand-${type === "success" ? "green" : type === "error" ? "red" : "amber"})">${ICONS[type] || ICONS.info}</span><span>${message}</span>`;
  stack.appendChild(el);

  const remove = () => {
    el.classList.add("leaving");
    setTimeout(() => el.remove(), 200);
  };
  setTimeout(remove, duration);
  el.addEventListener("click", remove);
}

export const toast = {
  success: (msg, d) => showToast(msg, "success", d),
  error: (msg, d) => showToast(msg, "error", d),
  info: (msg, d) => showToast(msg, "info", d)
};
