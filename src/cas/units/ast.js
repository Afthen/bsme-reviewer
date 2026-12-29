/**
 * src/cas/units/ast.ts
 * Lexer and recursive-descent parser for unit expressions.
 */
import { resolveUnitToken } from "@cas/units/definitions.js";
export function tokenizeUnitExpr(str) {
    const tokens = [];
    let i = 0;
    while (i < str.length) {
        const ch = str[i];
        if (ch === undefined)
            break;
        if (ch === " " || ch === "\t" || ch === "\n") {
            i++;
            continue;
        }
        if ("*/^()-·".includes(ch)) {
            tokens.push({ type: "op", val: ch === "·" ? "*" : ch });
            i++;
        }
        else if (/[0-9]/.test(ch) || (ch === "." && /[0-9]/.test(str[i + 1] || ""))) {
            let num = "";
            while (i < str.length && /[0-9.]/.test(str[i] || ""))
                num += str[i++] || "";
            tokens.push({ type: "num", val: num });
        }
        else if (/[a-zA-Z°%ΔµμΩ]/.test(ch)) {
            let id = "";
            while (i < str.length && /[a-zA-Z0-9°_%ΔµμΩ]/.test(str[i] || ""))
                id += str[i++] || "";
            tokens.push({ type: "id", val: id });
        }
        else {
            throw new Error(`Invalid character '${ch}' in unit expression "${str}"`);
        }
    }
    return tokens;
}
export function parseUnitAST(exprStr, dimension = null) {
    if (!exprStr)
        return null;
    const tokens = tokenizeUnitExpr(exprStr);
    let pos = 0;
    function peek() {
        return tokens[pos];
    }
    function consume(expectedVal) {
        const tok = tokens[pos];
        if (expectedVal && (!tok || tok.val !== expectedVal))
            return undefined;
        pos++;
        return tok;
    }
    function parsePrimary() {
        const tok = peek();
        if (!tok)
            return null;
        if (tok.val === "(") {
            consume("(");
            const node = parseDiv();
            consume(")");
            return { type: "group", expr: node };
        }
        if (tok.type === "num") {
            consume();
            return { type: "num", val: tok.val };
        }
        if (tok.type === "id" || tok.type === "op") {
            const consumed = consume();
            if (!consumed)
                return null;
            const val = consumed.val;
            const resolved = resolveUnitToken(val, dimension);
            if (resolved.expression) {
                return { type: "group", expr: parseUnitAST(resolved.expression, dimension), raw: val };
            }
            return { type: "unit", prefix: resolved.prefix ?? null, base: resolved.base ?? val, raw: val, power: 1 };
        }
        return null;
    }
    function parsePower() {
        let left = parsePrimary();
        while (peek()?.val === "^") {
            consume("^");
            const right = parsePrimary();
            let pVal = 1;
            if (right && right.type === "num")
                pVal = parseFloat(right.val);
            const applyPower = (node) => {
                if (!node)
                    return node;
                if (node.type === "unit")
                    return { ...node, power: node.power * pVal };
                if (node.type === "group")
                    return { ...node, expr: applyPower(node.expr) };
                if (node.type === "binary")
                    return { ...node, left: applyPower(node.left), right: applyPower(node.right) };
                return { type: "binary", op: "^", left: node, right };
            };
            left = applyPower(left);
        }
        return left;
    }
    // Compound product: binds *, ·, -, and adjacent units tighter than solidus /.
    function parseProduct() {
        let left = parsePower();
        while (true) {
            const next = peek();
            if (!next || !(next.val === "*" || next.val === "-" || (next.type !== "op" && next.val !== ")")))
                break;
            if (next.val === "*" || next.val === "-")
                consume();
            const right = parsePower();
            if (right)
                left = { type: "binary", op: "*", left, right };
        }
        return left;
    }
    // Division solidus (/): everything following / in the product binds to the denominator.
    function parseDiv() {
        let left = parseProduct();
        while (peek()?.val === "/") {
            consume("/");
            const right = parseProduct();
            left = { type: "binary", op: "/", left, right };
        }
        return left;
    }
    return parseDiv();
}
export function flattenUnitAST(node, currentSign = 1) {
    if (!node)
        return [];
    if (node.type === "unit") {
        return [{ prefix: node.prefix, base: node.base, power: node.power * currentSign }];
    }
    if (node.type === "group") {
        return flattenUnitAST(node.expr, currentSign);
    }
    if (node.type === "binary") {
        if (node.op === "*") {
            return [...flattenUnitAST(node.left, currentSign), ...flattenUnitAST(node.right, currentSign)];
        }
        if (node.op === "/") {
            return [...flattenUnitAST(node.left, currentSign), ...flattenUnitAST(node.right, -currentSign)];
        }
    }
    return [];
}
