const CONTRAST_PAIRS = Object.freeze([
    ["--text", "--bg", 4.5],
    ["--text", "--panel", 4.5],
    ["--text", "--card", 4.5],
    ["--text", "--surface", 4.5],
    ["--text-muted", "--bg", 4.5],
    ["--text-muted", "--panel", 4.5],
    ["--text-muted", "--card", 4.5],
    ["--text-dim", "--bg", 4.5],
    ["--text-dim", "--panel", 4.5],
    ["--accent-math", "--bg", 4.5],
    ["--accent-math", "--panel", 4.5],
    ["--success", "--panel", 4.5],
    ["--danger", "--panel", 4.5],
    ["--warning", "--panel", 4.5],
    ["--button-primary-text", "--button-primary-bg", 4.5],
    ["--danger-contrast-text", "--danger", 4.5],
    ["--text", "--success-surface", 4.5],
    ["--text", "--danger-surface", 4.5],
    ["--text", "--warning-surface", 4.5],
    ["--accent-math", "--accent-surface", 4.5],
    ["--success", "--success-surface", 4.5],
    ["--danger", "--danger-surface", 4.5],
    ["--warning", "--warning-surface", 4.5]
]);
export function parseHexColor(value) {
    const text = String(value || "").trim();
    if (!text.startsWith("#"))
        return null;
    const hex = text.slice(1);
    if (hex.length !== 3 && hex.length !== 6)
        return null;
    for (const character of hex) {
        const lower = character.toLowerCase();
        if (!((character >= "0" && character <= "9") || (lower >= "a" && lower <= "f")))
            return null;
    }
    const normalized = hex.length === 3
        ? [...hex].map(character => character + character).join("")
        : hex;
    return [0, 2, 4].map(index => parseInt(normalized.slice(index, index + 2), 16) / 255);
}
export function relativeLuminance(color) {
    const channels = Array.isArray(color) ? color : parseHexColor(color);
    if (!channels || channels.length !== 3)
        return null;
    const linear = channels.map(channel => channel <= 0.04045 ? channel / 12.92 : ((channel + 0.055) / 1.055) ** 2.4);
    return linear[0] * 0.2126 + linear[1] * 0.7152 + linear[2] * 0.0722;
}
export function contrastRatio(foreground, background) {
    const a = relativeLuminance(foreground);
    const b = relativeLuminance(background);
    if (a === null || b === null)
        return null;
    return (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05);
}
function isCssWhitespace(character) {
    return character !== undefined && character.trim().length === 0;
}
function skipCssTrivia(source, start, end = source.length) {
    let index = start;
    while (index < end) {
        if (isCssWhitespace(source[index])) {
            index++;
            continue;
        }
        if (source[index] === "/" && source[index + 1] === "*") {
            const close = source.indexOf("*/", index + 2);
            if (close === -1 || close + 2 > end)
                throw new SyntaxError("Unterminated CSS comment.");
            index = close + 2;
            continue;
        }
        break;
    }
    return index;
}
function stripCssComments(source) {
    let result = "";
    let quote = null;
    let escaped = false;
    for (let index = 0; index < source.length; index++) {
        const character = source[index];
        if (quote !== null) {
            result += character;
            if (escaped)
                escaped = false;
            else if (character === "\\")
                escaped = true;
            else if (character === quote)
                quote = null;
            continue;
        }
        if (character === "'" || character === '"') {
            quote = character;
            result += character;
            continue;
        }
        if (character === "/" && source[index + 1] === "*") {
            const close = source.indexOf("*/", index + 2);
            if (close === -1)
                throw new SyntaxError("Unterminated CSS comment.");
            result += " ";
            index = close + 1;
            continue;
        }
        result += character;
    }
    if (quote !== null)
        throw new SyntaxError("Unterminated CSS string.");
    return result;
}
function scanCssRuleDelimiter(source, start, end) {
    let quote = null;
    let escaped = false;
    let parentheses = 0;
    let brackets = 0;
    for (let index = start; index < end; index++) {
        const character = source[index];
        if (quote !== null) {
            if (escaped)
                escaped = false;
            else if (character === "\\")
                escaped = true;
            else if (character === quote)
                quote = null;
            continue;
        }
        if (character === "/" && source[index + 1] === "*") {
            const close = source.indexOf("*/", index + 2);
            if (close === -1 || close + 2 > end)
                throw new SyntaxError("Unterminated CSS comment.");
            index = close + 1;
            continue;
        }
        if (character === "'" || character === '"') {
            quote = character;
            continue;
        }
        if (character === "\\") {
            index++;
            continue;
        }
        if (character === "(")
            parentheses++;
        else if (character === ")" && parentheses > 0)
            parentheses--;
        else if (character === "[")
            brackets++;
        else if (character === "]" && brackets > 0)
            brackets--;
        else if (parentheses === 0 && brackets === 0) {
            if (character === "{")
                return { index, kind: "open" };
            if (character === ";")
                return { index, kind: "semicolon" };
            if (character === "}")
                return { index, kind: "close" };
        }
    }
    if (quote !== null)
        throw new SyntaxError("Unterminated CSS string.");
    return { index: end, kind: "end" };
}
function findCssBlockEnd(source, open, end) {
    let depth = 1;
    let quote = null;
    let escaped = false;
    for (let index = open + 1; index < end; index++) {
        const character = source[index];
        if (quote !== null) {
            if (escaped)
                escaped = false;
            else if (character === "\\")
                escaped = true;
            else if (character === quote)
                quote = null;
            continue;
        }
        if (character === "/" && source[index + 1] === "*") {
            const close = source.indexOf("*/", index + 2);
            if (close === -1 || close + 2 > end)
                throw new SyntaxError("Unterminated CSS comment.");
            index = close + 1;
            continue;
        }
        if (character === "'" || character === '"') {
            quote = character;
            continue;
        }
        if (character === "\\") {
            index++;
            continue;
        }
        if (character === "{")
            depth++;
        else if (character === "}") {
            depth--;
            if (depth === 0)
                return index;
        }
    }
    if (quote !== null)
        throw new SyntaxError("Unterminated CSS string.");
    throw new SyntaxError("Unterminated CSS rule block.");
}
function findCssDeclarationColon(segment) {
    let quote = null;
    let escaped = false;
    let parentheses = 0;
    let brackets = 0;
    let braces = 0;
    for (let index = 0; index < segment.length; index++) {
        const character = segment[index];
        if (quote !== null) {
            if (escaped)
                escaped = false;
            else if (character === "\\")
                escaped = true;
            else if (character === quote)
                quote = null;
            continue;
        }
        if (character === "/" && segment[index + 1] === "*") {
            const close = segment.indexOf("*/", index + 2);
            if (close === -1)
                throw new SyntaxError("Unterminated CSS comment.");
            index = close + 1;
            continue;
        }
        if (character === "'" || character === '"') {
            quote = character;
            continue;
        }
        if (character === "\\") {
            index++;
            continue;
        }
        if (character === "(")
            parentheses++;
        else if (character === ")" && parentheses > 0)
            parentheses--;
        else if (character === "[")
            brackets++;
        else if (character === "]" && brackets > 0)
            brackets--;
        else if (character === "{")
            braces++;
        else if (character === "}" && braces > 0)
            braces--;
        else if (character === ":" && parentheses === 0 && brackets === 0 && braces === 0)
            return index;
    }
    return -1;
}
function parseCssDeclarationBlock(block) {
    const declarations = {};
    let start = 0;
    let quote = null;
    let escaped = false;
    let parentheses = 0;
    let brackets = 0;
    let braces = 0;
    const addDeclaration = (end) => {
        const segment = stripCssComments(block.slice(start, end)).trim();
        if (!segment)
            return;
        const colon = findCssDeclarationColon(segment);
        if (colon === -1)
            return;
        const property = segment.slice(0, colon).trim();
        const value = segment.slice(colon + 1).trim();
        if (property)
            declarations[property] = value;
    };
    for (let index = 0; index < block.length; index++) {
        const character = block[index];
        if (quote !== null) {
            if (escaped)
                escaped = false;
            else if (character === "\\")
                escaped = true;
            else if (character === quote)
                quote = null;
            continue;
        }
        if (character === "/" && block[index + 1] === "*") {
            const close = block.indexOf("*/", index + 2);
            if (close === -1)
                throw new SyntaxError("Unterminated CSS comment.");
            index = close + 1;
            continue;
        }
        if (character === "'" || character === '"') {
            quote = character;
            continue;
        }
        if (character === "\\") {
            index++;
            continue;
        }
        if (character === "(")
            parentheses++;
        else if (character === ")" && parentheses > 0)
            parentheses--;
        else if (character === "[")
            brackets++;
        else if (character === "]" && brackets > 0)
            brackets--;
        else if (character === "{")
            braces++;
        else if (character === "}" && braces > 0)
            braces--;
        else if (character === ";" && parentheses === 0 && brackets === 0 && braces === 0) {
            addDeclaration(index);
            start = index + 1;
        }
    }
    if (quote !== null)
        throw new SyntaxError("Unterminated CSS string.");
    addDeclaration(block.length);
    return declarations;
}
function isCssGroupingAtRule(prelude) {
    return ["@media", "@supports", "@layer", "@container", "@document", "@scope"]
        .some(name => prelude === name || prelude.startsWith(name + " ") || prelude.startsWith(name + "("));
}
function parseCssRuleList(source, start, end, rules) {
    let cursor = start;
    while (cursor < end) {
        cursor = skipCssTrivia(source, cursor, end);
        if (cursor >= end)
            return;
        const delimiter = scanCssRuleDelimiter(source, cursor, end);
        if (delimiter.kind === "semicolon") {
            cursor = delimiter.index + 1;
            continue;
        }
        if (delimiter.kind === "close" || delimiter.kind === "end")
            return;
        const prelude = stripCssComments(source.slice(cursor, delimiter.index)).trim();
        const close = findCssBlockEnd(source, delimiter.index, end);
        const blockStart = delimiter.index + 1;
        if (prelude.startsWith("@")) {
            if (isCssGroupingAtRule(prelude))
                parseCssRuleList(source, blockStart, close, rules);
        }
        else if (prelude.length > 0) {
            rules.push({
                selector: prelude,
                declarations: parseCssDeclarationBlock(source.slice(blockStart, close))
            });
        }
        cursor = close + 1;
    }
}
/**
 * Parses selector blocks and declarations needed by theme auditing and style-contract tests.
 * Grouping at-rules are traversed; unrelated at-rule blocks are safely skipped.
 */
export function parseCssRules(css) {
    const rules = [];
    parseCssRuleList(css, 0, css.length, rules);
    return rules;
}
function extractTokens(rules, selector) {
    const matching = rules.filter(rule => rule.selector === selector);
    if (matching.length === 0)
        return null;
    const tokens = {};
    for (const rule of matching)
        Object.assign(tokens, rule.declarations);
    return tokens;
}
function parseVariableReference(value) {
    const normalized = value.trim();
    if (!normalized.startsWith("var(") || !normalized.endsWith(")"))
        return null;
    const name = normalized.slice(4, -1).trim();
    if (!name.startsWith("--") || name.length < 3)
        return null;
    for (const character of name.slice(2)) {
        const lower = character.toLowerCase();
        if (!((character >= "0" && character <= "9") ||
            (lower >= "a" && lower <= "z") || character === "-"))
            return null;
    }
    return name;
}
function resolveToken(name, tokens, seen = new Set()) {
    if (seen.has(name) || !(name in tokens))
        return null;
    seen.add(name);
    const value = tokens[name];
    const reference = parseVariableReference(value);
    return reference ? resolveToken(reference, tokens, seen) : value;
}
export function auditThemeContrast(css) {
    const themes = [
        { name: "dark", selector: ":root" },
        { name: "light", selector: ':root[data-theme="light"]' }
    ];
    const issues = [];
    const reports = [];
    let rules;
    try {
        rules = parseCssRules(css);
    }
    catch (error) {
        const reason = error instanceof Error ? error.message : String(error);
        return {
            success: false,
            issues: themes.map(theme => ({ theme: theme.name, reason: "Invalid CSS stylesheet: " + reason })),
            reports
        };
    }
    for (const theme of themes) {
        const tokens = extractTokens(rules, theme.selector);
        if (!tokens) {
            issues.push({ theme: theme.name, reason: "Missing theme token block." });
            continue;
        }
        for (const [foregroundToken, backgroundToken, minimum] of CONTRAST_PAIRS) {
            const foreground = resolveToken(foregroundToken, tokens);
            const background = resolveToken(backgroundToken, tokens);
            const ratio = foreground && background ? contrastRatio(foreground, background) : null;
            if (ratio === null || ratio < minimum) {
                issues.push({
                    theme: theme.name,
                    foregroundToken,
                    backgroundToken,
                    foreground,
                    background,
                    ratio,
                    minimum
                });
            }
            else {
                reports.push({ theme: theme.name, foregroundToken, backgroundToken, ratio });
            }
        }
    }
    return { success: issues.length === 0, issues, reports };
}
