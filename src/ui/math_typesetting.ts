export interface MathDelimiter {
  readonly left: string;
  readonly right: string;
  readonly display: boolean;
}
export interface MathRenderOptions {
  readonly delimiters: readonly MathDelimiter[];
  readonly throwOnError: boolean;
  readonly ignoredTags: readonly string[];
}
export type MathRenderer = (element: Element, options: MathRenderOptions) => void;
type MathGlobal = typeof globalThis & { renderMathInElement?: MathRenderer };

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

const IGNORED_TAGS: readonly string[] = Object.freeze(["script", "noscript", "style", "textarea", "pre", "code"]);

/** Apply the canonical KaTeX auto-render delimiters to a completed DOM subtree. */
export function typesetMath(element: Element | null | undefined, renderer: MathRenderer | undefined = (globalThis as MathGlobal).renderMathInElement): boolean {
  if (!element || typeof renderer !== "function") return false;
  renderer(element, {
    delimiters: MATH_DELIMITERS,
    throwOnError: false,
    ignoredTags: IGNORED_TAGS
  });
  return true;
}
