// ============================================================================
// FOOTER COMPONENT
// ============================================================================

export function footerHTML() {
  const year = new Date().getFullYear();
  return `
  <footer class="site-footer">
    <div class="hazard-stripe"></div>
    <div class="container">
      <div class="footer-top">
        <div class="footer-brand">
          <a href="index.html" class="navbar-logo"><span class="mark">TW</span> ToolMaster</a>
          <p>Industrial safety equipment, catalogued and quoted for procurement teams that can't afford guesswork.</p>
        </div>
        <div class="footer-col">
          <h5>Shop</h5>
          <a href="categories.html">Categories</a>
          <a href="search.html">Search products</a>
          <a href="cart.html">Cart</a>
        </div>
        <div class="footer-col">
          <h5>Company</h5>
          <a href="about.html">About us</a>
          <a href="contact.html">Contact</a>
        </div>
        <div class="footer-col">
          <h5>Legal</h5>
          <a href="privacy.html">Privacy policy</a>
          <a href="terms.html">Terms &amp; conditions</a>
        </div>
      </div>
      <div class="footer-bottom">
        <span>&copy; ${year} ToolMaster. All rights reserved.</span>
        <div class="footer-social" id="footer-social"></div>
      </div>
    </div>
  </footer>`;
}
