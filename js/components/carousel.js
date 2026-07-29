// ============================================================================
// IMAGE CAROUSEL COMPONENT
// A small, dependency-free carousel used on the About page. Images are
// shuffled into a random order each time it's built, then auto-advance with
// prev/next arrows and dot indicators. Pauses autoplay while hovered.
// ============================================================================

function shuffle(arr) {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

/**
 * Renders a carousel into the given container.
 * @param {HTMLElement} container
 * @param {string[]} images
 * @param {{intervalMs?: number}} options
 */
export function initCarousel(container, images, { intervalMs = 4500 } = {}) {
  if (!container || !images?.length) return;
  const slides = shuffle(images);
  let current = 0;
  let timer = null;

  container.innerHTML = `
    <div class="carousel-track">
      ${slides.map((src, i) => `<div class="carousel-slide ${i === 0 ? "active" : ""}"><img src="${src}" alt="Gallery image ${i + 1}" loading="${i === 0 ? "eager" : "lazy"}"></div>`).join("")}
    </div>
    ${slides.length > 1 ? `
      <button class="carousel-arrow prev" aria-label="Previous image">
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M15 18l-6-6 6-6"/></svg>
      </button>
      <button class="carousel-arrow next" aria-label="Next image">
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M9 18l6-6-6-6"/></svg>
      </button>
      <div class="carousel-dots">
        ${slides.map((_, i) => `<button class="carousel-dot ${i === 0 ? "active" : ""}" data-idx="${i}" aria-label="Go to image ${i + 1}"></button>`).join("")}
      </div>
    ` : ""}
  `;

  const slideEls = container.querySelectorAll(".carousel-slide");
  const dotEls = container.querySelectorAll(".carousel-dot");

  function goTo(idx) {
    current = (idx + slides.length) % slides.length;
    slideEls.forEach((el, i) => el.classList.toggle("active", i === current));
    dotEls.forEach((el, i) => el.classList.toggle("active", i === current));
  }

  function next() { goTo(current + 1); }
  function prev() { goTo(current - 1); }

  function startAutoplay() {
    if (slides.length <= 1) return;
    stopAutoplay();
    timer = setInterval(next, intervalMs);
  }
  function stopAutoplay() {
    if (timer) clearInterval(timer);
    timer = null;
  }

  container.querySelector(".carousel-arrow.next")?.addEventListener("click", () => { next(); startAutoplay(); });
  container.querySelector(".carousel-arrow.prev")?.addEventListener("click", () => { prev(); startAutoplay(); });
  dotEls.forEach((dot) => dot.addEventListener("click", () => { goTo(Number(dot.dataset.idx)); startAutoplay(); }));

  container.addEventListener("mouseenter", stopAutoplay);
  container.addEventListener("mouseleave", startAutoplay);

  startAutoplay();
}
