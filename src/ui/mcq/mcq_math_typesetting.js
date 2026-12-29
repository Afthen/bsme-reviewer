import { typesetMath } from "@ui/math_typesetting.js";
const DELIMITER_PAIRS = Object.freeze([
    Object.freeze(["$$", "$$"]),
    Object.freeze(["\\[", "\\]"]),
    Object.freeze(["\\(", "\\)"]),
    Object.freeze(["$", "$"])
]);
const IGNORED_TAGS = new Set(["script", "noscript", "style", "textarea", "pre", "code"]);
function isEscaped(value, index) {
    let slashes = 0;
    for (let cursor = index - 1; cursor >= 0 && value[cursor] === "\\"; cursor--)
        slashes++;
    return slashes % 2 === 1;
}
function replaceFractionMacros(math) {
    let output = "";
    for (let index = 0; index < math.length;) {
        if (math[index] === "\\" && math[index + 1] === "\\") {
            output += "\\\\";
            index += 2;
            continue;
        }
        if (math[index] !== "\\") {
            output += math[index++];
            continue;
        }
        let end = index + 1;
        while (/[A-Za-z]/.test(math[end] || ""))
            end++;
        const command = math.slice(index + 1, end);
        output += command === "frac" || command === "tfrac" ? "\\dfrac" : math.slice(index, end);
        index = end;
    }
    return output;
}
export function normalizeMcqFractionStyle(value) {
    if (typeof value !== "string" || !value)
        return value;
    let output = "";
    let cursor = 0;
    while (cursor < value.length) {
        let opening = null;
        for (const [left, right] of DELIMITER_PAIRS) {
            if (value.startsWith(left, cursor) && !isEscaped(value, cursor)) {
                opening = { left, right };
                break;
            }
        }
        if (!opening) {
            output += value[cursor++];
            continue;
        }
        let closingAt = value.indexOf(opening.right, cursor + opening.left.length);
        while (closingAt !== -1 && isEscaped(value, closingAt)) {
            closingAt = value.indexOf(opening.right, closingAt + opening.right.length);
        }
        if (closingAt === -1) {
            output += value.slice(cursor);
            break;
        }
        const bodyStart = cursor + opening.left.length;
        output += opening.left + replaceFractionMacros(value.slice(bodyStart, closingAt)) + opening.right;
        cursor = closingAt + opening.right.length;
    }
    return output;
}
function normalizeTextNodes(root) {
    const visit = (node) => {
        if (node.nodeType === 3) {
            if (typeof node.nodeValue === "string")
                node.nodeValue = normalizeMcqFractionStyle(node.nodeValue);
            return;
        }
        if (IGNORED_TAGS.has(String(node.nodeName || "").toLowerCase()))
            return;
        for (const child of Array.from(node.childNodes || []))
            visit(child);
    };
    visit(root);
}
/** MCQ-only KaTeX boundary; the shared Generated Problem renderer is unchanged. */
export function typesetMcqMath(element, renderer = globalThis.renderMathInElement) {
    if (!element || typeof renderer !== "function")
        return false;
    normalizeTextNodes(element);
    return typesetMath(element, renderer);
}
