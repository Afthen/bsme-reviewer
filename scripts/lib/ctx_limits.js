/**
 * Context directive budgets and repository search scope.
 */
export const LIMITS = Object.freeze({
    MAX_DIRECTIVES: 16,
    MAX_OUTPUT_LINES: 1024,
    FULL_READ_MAX: 512,
    SNAP_MAX: 256,
    SNAP_GROWTH_MAX: 48,
    MAX_GREP_HITS: 64,
    MAX_GREP_CONTEXT: 16,
    MAX_OUTLINE_ENTRIES: 256,
    MAX_LINE_CHARS: 256,
    MAX_TRACE_LINES: 128,
    TRACE_TIMEOUT_MS: 180000
});
export const SEARCH_ROOTS = ["app.js", "index.html", "package.json", "src", "styles", "test", "scripts"];
export const TEXT_EXT = /\.(?:js|json|html|css|md|txt)$/;
