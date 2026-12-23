
(() => {
  function updateNavigationVisibility() {
    document.body.classList.toggle(
      "nav-scrolled",
      window.scrollY > 5
    );
  }

  window.addEventListener("scroll", updateNavigationVisibility, {
    passive: true
  });

  updateNavigationVisibility();
})();
