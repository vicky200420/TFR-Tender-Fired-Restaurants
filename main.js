(function () {
  "use strict";

  const root = document.documentElement;
  root.classList.add("js");

  const $ = (selector, scope) => (scope || document).querySelector(selector);
  const $$ = (selector, scope) => Array.from((scope || document).querySelectorAll(selector));
  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  /* Theme */
  const themeToggleButtons = $$("[data-theme-toggle]");

  function getTheme() {
    return root.getAttribute("data-theme") === "light" ? "light" : "dark";
  }

  function applyTheme(theme) {
    if (theme === "light") {
      root.setAttribute("data-theme", "light");
    } else {
      root.setAttribute("data-theme", "dark");
    }
    try {
      localStorage.setItem("tfr-theme", theme);
    } catch (error) {}
    themeToggleButtons.forEach((button) => {
      button.setAttribute("aria-label", theme === "light" ? "Switch to dark theme" : "Switch to light theme");
      button.setAttribute("aria-pressed", theme === "light" ? "true" : "false");
    });
  }

  (function initTheme() {
    let theme = "dark";
    try {
      const saved = localStorage.getItem("tfr-theme");
      if (saved === "light" || saved === "dark") {
        theme = saved;
      } else if (window.matchMedia("(prefers-color-scheme: light)").matches) {
        theme = "light";
      }
    } catch (error) {}
    applyTheme(theme);
  })();

  themeToggleButtons.forEach((button) => {
    button.addEventListener("click", () => {
      applyTheme(getTheme() === "light" ? "dark" : "light");
    });
  });

  /* Header scroll state */
  const header = $("[data-header]");
  if (header) {
    const setHeaderState = () => {
      header.classList.toggle("scrolled", window.scrollY > 12);
    };
    setHeaderState();
    window.addEventListener("scroll", setHeaderState, { passive: true });
  }

  /* Mobile drawer */
  const navToggle = $("[data-nav-toggle]");
  const drawer = $("[data-drawer]");
  const scrim = $("[data-scrim]");
  const drawerClose = $("[data-drawer-close]");

  function openDrawer() {
    if (!drawer) return;
    document.body.classList.add("nav-open");
    navToggle && navToggle.setAttribute("aria-expanded", "true");
    drawer.setAttribute("aria-hidden", "false");
    if (scrim) scrim.hidden = false;
    const firstLink = drawer.querySelector("a, button");
    if (firstLink) {
      window.setTimeout(() => firstLink.focus({ preventScroll: true }), 60);
    }
  }

  function closeDrawer() {
    if (!drawer) return;
    document.body.classList.remove("nav-open");
    navToggle && navToggle.setAttribute("aria-expanded", "false");
    drawer.setAttribute("aria-hidden", "true");
    if (scrim) scrim.hidden = true;
    navToggle && navToggle.focus({ preventScroll: true });
  }

  if (navToggle && drawer) {
    navToggle.addEventListener("click", () => {
      if (document.body.classList.contains("nav-open")) {
        closeDrawer();
      } else {
        openDrawer();
      }
    });

    $$("a", drawer).forEach((link) => {
      link.addEventListener("click", closeDrawer);
    });

    drawerClose && drawerClose.addEventListener("click", closeDrawer);
    scrim && scrim.addEventListener("click", closeDrawer);

    document.addEventListener("keydown", (event) => {
      if (event.key === "Escape" && document.body.classList.contains("nav-open")) {
        closeDrawer();
      }
    });
  }

  /* Scroll reveal */
  const revealElements = $$(".reveal");
  $$("[data-stagger]").forEach((group) => {
    Array.from(group.children).forEach((child, index) => {
      child.style.setProperty("--i", index);
      if (!child.classList.contains("reveal")) {
        child.classList.add("reveal");
      }
    });
  });

  if (reduceMotion || !("IntersectionObserver" in window)) {
    revealElements.forEach((element) => element.classList.add("is-visible"));
    $$(".reveal").forEach((element) => element.classList.add("is-visible"));
  } else {
    const revealObserver = new IntersectionObserver(
      (entries, observer) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add("is-visible");
            observer.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.12, rootMargin: "0px 0px -8% 0px" }
    );
    $$(".reveal").forEach((element) => revealObserver.observe(element));
  }

  /* Animated counters */
  function animateCounter(element) {
    const target = parseFloat(element.dataset.target || "0");
    const decimals = parseInt(element.dataset.decimals || "0", 10);
    const suffix = element.dataset.suffix || "";
    const duration = 1600;
    const start = performance.now();

    if (reduceMotion) {
      element.textContent = target.toFixed(decimals);
      const suffixSpan = document.createElement("span");
      suffixSpan.className = "suffix";
      suffixSpan.textContent = suffix;
      element.appendChild(suffixSpan);
      return;
    }

    function frame(now) {
      const progress = Math.min((now - start) / duration, 1);
      const eased = 1 - Math.pow(1 - progress, 3);
      const value = target * eased;
      element.textContent = decimals > 0 ? value.toFixed(decimals) : Math.round(value).toLocaleString("en-US");
      if (progress < 1) {
        window.requestAnimationFrame(frame);
      } else {
        element.textContent = decimals > 0 ? target.toFixed(decimals) : target.toLocaleString("en-US");
        if (suffix) {
          const suffixSpan = document.createElement("span");
          suffixSpan.className = "suffix";
          suffixSpan.textContent = suffix;
          element.appendChild(suffixSpan);
        }
      }
    }
    window.requestAnimationFrame(frame);
  }

  const counters = $$(".stat-num[data-target]");
  if (counters.length) {
    if (reduceMotion || !("IntersectionObserver" in window)) {
      counters.forEach(animateCounter);
    } else {
      const counterObserver = new IntersectionObserver(
        (entries, observer) => {
          entries.forEach((entry) => {
            if (entry.isIntersecting) {
              animateCounter(entry.target);
              observer.unobserve(entry.target);
            }
          });
        },
        { threshold: 0.5 }
      );
      counters.forEach((counter) => counterObserver.observe(counter));
    }
  }

  /* Filterable grids */
  $$("[data-filter]").forEach((button) => {
    button.addEventListener("click", () => {
      const bar = button.closest(".filter-bar");
      const group = bar ? bar.parentElement.querySelector("[data-filter-items]") : null;
      if (!group) return;
      const filter = button.dataset.filter;
      $$("[data-filter]", bar).forEach((item) => item.classList.toggle("active", item === button));
      $$(":scope > *", group).forEach((card) => {
        const categories = (card.dataset.cat || "").split(" ");
        const visible = filter === "all" || categories.indexOf(filter) !== -1;
        card.classList.toggle("is-hidden", !visible);
      });
    });
  });

  /* Tabs */
  $$("[data-tabs]").forEach((tabs) => {
    const buttons = $$("[data-tab]", tabs);
    const panelHost = tabs.closest("[data-auth-card]") || document;
    buttons.forEach((button) => {
      button.addEventListener("click", () => {
        const name = button.dataset.tab;
        buttons.forEach((item) => {
          const active = item === button;
          item.classList.toggle("active", active);
          item.setAttribute("aria-selected", active ? "true" : "false");
        });
        $$("[data-panel]", panelHost).forEach((panel) => {
          panel.classList.toggle("active", panel.dataset.panel === name);
        });
      });
    });
  });

  /* Toast notifications */
  let toastStack = $(".toast-stack");
  if (!toastStack) {
    toastStack = document.createElement("div");
    toastStack.className = "toast-stack";
    toastStack.setAttribute("role", "status");
    toastStack.setAttribute("aria-live", "polite");
    document.body.appendChild(toastStack);
  }

  const toastIcons = {
    success: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M20 6 9 17l-5-5"/></svg>',
    error: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M18 6 6 18M6 6l12 12"/></svg>',
    info: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="9"/><path d="M12 8h.01M11 12h1v4h1"/></svg>'
  };

  function showToast(message, type) {
    const kind = type || "success";
    const toast = document.createElement("div");
    toast.className = "toast " + kind;
    toast.innerHTML =
      '<span class="toast-icon" aria-hidden="true">' +
      (toastIcons[kind] || toastIcons.info) +
      "</span><span>" +
      message +
      "</span>";
    toastStack.appendChild(toast);
    window.requestAnimationFrame(() => toast.classList.add("show"));
    window.setTimeout(() => {
      toast.classList.remove("show");
      window.setTimeout(() => toast.remove(), 500);
    }, 4200);
  }

  window.showToast = showToast;

  /* Form utilities */
  function isEmail(value) {
    return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(value.trim());
  }

  function setFieldError(field, message) {
    if (!field) return;
    field.classList.add("has-error");
    const error = field.querySelector(".field-error");
    if (error && message) error.textContent = message;
  }

  function clearFieldError(field) {
    if (field) field.classList.remove("has-error");
  }

  $$(".field input, .field textarea").forEach((input) => {
    input.addEventListener("input", () => clearFieldError(input.closest(".field")));
  });

  /* Contact form */
  $$("[data-contact-form]").forEach((form) => {
    form.addEventListener("submit", (event) => {
      event.preventDefault();
      let valid = true;
      const fields = $$(".field", form);
      fields.forEach((field) => {
        const input = field.querySelector("input, textarea");
        if (!input) return;
        clearFieldError(field);
        const value = input.value.trim();
        if (!value) {
          setFieldError(field, "This field is required.");
          valid = false;
        } else if (input.type === "email" && !isEmail(value)) {
          setFieldError(field, "Enter a valid email address.");
          valid = false;
        }
      });
      if (!valid) {
        showToast("Please complete the highlighted fields.", "error");
        return;
      }
      form.reset();
      showToast("Thank you! Your message is on its way to our team.", "success");
    });
  });

  /* Subscribe forms */
  $$("[data-subscribe]").forEach((form) => {
    form.addEventListener("submit", (event) => {
      event.preventDefault();
      const input = form.querySelector("input");
      if (!input) return;
      if (!isEmail(input.value) || !input.value.trim()) {
        input.focus();
        showToast("Please enter a valid email address.", "error");
        return;
      }
      const email = input.value.trim();
      form.reset();
      showToast("You're on the list. Welcome to TFR Nation, " + email.split("@")[0] + "!", "success");
    });
  });

  /* Booking forms */
  $$("form[data-booking-form]").forEach((form) => {
    const dateInput = form.querySelector('input[type="date"]');
    if (dateInput) {
      const today = new Date().toISOString().split("T")[0];
      dateInput.min = today;
    }

    form.addEventListener("submit", (event) => {
      event.preventDefault();
      const branch = form.querySelector("#findhotel");
      const date = form.querySelector("#dob");
      const guests = form.querySelector("#number");
      const card = form.closest(".booking-card");
      const summary = card ? card.querySelector(".booking-summary") : null;
      const branchField = branch ? branch.closest(".field") : null;
      const dateField = date ? date.closest(".field") : null;
      let valid = true;

      if (branchField) clearFieldError(branchField);
      if (dateField) clearFieldError(dateField);

      if (!branch || !branch.value.trim()) {
        if (branchField) setFieldError(branchField, "Choose a destination to continue.");
        valid = false;
      }
      if (!date || !date.value) {
        if (dateField) setFieldError(dateField, "Select a check-in date.");
        valid = false;
      }
      if (!valid) {
        showToast("Add a destination and date to check rates.", "error");
        return;
      }

      const formatted = new Date(date.value + "T00:00:00").toLocaleDateString("en-US", {
        weekday: "short",
        month: "short",
        day: "numeric",
        year: "numeric"
      });
      const guestsLabel = guests && guests.value ? guests.value + " guest(s)" : "1 guest";

      if (summary) {
        summary.innerHTML =
          "Checking availability for <strong>" +
          branch.value.trim() +
          "</strong> on <strong>" +
          formatted +
          "</strong> for <strong>" +
          guestsLabel +
          "</strong>. Our reservations team will confirm your rate shortly.";
        summary.classList.add("show");
      }

      showToast("Great news — rates are available for your dates!", "success");
    });
  });

  /* Auth forms */
  $$("form[data-auth-form]").forEach((form) => {
    form.addEventListener("submit", (event) => {
      event.preventDefault();
      const card = form.closest("[data-auth-card]") || form;
      const activePanel = card.querySelector(".tab-panel.active") || card.querySelector(".tab-panel");
      const input = activePanel ? activePanel.querySelector("input") : null;
      const field = input ? input.closest(".field") : null;
      const checkbox = form.querySelector(".checkrow input[type='checkbox']");
      let valid = true;

      if (field) clearFieldError(field);

      if (!input || !input.value.trim()) {
        if (field) setFieldError(field, "Please enter your details to continue.");
        valid = false;
      } else if (input.type === "email" && !isEmail(input.value)) {
        if (field) setFieldError(field, "Enter a valid email address.");
        valid = false;
      } else if (input.type === "password" && input.value.trim().length < 6) {
        if (field) setFieldError(field, "Password must be at least 6 characters.");
        valid = false;
      } else if (input.id === "number" && input.value.replace(/\D/g, "").length < 7) {
        if (field) setFieldError(field, "Enter a valid mobile number.");
        valid = false;
      }

      if (checkbox && !checkbox.checked) {
        showToast("Please accept the Terms of Use and Privacy Policy.", "error");
        return;
      }

      if (!valid) {
        showToast("Please check the highlighted field.", "error");
        return;
      }

      form.reset();
      const mode = form.dataset.authForm;
      showToast(
        mode === "signup"
          ? "Welcome aboard! Your TFR Nation membership request is received."
          : "Welcome back! You are now signed in.",
        "success"
      );
    });
  });

  /* Back to top */
  const toTop = $("[data-to-top]");
  if (toTop) {
    const toggleToTop = () => toTop.classList.toggle("show", window.scrollY > 480);
    toggleToTop();
    window.addEventListener("scroll", toggleToTop, { passive: true });
    toTop.addEventListener("click", () => {
      window.scrollTo({ top: 0, behavior: reduceMotion ? "auto" : "smooth" });
    });
  }

  /* Dynamic year */
  $$("[data-year]").forEach((element) => {
    element.textContent = new Date().getFullYear();
  });

  /* Custom cursor */
  const finePointer = window.matchMedia("(hover: hover) and (pointer: fine)").matches;
  if (finePointer && !reduceMotion) {
    const dot = document.createElement("div");
    const ring = document.createElement("div");
    dot.className = "cursor-dot";
    ring.className = "cursor-ring";
    dot.setAttribute("aria-hidden", "true");
    ring.setAttribute("aria-hidden", "true");
    document.body.appendChild(dot);
    document.body.appendChild(ring);
    document.body.classList.add("cursor-enabled");

    let mouseX = window.innerWidth / 2;
    let mouseY = window.innerHeight / 2;
    let ringX = mouseX;
    let ringY = mouseY;
    let visible = false;

    document.addEventListener("mousemove", (event) => {
      mouseX = event.clientX;
      mouseY = event.clientY;
      if (!visible) {
        visible = true;
        dot.style.opacity = "1";
        ring.style.opacity = "1";
      }
      dot.style.transform = "translate(" + mouseX + "px, " + mouseY + "px) translate(-50%, -50%)";
    });

    document.addEventListener("mouseleave", () => {
      dot.style.opacity = "0";
      ring.style.opacity = "0";
      visible = false;
    });

    (function renderRing() {
      ringX += (mouseX - ringX) * 0.16;
      ringY += (mouseY - ringY) * 0.16;
      ring.style.transform = "translate(" + ringX + "px, " + ringY + "px) translate(-50%, -50%)";
      window.requestAnimationFrame(renderRing);
    })();

    const interactiveSelector = "a, button, input, textarea, .service-card, .offer-card, .exp-card, .filter-btn, .tab-btn";
    document.addEventListener("mouseover", (event) => {
      if (event.target.closest(interactiveSelector)) {
        ring.classList.add("active");
      }
    });
    document.addEventListener("mouseout", (event) => {
      if (event.target.closest(interactiveSelector)) {
        ring.classList.remove("active");
      }
    });
  }
})();
