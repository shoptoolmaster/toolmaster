import { initPageShell } from "../components/page-shell.js";
import { getAboutGalleryImages } from "../services/image-link-service.js";
import { initCarousel } from "../components/carousel.js";

initPageShell("about.html");

getAboutGalleryImages()
  .then((images) => {
    const section = document.getElementById("about-gallery-section");
    const container = document.getElementById("about-carousel");
    if (!images || !images.length) {
      section.style.display = "none"; // no gallery images added yet — hide the section entirely
      return;
    }
    initCarousel(container, images);
  })
  .catch(() => {
    document.getElementById("about-gallery-section").style.display = "none";
  });
