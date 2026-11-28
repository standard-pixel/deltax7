(() => {
  const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const nav = document.querySelector(".primary-nav");
  const menuButton = document.querySelector(".menu-toggle");

  function closeMenu() {
    if (!nav || !menuButton) return;
    nav.classList.remove("is-open");
    menuButton.setAttribute("aria-expanded", "false");
    menuButton.setAttribute("aria-label", "Open navigation menu");
    document.body.classList.remove("menu-open");
  }

  if (nav && menuButton) {
    menuButton.addEventListener("click", () => {
      const isOpen = menuButton.getAttribute("aria-expanded") === "true";
      menuButton.setAttribute("aria-expanded", String(!isOpen));
      menuButton.setAttribute("aria-label", isOpen ? "Open navigation menu" : "Close navigation menu");
      nav.classList.toggle("is-open", !isOpen);
      document.body.classList.toggle("menu-open", !isOpen);
    });
    nav.querySelectorAll("a").forEach((link) => link.addEventListener("click", closeMenu));
    document.addEventListener("keydown", (event) => {
      if (event.key === "Escape") closeMenu();
    });
    window.addEventListener("resize", () => {
      if (window.innerWidth > 760) closeMenu();
    }, { passive: true });
  }

  const dialog = document.querySelector(".project-dialog");
  if (dialog && typeof dialog.showModal === "function") {
    const title = dialog.querySelector("[data-dialog-title]");
    const category = dialog.querySelector("[data-dialog-category]");
    const description = dialog.querySelector("[data-dialog-description]");
    const closeButton = dialog.querySelector(".dialog-close");
    document.querySelectorAll("[data-project-open]").forEach((button) => {
      button.addEventListener("click", () => {
        title.textContent = button.dataset.title || "Concept study";
        category.textContent = button.dataset.category || "CONCEPTUAL STUDY";
        description.textContent = button.dataset.description || "An open-ended visual experiment.";
        dialog.showModal();
      });
    });
    closeButton.addEventListener("click", () => dialog.close());
    dialog.addEventListener("click", (event) => {
      if (event.target === dialog) dialog.close();
    });
  }

  const swatches = [...document.querySelectorAll("[data-material]")];
  swatches.forEach((button) => {
    button.addEventListener("click", () => {
      swatches.forEach((swatch) => {
        const active = swatch === button;
        swatch.classList.toggle("is-active", active);
        swatch.setAttribute("aria-pressed", String(active));
      });
      window.dispatchEvent(new CustomEvent("deltax6:material", { detail: button.dataset.material }));
    });
  });

  const canHover = window.matchMedia("(pointer: fine) and (min-width: 900px)").matches;
  const cursor = document.querySelector(".custom-cursor");
  if (canHover && cursor) {
    const cursorSelector = "[data-cursor], a, button, .playground-scene";
    let activeTarget = null;
    const findTarget = (node) => node instanceof Element ? node.closest(cursorSelector) : null;
    const setActiveTarget = (target) => {
      activeTarget = target;
      if (!target) {
        cursor.classList.remove("is-active");
        return;
      }
      const label = target.dataset.cursor || (target.classList.contains("playground-scene") ? "DRAG" : "GO");
      cursor.querySelector("b").textContent = label;
      cursor.classList.add("is-active");
    };

    document.addEventListener("pointermove", (event) => {
      if (event.pointerType === "touch") return;
      cursor.style.left = `${event.clientX}px`;
      cursor.style.top = `${event.clientY}px`;
      cursor.classList.add("is-visible");
    }, { passive: true });
    document.addEventListener("pointerleave", (event) => {
      if (event.pointerType === "touch") return;
      cursor.classList.remove("is-visible", "is-pressed");
      setActiveTarget(null);
    });
    document.addEventListener("pointerover", (event) => {
      if (event.pointerType === "touch") return;
      setActiveTarget(findTarget(event.target));
    });
    document.addEventListener("pointerout", (event) => {
      if (event.pointerType === "touch") return;
      const nextTarget = findTarget(event.relatedTarget);
      if (nextTarget !== activeTarget) setActiveTarget(nextTarget);
    });
    document.addEventListener("pointerdown", (event) => {
      if (event.pointerType !== "touch") cursor.classList.add("is-pressed");
    });
    ["pointerup", "pointercancel"].forEach((type) => {
      document.addEventListener(type, () => cursor.classList.remove("is-pressed"));
    });
    window.addEventListener("blur", () => cursor.classList.remove("is-pressed"));
  }

  if (reducedMotion) document.documentElement.classList.add("motion-reduced");
})();
