import { getOklabMasteryColor } from "@ui/mastery/mastery_colors.js";
import { createOcticon } from "@ui/octicons.js";
export const THEME_STORAGE_KEY = "bsme.themeMode";
export const THEME_MODES = Object.freeze(["system", "light", "dark"]);
function isThemeMode(value) {
    return value === "system" || value === "light" || value === "dark";
}
export function normalizeThemeMode(value) {
    return isThemeMode(value) ? value : "system";
}
export function resolveTheme(mode, prefersDark = false) {
    const normalized = normalizeThemeMode(mode);
    return normalized === "system" ? (prefersDark ? "dark" : "light") : normalized;
}
export function initializeThemeController({ root = globalThis.document?.documentElement, button, storage = globalThis.localStorage, mediaQuery = globalThis.matchMedia?.("(prefers-color-scheme: dark)") || null, iconFactory = createOcticon } = {}) {
    if (!root)
        throw new TypeError("Theme controller requires a document root.");
    const rootElement = root;
    let mode = "system";
    try {
        mode = normalizeThemeMode(storage?.getItem(THEME_STORAGE_KEY));
    }
    catch {
        mode = "system";
    }
    let resolvedTheme = resolveTheme(mode, Boolean(mediaQuery?.matches));
    function persistMode() {
        try {
            storage?.setItem(THEME_STORAGE_KEY, mode);
        }
        catch {
            // The live theme still works when browser storage is unavailable.
        }
    }
    function update() {
        resolvedTheme = resolveTheme(mode, Boolean(mediaQuery?.matches));
        rootElement.dataset.theme = resolvedTheme;
        // Accent is derived from the canonical maximum-mastery endpoint, never duplicated as a UI hex.
        rootElement.style?.setProperty("--mastery-accent", getOklabMasteryColor(1));
        if (rootElement.style)
            rootElement.style.colorScheme = resolvedTheme;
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
    function setMode(nextMode) {
        mode = normalizeThemeMode(nextMode);
        persistMode();
        update();
        return { mode, resolvedTheme };
    }
    function handleClick() {
        const index = THEME_MODES.indexOf(mode);
        const nextMode = THEME_MODES[(index + 1) % THEME_MODES.length];
        setMode(nextMode);
    }
    function handleSystemChange() {
        if (mode === "system")
            update();
    }
    button?.addEventListener("click", handleClick);
    if (mediaQuery?.addEventListener)
        mediaQuery.addEventListener("change", handleSystemChange);
    else
        mediaQuery?.addListener?.(handleSystemChange);
    update();
    return {
        getMode: () => mode,
        getResolvedTheme: () => resolvedTheme,
        setMode,
        dispose() {
            button?.removeEventListener("click", handleClick);
            if (mediaQuery?.removeEventListener)
                mediaQuery.removeEventListener("change", handleSystemChange);
            else
                mediaQuery?.removeListener?.(handleSystemChange);
        }
    };
}
