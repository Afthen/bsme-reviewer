/**
 * Constrained renderer for MCQ learner-authored and legacy persisted text.
 *
 * Parsing happens only inside an inert template. The renderer then rebuilds
 * the subtree using a small formatting allowlist and copies no untrusted
 * attributes except bounded table spans. Active-content elements are dropped
 * with their descendants; unknown passive elements are unwrapped.
 */
const ALLOWED_TAGS = new Set([
    "b", "strong", "i", "em", "u", "s", "sub", "sup", "br", "hr",
    "p", "div", "span", "h1", "h2", "h3", "h4", "h5", "h6",
    "ul", "ol", "li", "blockquote", "code", "pre",
    "table", "thead", "tbody", "tfoot", "tr", "th", "td"
]);
const DROP_SUBTREE_TAGS = new Set([
    "script", "style", "noscript", "template", "iframe", "frame", "frameset",
    "object", "embed", "applet", "svg", "math", "img", "picture", "audio",
    "video", "source", "track", "link", "meta", "base", "form", "input",
    "button", "textarea", "select", "option"
]);
function copyBoundedSpan(source, target, name) {
    const raw = source.getAttribute(name);
    if (!raw || !/^\d{1,2}$/.test(raw))
        return;
    const value = Number(raw);
    if (Number.isSafeInteger(value) && value >= 1 && value <= 12) {
        target.setAttribute(name, String(value));
    }
}
function appendSafeNode(source, destination, documentRef) {
    if (source.nodeType === 3) {
        destination.appendChild(documentRef.createTextNode(source.nodeValue ?? ""));
        return;
    }
    if (source.nodeType !== 1)
        return;
    const element = source;
    const tag = element.tagName.toLowerCase();
    if (DROP_SUBTREE_TAGS.has(tag))
        return;
    const allowed = ALLOWED_TAGS.has(tag);
    const output = allowed ? documentRef.createElement(tag) : null;
    if (output && (tag === "td" || tag === "th")) {
        copyBoundedSpan(element, output, "colspan");
        copyBoundedSpan(element, output, "rowspan");
    }
    const parent = output ?? destination;
    for (const child of Array.from(element.childNodes)) {
        appendSafeNode(child, parent, documentRef);
    }
    if (output)
        destination.appendChild(output);
}
/**
 * Render a question stem or option without interpreting untrusted attributes
 * or retaining executable/externally loading elements. TeX remains text for
 * the existing MCQ KaTeX pass.
 */
export function renderMcqSafeContent(target, value) {
    target.replaceChildren();
    if (typeof value !== "string" || value.length === 0)
        return;
    const documentRef = target.ownerDocument;
    // Lightweight DOM test doubles may not model ownerDocument. Render as inert
    // text in that environment rather than failing or interpreting markup.
    if (!documentRef) {
        target.textContent = value;
        return;
    }
    const template = documentRef.createElement("template");
    template.innerHTML = value;
    const fragment = documentRef.createDocumentFragment();
    for (const child of Array.from(template.content.childNodes)) {
        appendSafeNode(child, fragment, target.ownerDocument);
    }
    target.appendChild(fragment);
}
