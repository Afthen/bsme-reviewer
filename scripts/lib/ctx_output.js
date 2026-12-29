/**
 * Shared context-tool output formatting.
 */
const FENCE = "`".repeat(3);
const fenced = (header, body) => `${FENCE} ${header}\n${body}\n${FENCE}\n`;
export const clip = (value, max = 200) => value.length > max ? `${value.slice(0, max)}…` : value;
export function formatResult(title, lines, remaining, maxLines = 80) {
    const cap = Math.min(remaining, maxLines);
    const shown = lines.length > cap
        ? [...lines.slice(0, Math.max(0, cap - 1)), `[output truncated at ${cap} lines]`]
        : lines;
    return { text: fenced(title, shown.join("\n")), lines: shown.length };
}
