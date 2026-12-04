/**
 * Responsive Primer sidebar shell.
 * Desktop uses a persistent collapsible navigation column; narrow screens use
 * the same navigation as an overlay drawer. This module owns visibility only.
 */
let initialized = false;

function isDesktopLayout() {
  if (typeof window === "undefined") return false;
  return window.matchMedia?.("(min-width: 769px)").matches ?? window.innerWidth >= 769;
}

export function initSidebarView() {
  if (initialized) return;
  const drawer = document.getElementById("sidebar-drawer");
  const overlay = document.getElementById("sidebar-overlay");
  const hamburger = document.getElementById("btn-hamburger");
  const closeButton = document.getElementById("btn-close-sidebar");
  if (!drawer || !overlay) return;

  const syncAccessibility = open => {
    hamburger?.setAttribute("aria-expanded", String(open));
    drawer.setAttribute("aria-hidden", String(!open && !isDesktopLayout()));
  };

  const close = ({ restoreFocus = true } = {}) => {
    if (isDesktopLayout()) drawer.classList.add("collapsed");
    else drawer.classList.remove("open");
    overlay.classList.remove("active");
    syncAccessibility(false);
    if (restoreFocus && !isDesktopLayout()) hamburger?.focus();
  };

  const toggle = () => {
    if (isDesktopLayout()) {
      const opening = drawer.classList.contains("collapsed");
      drawer.classList.toggle("collapsed", !opening);
      overlay.classList.remove("active");
      syncAccessibility(opening);
      if (opening) {
        document.dispatchEvent(new CustomEvent("bsme:sidebar-opened"));
        closeButton?.focus();
      }
      return;
    }
    const opening = !drawer.classList.contains("open");
    drawer.classList.toggle("open", opening);
    overlay.classList.toggle("active", opening);
    syncAccessibility(opening);
    if (opening) {
      document.dispatchEvent(new CustomEvent("bsme:sidebar-opened"));
      closeButton?.focus();
    } else {
      hamburger?.focus();
    }
  };

  hamburger?.addEventListener("click", toggle);
  closeButton?.addEventListener("click", () => close());
  overlay.addEventListener("click", () => close());
  drawer.querySelectorAll("[data-sidebar-nav]").forEach(link => {
    link.addEventListener("click", () => {
      if (link.dataset.sidebarNav === "study" && !isDesktopLayout()) close();
    });
  });
  drawer.addEventListener("keydown", event => {
    if (event.key === "Escape" && !isDesktopLayout() && drawer.classList.contains("open")) {
      event.preventDefault();
      close();
    }
  });
  syncAccessibility(isDesktopLayout() ? !drawer.classList.contains("collapsed") : drawer.classList.contains("open"));
  initialized = true;
}

export function openSidebar() {
  const drawer = document.getElementById("sidebar-drawer");
  const overlay = document.getElementById("sidebar-overlay");
  const hamburger = document.getElementById("btn-hamburger");
  const closeButton = document.getElementById("btn-close-sidebar");
  if (!drawer) return;
  if (isDesktopLayout()) {
    drawer.classList.remove("collapsed");
    overlay?.classList.remove("active");
  } else {
    drawer.classList.add("open");
    overlay?.classList.add("active");
  }
  hamburger?.setAttribute("aria-expanded", "true");
  drawer.setAttribute("aria-hidden", "false");
  document.dispatchEvent(new CustomEvent("bsme:sidebar-opened"));
  if (!isDesktopLayout()) closeButton?.focus();
}
