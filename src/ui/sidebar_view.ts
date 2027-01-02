/**
 * Responsive Primer sidebar shell.
 * Desktop uses a persistent collapsible navigation column; narrow screens use
 * the same navigation as an overlay drawer. This module owns drawer visibility,
 * workspace navigation selection, and panel activation.
 */
let initialized = false;
let syncCurrentAccessibility: ((open: boolean) => void) | null = null;

function isDesktopLayout(): boolean {
  if (typeof window === "undefined") return false;
  return window.matchMedia?.("(min-width: 769px)").matches ?? window.innerWidth >= 769;
}

export function initSidebarView(): void {
  if (initialized) return;
  const drawer = document.getElementById("sidebar-drawer");
  const overlay = document.getElementById("sidebar-overlay");
  const hamburger = document.getElementById("btn-hamburger");
  const closeButton = document.getElementById("btn-close-sidebar");
  if (!drawer || !overlay) return;

  const previousInert = new Map<HTMLElement, boolean>();
  const setInert = (element: HTMLElement, inert: boolean): void => {
    if (inert) {
      if (!previousInert.has(element)) previousInert.set(element, Boolean(element.inert));
      element.inert = true;
    } else if (previousInert.has(element)) {
      element.inert = previousInert.get(element) ?? false;
      previousInert.delete(element);
    }
  };

  const syncBackgroundInert = (modalOpen: boolean): void => {
    const workspace = drawer.parentElement;
    const roots = Array.from(document.body?.children || [])
      .filter((element): element is HTMLElement => element instanceof HTMLElement && element !== overlay && !element.contains(drawer));
    const workspaceSiblings = Array.from(workspace?.children || [])
      .filter((element): element is HTMLElement => element instanceof HTMLElement && element !== drawer);
    for (const element of [...roots, ...workspaceSiblings]) {
      setInert(element, modalOpen);
    }
  };

  const syncAccessibility = (open: boolean): void => {
    const mobileModal = open && !isDesktopLayout() && drawer.classList.contains("open");
    hamburger?.setAttribute("aria-expanded", String(open));
    drawer.setAttribute("aria-hidden", String(!open));
    drawer.inert = !open;
    if (mobileModal) {
      drawer.setAttribute("role", "dialog");
      drawer.setAttribute("aria-modal", "true");
    } else {
      drawer.removeAttribute("role");
      drawer.removeAttribute("aria-modal");
    }
    syncBackgroundInert(mobileModal);
  };

  syncCurrentAccessibility = syncAccessibility;

  const close = ({ restoreFocus = true }: { restoreFocus?: boolean } = {}): void => {
    if (isDesktopLayout()) {
      drawer.classList.add("collapsed");
      drawer.classList.remove("open");
    } else {
      drawer.classList.remove("open");
      drawer.classList.remove("collapsed");
    }
    overlay.classList.remove("active");
    syncAccessibility(false);
    if (restoreFocus) hamburger?.focus();
  };

  const toggle = (): void => {
    if (isDesktopLayout()) {
      const opening = drawer.classList.contains("collapsed");
      drawer.classList.remove("open");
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
    drawer.classList.remove("collapsed");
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
  drawer.querySelectorAll<HTMLElement>("[data-sidebar-nav]").forEach(link => {
    link.addEventListener("click", () => {
      if (link.dataset.sidebarNav === "study" && !isDesktopLayout()) close();
    });
  });
  drawer.addEventListener("keydown", (event: KeyboardEvent) => {
    const mobileOpen = !isDesktopLayout() && drawer.classList.contains("open");
    if (event.key === "Escape" && mobileOpen) {
      event.preventDefault();
      close();
      return;
    }
    if (event.key !== "Tab" || !mobileOpen) return;

    const focusableSelector = [
      "a[href]",
      "button:not([disabled])",
      "input:not([disabled])",
      "select:not([disabled])",
      "textarea:not([disabled])",
      "[tabindex]:not([tabindex='-1'])"
    ].join(",");
    const focusable = Array.from(drawer.querySelectorAll<HTMLElement>(focusableSelector))
      .filter(element => {
        const style = window.getComputedStyle?.(element);
        return !element.hidden &&
          element.getAttribute("aria-hidden") !== "true" &&
          element.getAttribute("tabindex") !== "-1" &&
          style?.display !== "none" &&
          style?.visibility !== "hidden";
      });
    if (focusable.length === 0) {
      event.preventDefault();
      closeButton?.focus();
      return;
    }

    const first = focusable[0];
    const last = focusable[focusable.length - 1];
    if (!first || !last) return;
    const active = document.activeElement;
    if (event.shiftKey && (active === first || !drawer.contains(active))) {
      event.preventDefault();
      last.focus();
    } else if (!event.shiftKey && (active === last || !drawer.contains(active))) {
      event.preventDefault();
      first.focus();
    }
  });

  let previousDesktopLayout = isDesktopLayout();
  window.addEventListener?.("resize", () => {
    const desktopLayout = isDesktopLayout();
    if (desktopLayout === previousDesktopLayout) return;

    // Preserve whether the navigation was open while translating between the
    // desktop persistent column and the mobile modal drawer.
    const wasOpen = previousDesktopLayout
      ? !drawer.classList.contains("collapsed")
      : drawer.classList.contains("open");
    previousDesktopLayout = desktopLayout;

    if (desktopLayout) {
      drawer.classList.remove("open");
      drawer.classList.toggle("collapsed", !wasOpen);
      overlay.classList.remove("active");
    } else {
      drawer.classList.remove("collapsed");
      drawer.classList.toggle("open", wasOpen);
      overlay.classList.toggle("active", wasOpen);
    }
    syncAccessibility(wasOpen);
    if (!wasOpen && drawer.contains(document.activeElement)) hamburger?.focus();
    else if (wasOpen && !desktopLayout) closeButton?.focus();
  });

  syncAccessibility(
    isDesktopLayout()
      ? !drawer.classList.contains("collapsed")
      : drawer.classList.contains("open")
  );
  initialized = true;
}

export function openSidebar(): void {
  initSidebarView();
  const drawer = document.getElementById("sidebar-drawer");
  const overlay = document.getElementById("sidebar-overlay");
  const closeButton = document.getElementById("btn-close-sidebar");
  if (!drawer) return;
  if (isDesktopLayout()) {
    drawer.classList.remove("collapsed", "open");
    overlay?.classList.remove("active");
  } else {
    drawer.classList.remove("collapsed");
    drawer.classList.add("open");
    overlay?.classList.add("active");
  }
  syncCurrentAccessibility?.(true);
  document.dispatchEvent(new CustomEvent("bsme:sidebar-opened"));
  if (!isDesktopLayout()) closeButton?.focus();
}


export interface WorkspaceNavigationActions {
  readonly onHomeSelected?: () => void;
  readonly onStudySelected: () => void;
  readonly onReviewSelected?: () => void;
  readonly onTestSelected?: () => void;
  readonly onCurriculumSelected: () => void;
}

/** Activates one learner-facing workspace panel and hides the others. */
export function setActivePanel(id: string): void {
  document.querySelectorAll<HTMLElement>("main > .panel-view")
    .forEach(view => view.classList.remove("active"));
  document.getElementById(id)?.classList.add("active");
}

/** Keeps selected navigation styling and its accessible current-page state aligned. */
export function setSidebarNavSelection(name: string): void {
  document.querySelectorAll<HTMLElement>("[data-sidebar-nav]").forEach(link => {
    const selected = link.dataset.sidebarNav === name;
    link.classList.toggle("is-selected", selected);
    if (selected) link.setAttribute("aria-current", "page");
    else link.removeAttribute("aria-current");
  });
}

/** Activates a workspace destination and closes the mobile drawer when needed. */
export function activateWorkspacePanel(name: string, panelId: string): void {
  setSidebarNavSelection(name);
  setActivePanel(panelId);
  if (document.getElementById("sidebar-drawer")?.classList.contains("open")) {
    document.getElementById("btn-close-sidebar")?.click();
  }
}

/** Connects workspace navigation to application-owned study and curriculum actions. */
export function initWorkspaceNavigation(actions: WorkspaceNavigationActions): void {
  const bindModeLink = (name: "home" | "study" | "review" | "test", action: (() => void) | undefined): void => {
    document.querySelector<HTMLElement>(`[data-sidebar-nav="${name}"]`)
      ?.addEventListener("click", event => {
        event.preventDefault();
        setSidebarNavSelection(name);
        action?.();
      });
  };
  bindModeLink("home", actions.onHomeSelected);
  bindModeLink("study", actions.onStudySelected);
  bindModeLink("review", actions.onReviewSelected);
  bindModeLink("test", actions.onTestSelected);

  document.querySelector<HTMLElement>('[data-sidebar-nav="curriculum"]')
    ?.addEventListener("click", event => {
      event.preventDefault();
      if (!isDesktopLayout()) document.getElementById("btn-close-sidebar")?.click();
      actions.onCurriculumSelected();
    });

  document.querySelector<HTMLElement>('[data-sidebar-nav="topics"]')
    ?.addEventListener("click", () => setSidebarNavSelection("topics"));
  document.querySelector<HTMLElement>('[data-sidebar-nav="data"]')
    ?.addEventListener("click", () => setSidebarNavSelection("data"));
}


/** Closes the workspace sidebar and restores focus to its navigation toggle. */
export function closeSidebar(): void {
  initSidebarView();
  document.getElementById("btn-close-sidebar")?.click();
}
