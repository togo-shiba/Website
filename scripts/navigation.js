(() => {
  function updateNavigationVisibility() {
    document.body.classList.toggle("nav-scrolled", window.scrollY > 5);
  }

  window.addEventListener("scroll", updateNavigationVisibility, {
    passive: true
  });

  updateNavigationVisibility();
})();

// =========================================
// MOBILE: SHOW ONLY HOME NAVIGATION TAB
// =========================================

function updateMobileNavigation() {
  const navItems = document.querySelectorAll(
    ".navbar .navbar-nav > .nav-item"
  );

  navItems.forEach((item) => {
    const link = item.querySelector(".nav-link");
    const isHome = link?.textContent.trim() === "Home";

    if (window.innerWidth <= 768) {
      item.style.display = isHome ? "block" : "none";
    } else {
      item.style.display = "";
    }
  });
}

window.addEventListener("DOMContentLoaded", updateMobileNavigation);
window.addEventListener("resize", updateMobileNavigation);