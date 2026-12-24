/**
 * Shared KaTeX auto-render contract for student-facing authored mathematics.
 *
 * Long delimiters precede their single-character prefixes so display math is
 * not consumed as two adjacent inline delimiters.
 */
export const MATH_DELIMITERS = Object.freeze([
    Object.freeze({ left: "$$", right: "$$", display: true }),
    Object.freeze({ left: "\\[", right: "\\]", display: true }),
    Object.freeze({ left: "\\(", right: "\\)", display: false }),
    Object.freeze({ left: "$", right: "$", display: false })
]);
const IGNORED_TAGS = Object.freeze(["script", "noscript", "style", "textarea", "pre", "code"]);
/** Apply the canonical KaTeX auto-render delimiters to a completed DOM subtree. */
export function typesetMath(element, renderer = globalThis.renderMathInElement) {
    if (!element || typeof renderer !== "function")
        return false;
    renderer(element, {
        delimiters: MATH_DELIMITERS,
        throwOnError: false,
        ignoredTags: IGNORED_TAGS
    });
    return true;
}
