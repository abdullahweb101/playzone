(() => {
  "use strict";
  const searchInput = document.querySelector("#game-search");
  const filterButtons = [...document.querySelectorAll(".filter-chip")];
  const gameCards = [...document.querySelectorAll(".game-card")];
  const resultsCount = document.querySelector("#results-count");
  const emptyState = document.querySelector("#empty-state");
  const gamesGrid = document.querySelector("#games-grid");
  const menuToggle = document.querySelector(".mobile-menu-toggle");
  const nav = document.querySelector("#primary-nav");
  let activeFilter = "all";

  function updateGames() {
    const term = (searchInput?.value || "").trim().toLowerCase();
    let visible = 0;
    gameCards.forEach((card) => {
      const categories = (card.dataset.category || "").split(/\s+/).filter(Boolean);
      const searchable = `${card.dataset.name || ""} ${card.querySelector("h3")?.textContent || ""} ${card.querySelector("p")?.textContent || ""}`.toLowerCase();
      const show = (activeFilter === "all" || categories.includes(activeFilter)) && (!term || searchable.includes(term));
      card.hidden = !show;
      if (show) visible++;
    });
    if (resultsCount) {
      resultsCount.textContent = activeFilter === "all" && !term
        ? `${gameCards.length} games ready to play`
        : `${visible} of ${gameCards.length} games shown`;
    }
    if (emptyState) emptyState.hidden = visible !== 0;
    if (gamesGrid) gamesGrid.hidden = visible === 0;
  }

  filterButtons.forEach((button) => button.addEventListener("click", () => {
    activeFilter = button.dataset.filter || "all";
    filterButtons.forEach((item) => {
      const selected = item === button;
      item.classList.toggle("active", selected);
      item.setAttribute("aria-pressed", String(selected));
    });
    updateGames();
  }));
  searchInput?.addEventListener("input", updateGames);
  document.querySelectorAll("[data-category-link]").forEach((link) => {
    link.addEventListener("click", () => {
      const button = filterButtons.find((item) => item.dataset.filter === link.dataset.categoryLink);
      button?.click();
    });
  });
  menuToggle?.addEventListener("click", () => {
    const isOpen = nav?.classList.toggle("open") || false;
    menuToggle.setAttribute("aria-expanded", String(isOpen));
    menuToggle.setAttribute("aria-label", isOpen ? "Close navigation" : "Open navigation");
  });
  nav?.querySelectorAll("a").forEach((link) => link.addEventListener("click", () => {
    nav.classList.remove("open");
    menuToggle?.setAttribute("aria-expanded", "false");
    menuToggle?.setAttribute("aria-label", "Open navigation");
  }));
  const year = document.querySelector("#current-year");
  if (year) year.textContent = new Date().getFullYear();
  updateGames();
})();
