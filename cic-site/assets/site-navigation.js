(function () {
  const breakpoint = window.matchMedia("(max-width: 1100px)");
  const cleanPath = (pathname) => pathname.replace(/\.html$/, "");

  function closeDropdowns(nav, except) {
    nav.querySelectorAll(".nav-group.is-open").forEach((group) => {
      if (group === except) return;
      group.classList.remove("is-open");
      const button = group.querySelector(".nav-dropdown-toggle");
      if (button) button.setAttribute("aria-expanded", "false");
    });
  }

  document.querySelectorAll(".site-header").forEach((header) => {
    const nav = header.querySelector(".main-nav");
    if (!nav) return;

    if (!nav.id) nav.id = "main-nav";

    // Both the static source and the published site use the same navigation.
    const pages = new Map();
    for (const link of nav.querySelectorAll("a[href]")) {
      if (link.origin === window.location.origin) pages.set(cleanPath(link.pathname), link);
    }

    // Separate the current service directory from the pilot in development.
    for (const link of nav.querySelectorAll(".nav-dropdown a[href]")) {
      const path = cleanPath(link.pathname);
      if (path === "/services") link.textContent = "Therapy services";
      if (path === "/immersive-trauma-therapy") link.textContent = "Immersive therapy pilot";
    }

    const support = pages.get("/get-support");
    if (support && !pages.has("/ptsd-self-test")) {
      const link = document.createElement("a");
      link.href = "/ptsd-self-test";
      link.rel = "noreferrer";
      link.textContent = "PTSD self-test";
      link.setAttribute("role", "menuitem");
      if (cleanPath(window.location.pathname) === link.pathname) link.setAttribute("aria-current", "page");
      support.before(link);
    }

    // Pages that use the shared header inherit the recruitment tab.
    if (!nav.querySelector("[data-recruitment-nav]")) {
      const recruitment = document.createElement("a");
      recruitment.href = "/trauma-therapy-training";
      recruitment.className = "nav-link";
      recruitment.textContent = "Recruitment";
      recruitment.setAttribute("data-recruitment-nav", "");
      const contact = pages.get("/contact");
      nav.insertBefore(recruitment, contact || nav.querySelector(".nav-client-login"));
    }

    const reports = pages.get("/impact-reports");
    if (reports) {
      let previous = reports;
      for (const [slug, label] of [
        ["research-innovation", "Research & Innovation"],
        ["military-mental-health-research", "Joint research projects"]
      ]) {
        const path = "/" + slug;
        const link = pages.get(path) || document.createElement("a");
        link.href = path;
        link.textContent = label;
        link.setAttribute("role", "menuitem");
        if (cleanPath(window.location.pathname) === path) link.setAttribute("aria-current", "page");
        previous.after(link);
        previous = link;
      }
    }

    let toggle = header.querySelector(".mobile-nav-toggle");
    if (!toggle) {
      toggle = document.createElement("button");
      toggle.className = "mobile-nav-toggle";
      toggle.type = "button";
      toggle.setAttribute("aria-controls", nav.id);
      toggle.setAttribute("aria-expanded", "false");
      toggle.innerHTML =
        '<span class="mobile-nav-toggle__bar"></span><span class="mobile-nav-toggle__bar"></span><span class="mobile-nav-toggle__bar"></span><span class="visually-hidden">Menu</span>';
      nav.parentNode.insertBefore(toggle, nav);
    }

    function setMenuOpen(isOpen) {
      if (isOpen) header.querySelector('.accessibility-toggle[aria-expanded="true"]')?.click();
      header.classList.toggle("is-nav-open", isOpen);
      toggle.setAttribute("aria-expanded", String(isOpen));
      toggle.setAttribute("aria-label", isOpen ? "Close menu" : "Open menu");
      closeDropdowns(nav);
      if (isOpen) nav.scrollTop = 0;
    }

    toggle.addEventListener("click", () => {
      setMenuOpen(!header.classList.contains("is-nav-open"));
    });

    nav.querySelectorAll(".nav-dropdown-toggle").forEach((button, index) => {
      const group = button.closest(".nav-group");
      const panel = group?.querySelector(".nav-dropdown");
      if (!panel) return;
      if (!panel.id) panel.id = nav.id + "-section-" + index;
      button.setAttribute("aria-controls", panel.id);
      button.querySelector("span")?.setAttribute("aria-hidden", "true");

      button.addEventListener("click", () => {
        const isOpen = !group.classList.contains("is-open");
        closeDropdowns(nav, group);
        group.classList.toggle("is-open", isOpen);
        button.setAttribute("aria-expanded", String(isOpen));
        if (breakpoint.matches && isOpen) {
          // Keep the selected heading in sight when a taller section above closes.
          const top = button.getBoundingClientRect().top - nav.getBoundingClientRect().top;
          if (top < 0 || top + button.offsetHeight + 44 > nav.clientHeight) nav.scrollTop += top - 8;
        }
      });
    });
    nav.dataset.disclosures = "true";

    document.addEventListener("click", (event) => {
      if (toggle.contains(event.target)) return;
      if (breakpoint.matches && header.classList.contains("is-nav-open")) {
        if (!nav.contains(event.target) || event.target.closest("a")) setMenuOpen(false);
      } else if (!header.contains(event.target)) {
        closeDropdowns(nav);
      }
    });

    document.addEventListener("keydown", (event) => {
      if (event.key !== "Escape") return;
      const wasOpen = header.classList.contains("is-nav-open");
      setMenuOpen(false);
      if (wasOpen) toggle.focus();
    });

    breakpoint.addEventListener("change", () => setMenuOpen(false));
  });
})();
