/**
 * Sidebar drawer shell.
 *
 * It owns visibility and event wiring only. Topic mastery and MCQ set mastery
 * are separate presentation domains and deliberately live elsewhere.
 */
let initialized = false;

export function initSidebarView() {
  if (initialized) return;
  const drawer = document.getElementById("sidebar-drawer");
  const overlay = document.getElementById("sidebar-overlay");
  if (!drawer || !overlay) return;

  const close = () => {
    drawer.classList.remove("open");
    overlay.classList.remove("active");
  };
  const toggle = () => {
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
  document.getElementById("sidebar-drawer")?.classList.add("open");
  document.getElementById("sidebar-overlay")?.classList.add("active");
  document.dispatchEvent(new CustomEvent("bsme:sidebar-opened"));
}

export function closeSidebar() {
  document.getElementById("sidebar-drawer")?.classList.remove("open");
  document.getElementById("sidebar-overlay")?.classList.remove("active");
}
