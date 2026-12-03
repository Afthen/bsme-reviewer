/**
 * Responsive sidebar shell.
 * Desktop uses a persistent, collapsible navigation rail; narrow screens use
 * the same sidebar as an overlay drawer. This module owns visibility only.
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
  if (!drawer || !overlay) return;

  const close = () => {
    if (isDesktopLayout()) drawer.classList.add("collapsed");
    else drawer.classList.remove("open");
    overlay.classList.remove("active");
  };

  const toggle = () => {
    if (isDesktopLayout()) {
      const opening = drawer.classList.contains("collapsed");
      drawer.classList.toggle("collapsed", !opening);
      overlay.classList.remove("active");
      if (opening) document.dispatchEvent(new CustomEvent("bsme:sidebar-opened"));
      return;
    }
    const opening = !drawer.classList.contains("open");
    drawer.classList.toggle("open", opening);
    overlay.classList.toggle("active", opening);
    if (opening) document.dispatchEvent(new CustomEvent("bsme:sidebar-opened"));
  };

  document.getElementById("btn-hamburger")?.addEventListener("click", toggle);
  document.getElementById("btn-close-sidebar")?.addEventListener("click", close);
  overlay.addEventListener("click", close);
  initialized = true;
}

export function openSidebar() {
  const drawer = document.getElementById("sidebar-drawer");
  const overlay = document.getElementById("sidebar-overlay");
  if (!drawer) return;
  if (isDesktopLayout()) {
    drawer.classList.remove("collapsed");
    overlay?.classList.remove("active");
  } else {
    drawer.classList.add("open");
    overlay?.classList.add("active");
  }
  document.dispatchEvent(new CustomEvent("bsme:sidebar-opened"));
}


/**
 * Dismiss the overlay drawer after a mobile workflow moves into its activity.
 * The persistent desktop navigation rail remains available.
 */
export function closeSidebarOnMobile() {
  if (isDesktopLayout()) return;
  const drawer = document.getElementById("sidebar-drawer");
  const overlay = document.getElementById("sidebar-overlay");
  drawer?.classList.remove("open");
  overlay?.classList.remove("active");
}
