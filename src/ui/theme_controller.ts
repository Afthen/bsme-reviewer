import { getOklabMasteryColor } from "@ui/mastery/mastery_colors.js";
import { createOcticon } from "@ui/octicons.js";

export const THEME_STORAGE_KEY = "bsme.themeMode";
export const THEME_MODES = Object.freeze(["system", "light", "dark"] as const);
type ThemeMode = typeof THEME_MODES[number];
type ResolvedTheme = "light" | "dark";

interface ThemeStorage {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
}

interface ThemeControllerOptions {
  readonly root?: HTMLElement | null;
  readonly button?: HTMLButtonElement | null;
  readonly storage?: ThemeStorage | null;
  readonly mediaQuery?: MediaQueryList | null;
  readonly iconFactory?: (name: string) => Node;
}

interface ThemeController {
  getMode(): ThemeMode;
  getResolvedTheme(): ResolvedTheme;
  setMode(nextMode: unknown): { mode: ThemeMode; resolvedTheme: ResolvedTheme };
  dispose(): void;
}

function isThemeMode(value: unknown): value is ThemeMode {
  return value === "system" || value === "light" || value === "dark";
}

export function normalizeThemeMode(value: unknown): ThemeMode {
  return isThemeMode(value) ? value : "system";
}

export function resolveTheme(mode: unknown, prefersDark = false): ResolvedTheme {
  const normalized = normalizeThemeMode(mode);
  return normalized === "system" ? (prefersDark ? "dark" : "light") : normalized;
}

export function initializeThemeController({
  root = globalThis.document?.documentElement,
  button,
  storage = globalThis.localStorage,
  mediaQuery = globalThis.matchMedia?.("(prefers-color-scheme: dark)") || null,
  iconFactory = createOcticon
}: ThemeControllerOptions = {}): ThemeController {
  if (!root) throw new TypeError("Theme controller requires a document root.");
  const rootElement = root;

  let mode: ThemeMode = "system";
  try {
    mode = normalizeThemeMode(storage?.getItem(THEME_STORAGE_KEY));
  } catch {
    mode = "system";
  }

  let resolvedTheme = resolveTheme(mode, Boolean(mediaQuery?.matches));

  function persistMode(): void {
    try {
      storage?.setItem(THEME_STORAGE_KEY, mode);
    } catch {
      // The live theme still works when browser storage is unavailable.
    }
  }

  function update(): void {
    resolvedTheme = resolveTheme(mode, Boolean(mediaQuery?.matches));
    rootElement.dataset.theme = resolvedTheme;
    // Accent is derived from the canonical maximum-mastery endpoint, never duplicated as a UI hex.
    rootElement.style?.setProperty("--mastery-accent", getOklabMasteryColor(1));
    if (rootElement.style) rootElement.style.colorScheme = resolvedTheme;
    const iconName = mode === "system"
      ? "device-desktop"
      : resolvedTheme === "dark" ? "moon" : "sun";
    if (button) {
      button.replaceChildren(iconFactory(iconName));
      button.title = mode === "system"
        ? `Following device appearance (${resolvedTheme}). Activate to cycle Light, Dark, and System.`
        : `Using ${mode} appearance. Activate to cycle Light, Dark, and System.`;
      button.setAttribute("aria-label", button.title);
      button.setAttribute("aria-pressed", mode === "system" ? "false" : "true");
      button.dataset.themeMode = mode;
    }
  }

  function setMode(nextMode: unknown): { mode: ThemeMode; resolvedTheme: ResolvedTheme } {
    mode = normalizeThemeMode(nextMode);
    persistMode();
    update();
    return { mode, resolvedTheme };
  }

  function handleClick(): void {
    const index = THEME_MODES.indexOf(mode);
    const nextMode = THEME_MODES[(index + 1) % THEME_MODES.length];
    setMode(nextMode);
  }

  function handleSystemChange(): void {
    if (mode === "system") update();
  }

  button?.addEventListener("click", handleClick);
  if (mediaQuery?.addEventListener) mediaQuery.addEventListener("change", handleSystemChange);
  else mediaQuery?.addListener?.(handleSystemChange);
  update();

  return {
    getMode: () => mode,
    getResolvedTheme: () => resolvedTheme,
    setMode,
    dispose(): void {
      button?.removeEventListener("click", handleClick);
      if (mediaQuery?.removeEventListener) mediaQuery.removeEventListener("change", handleSystemChange);
      else mediaQuery?.removeListener?.(handleSystemChange);
    }
  };
}
