// ============================================================================
// IMAGE LINK FIELD (shared admin UI helper)
// Renders a "paste an image URL" field with a live preview, used everywhere
// an admin page needs exactly one image link (category image, brand logo,
// testimonial photo, site logo/favicon/banner). Product galleries (many
// images, reorderable) have their own inline UI in admin/products.js.
// ============================================================================
import { toast } from "../utils/toast.js";

/**
 * @param {string} label   Field label text.
 * @param {string} fieldId Unique id prefix for the generated inputs.
 * @param {string} initialUrl Existing URL, if editing.
 * @param {number} previewHeight Preview thumbnail max-height in px.
 * @param {boolean} round Whether the preview should be circular (for photos/avatars).
 * @returns {string} HTML markup to insert into a modal/panel body.
 */
export function imageLinkFieldHTML(label, fieldId, initialUrl = "", previewHeight = 80, round = false) {
  const radius = round ? "50%" : "8px";
  return `
    <div class="field">
      <label>${label}</label>
      <div id="${fieldId}-preview" style="margin-bottom:8px">
        ${initialUrl ? `<img src="${initialUrl}" style="display:block;max-width:100%;max-height:${previewHeight}px;object-fit:contain;border-radius:${radius}">` : `<p class="text-tertiary" style="font-size:12px">No image set</p>`}
      </div>
      <div style="display:flex;gap:8px">
        <input type="url" id="${fieldId}-input" value="${initialUrl}" placeholder="https://example.com/image.jpg" style="flex:1;padding:10px 12px;border-radius:8px;border:1px solid var(--border);background:var(--bg-raised);color:var(--text-primary)">
        <button type="button" class="btn btn-secondary" id="${fieldId}-preview-btn">Preview</button>
      </div>
    </div>`;
}

/**
 * Wires up the live-preview behaviour for a field rendered with imageLinkFieldHTML.
 * Call once after the markup is in the DOM. Returns a getter for the current URL.
 * @param {HTMLElement} scope Container to query within (e.g. the modal overlay).
 * @param {string} fieldId Same prefix passed to imageLinkFieldHTML.
 * @param {number} previewHeight
 * @param {boolean} round
 * @returns {() => string}
 */
export function wireImageLinkField(scope, fieldId, previewHeight = 80, round = false) {
  const radius = round ? "50%" : "8px";
  const input = scope.querySelector(`#${fieldId}-input`);
  const preview = scope.querySelector(`#${fieldId}-preview`);
  const btn = scope.querySelector(`#${fieldId}-preview-btn`);

  function updatePreview() {
    const url = input.value.trim();
    if (!url) {
      preview.innerHTML = `<p class="text-tertiary" style="font-size:12px">No image set</p>`;
      return;
    }
    try {
      new URL(url);
    } catch {
      toast.error("Enter a valid image URL");
      return;
    }
    preview.innerHTML = `<img src="${url}" style="display:block;max-width:100%;max-height:${previewHeight}px;object-fit:contain;border-radius:${radius}" onerror="this.replaceWith(Object.assign(document.createElement('p'),{className:'text-tertiary',textContent:'Could not load that URL'}))">`;
  }

  btn.addEventListener("click", updatePreview);
  input.addEventListener("blur", updatePreview);

  return () => input.value.trim();
}
