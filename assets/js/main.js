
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
      const categories = (card.dataset.category || "")
        .split(/\s+/)
        .filter(Boolean);

      const name = (
        card.dataset.name ||
        card.querySelector("h3")?.textContent ||
        ""
      ).toLowerCase();

      const matchesFilter =
        activeFilter === "all" ||
        categories.includes(activeFilter);

      const matchesSearch =
        !term || name.includes(term);

      const show = matchesFilter && matchesSearch;

      card.hidden = !show;

      if (show) {
        visible++;
      }
    });

    if (resultsCount) {
      const isDefaultView =
        activeFilter === "all" && !term;

      if (isDefaultView) {
        const available = gameCards.filter((card) =>
          card.querySelector(".available-label")
        ).length;

        const comingSoon = gameCards.filter((card) =>
          card.querySelector(".coming-soon")
        ).length;

        resultsCount.textContent =
          `${available} games available · ${comingSoon} coming soon`;
      } else {
        resultsCount.textContent =
          `${visible} of ${gameCards.length} games shown`;
      }
    }

    if (emptyState) {
      emptyState.hidden = visible !== 0;
    }

    if (gamesGrid) {
      gamesGrid.hidden = visible === 0;
    }
  }

  // Game category filters
  filterButtons.forEach((button) => {
    button.addEventListener("click", () => {
      activeFilter = button.dataset.filter || "all";

      filterButtons.forEach((item) => {
        const selected = item === button;

        item.classList.toggle("active", selected);
        item.setAttribute("aria-pressed", String(selected));
      });

      updateGames();
    });
  });

  // Game search
  searchInput?.addEventListener("input", updateGames);

  // Category links
  document.querySelectorAll("[data-category-link]").forEach((link) => {
    link.addEventListener("click", () => {
      const category = link.dataset.categoryLink;

      const button = filterButtons.find(
        (item) => item.dataset.filter === category
      );

      button?.click();
    });
  });

  // Mobile navigation
  menuToggle?.addEventListener("click", () => {
    const isOpen = nav?.classList.toggle("open") || false;

    menuToggle.setAttribute(
      "aria-expanded",
      String(isOpen)
    );

    menuToggle.setAttribute(
      "aria-label",
      isOpen ? "Close navigation" : "Open navigation"
    );
  });

  // Close mobile navigation after clicking a link
  nav?.querySelectorAll("a").forEach((link) => {
    link.addEventListener("click", () => {
      nav.classList.remove("open");

      menuToggle?.setAttribute("aria-expanded", "false");

      menuToggle?.setAttribute(
        "aria-label",
        "Open navigation"
      );
    });
  });

  // Automatic footer year
  const year = document.querySelector("#current-year");

  if (year) {
    year.textContent = new Date().getFullYear();
  }

  // Initial homepage state
  updateGames();

})();
