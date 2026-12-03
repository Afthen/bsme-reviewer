import { getOklabMasteryColor } from "./mastery_colors.js";

export const THEME_STORAGE_KEY = "bsme.themeMode";
export const THEME_MODES = Object.freeze(["system", "light", "dark"]);

export function normalizeThemeMode(value) {
  return THEME_MODES.includes(value) ? value : "system";
}

export function resolveTheme(mode, prefersDark = false) {
  const normalized = normalizeThemeMode(mode);
  return normalized === "system" ? (prefersDark ? "dark" : "light") : normalized;
}

export function initializeThemeController({
  root = globalThis.document?.documentElement,
  button,
  storage = globalThis.localStorage,
  mediaQuery = globalThis.matchMedia?.("(prefers-color-scheme: dark)") || null
} = {}) {
  if (!root || !button) throw new TypeError("Theme controller requires a document root and toggle button.");

  let mode = "system";
  try {
    mode = normalizeThemeMode(storage?.getItem(THEME_STORAGE_KEY));
  } catch {
    mode = "system";
  }

  let resolvedTheme = resolveTheme(mode, Boolean(mediaQuery?.matches));

  function persistMode() {
    try {
      storage?.setItem(THEME_STORAGE_KEY, mode);
    } catch {
      // The live theme still works when browser storage is unavailable.
    }
  }

  function update() {
    resolvedTheme = resolveTheme(mode, Boolean(mediaQuery?.matches));
    root.dataset.theme = resolvedTheme;
    // Accent is derived from the canonical maximum-mastery endpoint, never duplicated as a UI hex.
    root.style?.setProperty("--mastery-accent", getOklabMasteryColor(1));
    if (root.style) root.style.colorScheme = resolvedTheme;
    button.textContent = mode === "system"
      ? `Theme: System · ${resolvedTheme === "dark" ? "Dark" : "Light"}`
      : `Theme: ${mode === "dark" ? "Dark" : "Light"}`;
    button.title = mode === "system"
      ? "Following your device appearance. Activate to choose Light or Dark."
      : `Using ${mode} appearance. Activate to change theme or return to System.`;
    button.setAttribute("aria-label", button.title);
    button.setAttribute("aria-pressed", mode === "system" ? "false" : "true");
    button.dataset.themeMode = mode;
  }

  function setMode(nextMode) {
    mode = normalizeThemeMode(nextMode);
    persistMode();
    update();
    return { mode, resolvedTheme };
  }

  function handleClick() {
    const index = THEME_MODES.indexOf(mode);
    setMode(THEME_MODES[(index + 1) % THEME_MODES.length]);
  }

  function handleSystemChange() {
    if (mode === "system") update();
  }

  button.addEventListener("click", handleClick);
  if (mediaQuery?.addEventListener) mediaQuery.addEventListener("change", handleSystemChange);
  else mediaQuery?.addListener?.(handleSystemChange);
  update();

  return {
    getMode: () => mode,
    getResolvedTheme: () => resolvedTheme,
    setMode,
    dispose() {
      button.removeEventListener?.("click", handleClick);
      if (mediaQuery?.removeEventListener) mediaQuery.removeEventListener("change", handleSystemChange);
      else mediaQuery?.removeListener?.(handleSystemChange);
    }
  };
}
